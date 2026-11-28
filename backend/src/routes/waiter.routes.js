const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const { authenticateStaff, requireRoles } = require('../middleware/auth');
const { requireTenant } = require('../middleware/tenancy');
const { requireActiveSubscription } = require('../middleware/subscription');
const { emitToRestaurant, emitToTable } = require('../socket');
const {
  Table,
  Order,
  HelpRequest,
  MenuItem,
  Category,
  Restaurant,
  Payment,
} = require('../models');

const router = express.Router();

router.use(authenticateStaff, requireTenant, requireActiveSubscription, requireRoles('owner', 'manager', 'waiter'));

// Waiter dashboard: floor map, orders, help requests, menu
router.get(
  '/dashboard',
  asyncHandler(async (req, res) => {
    const restaurantId = req.restaurantId;
    const [tables, orders, helpRequests, categories, menuItems, restaurant] = await Promise.all([
      Table.find({ restaurantId }).sort({ tableNumber: 1 }).lean(),
      Order.find({
        restaurantId,
        status: { $nin: ['completed', 'cancelled'] },
      })
        .sort({ createdAt: -1 })
        .lean(),
      HelpRequest.find({
        restaurantId,
        status: { $ne: 'resolved' },
      })
        .sort({ createdAt: -1 })
        .lean(),
      Category.find({ restaurantId, isActive: true }).sort({ sortOrder: 1 }).lean(),
      MenuItem.find({ restaurantId, isAvailable: true }).sort({ name: 1 }).lean(),
      Restaurant.findById(restaurantId).lean(),
    ]);

    res.json({ tables, orders, helpRequests, categories, menuItems, restaurant });
  })
);

// Update table status
router.patch(
  '/tables/:id/status',
  asyncHandler(async (req, res) => {
    const { status } = req.body;
    if (!['available', 'occupied', 'reserved', 'billing'].includes(status)) {
      return res.status(400).json({ error: 'Invalid table status' });
    }
    const updates = { status };
    if (status === 'available') {
      updates.currentSessionId = null;
    }

    const table = await Table.findOneAndUpdate(
      { _id: req.params.id, restaurantId: req.restaurantId },
      updates,
      { new: true }
    );
    if (!table) return res.status(404).json({ error: 'Table not found' });

    emitToRestaurant(req.restaurantId, 'table:updated', {
      tableId: table._id,
      tableNumber: table.tableNumber,
      status: table.status,
    });

    res.json({ table });
  })
);

// Send order to kitchen in one tap
router.post(
  '/orders/:id/send-to-kitchen',
  asyncHandler(async (req, res) => {
    const order = await Order.findOne({ _id: req.params.id, restaurantId: req.restaurantId });
    if (!order) return res.status(404).json({ error: 'Order not found' });

    order.status = 'sent_to_kitchen';
    order.kitchenSentAt = new Date();
    order.waiterId = req.user.id;
    await order.save();

    emitToRestaurant(req.restaurantId, 'order:updated', order);
    emitToTable(order.tableId, 'order:updated', order);

    res.json({ order });
  })
);

// Take manual order as waiter
router.post(
  '/orders',
  asyncHandler(async (req, res) => {
    const { tableId, items = [], customerNotes = '', sendToKitchenNow = true } = req.body;
    if (!tableId || !items.length) {
      return res.status(400).json({ error: 'Table and at least one item are required' });
    }

    const [table, restaurant, menuDocs] = await Promise.all([
      Table.findOne({ _id: tableId, restaurantId: req.restaurantId }),
      Restaurant.findById(req.restaurantId).lean(),
      MenuItem.find({
        _id: { $in: items.map((i) => i.menuItemId) },
        restaurantId: req.restaurantId,
      }).lean(),
    ]);

    if (!table) return res.status(404).json({ error: 'Table not found' });

    const menuMap = new Map(menuDocs.map((m) => [m._id.toString(), m]));
    const orderItems = [];
    let subtotal = 0;

    for (const item of items) {
      const doc = menuMap.get(String(item.menuItemId));
      if (!doc) continue;
      let unitPrice = doc.price;
      if (item.size && Array.isArray(doc.sizes)) {
        const s = doc.sizes.find((sz) => sz.name === item.size);
        if (s) unitPrice = s.price;
      }
      const qty = Math.max(1, Number(item.quantity) || 1);
      subtotal += unitPrice * qty;
      orderItems.push({
        menuItemId: doc._id,
        name: doc.name,
        size: item.size || '',
        quantity: qty,
        unitPrice,
        notes: item.notes || '',
        station: doc.station || 'kitchen',
        itemStatus: 'new',
      });
    }

    const tax = Number(((subtotal * (restaurant.taxRate || 0)) / 100).toFixed(2));
    const total = Number((subtotal + tax).toFixed(2));

    const order = await Order.create({
      restaurantId: req.restaurantId,
      tableId: table._id,
      tableNumber: table.tableNumber,
      orderNumber: `ORD-${Date.now().toString().slice(-5)}`,
      sessionId: table.currentSessionId || '',
      source: 'waiter',
      status: sendToKitchenNow ? 'sent_to_kitchen' : 'pending_waiter',
      items: orderItems,
      subtotal: Number(subtotal.toFixed(2)),
      tax,
      total,
      customerNotes,
      waiterId: req.user.id,
      kitchenSentAt: sendToKitchenNow ? new Date() : null,
    });

    if (table.status === 'available') {
      table.status = 'occupied';
      await table.save();
      emitToRestaurant(req.restaurantId, 'table:updated', {
        tableId: table._id,
        tableNumber: table.tableNumber,
        status: table.status,
      });
    }

    emitToRestaurant(req.restaurantId, 'order:new', order);

    res.status(201).json({ order });
  })
);

// Update order status (e.g., served)
router.patch(
  '/orders/:id/status',
  asyncHandler(async (req, res) => {
    const { status } = req.body;
    const order = await Order.findOneAndUpdate(
      { _id: req.params.id, restaurantId: req.restaurantId },
      { status },
      { new: true }
    );
    if (!order) return res.status(404).json({ error: 'Order not found' });

    emitToRestaurant(req.restaurantId, 'order:updated', order);
    emitToTable(order.tableId, 'order:updated', order);
    res.json({ order });
  })
);

// Mark bill paid manually by waiter
router.post(
  '/orders/:id/mark-paid',
  asyncHandler(async (req, res) => {
    const { method = 'cash', tip = 0, freeTable = true } = req.body;
    const order = await Order.findOne({ _id: req.params.id, restaurantId: req.restaurantId });
    if (!order) return res.status(404).json({ error: 'Order not found' });

    const remaining = Math.max(0, order.total - order.paidAmount);
    if (remaining > 0) {
      await Payment.create({
        restaurantId: req.restaurantId,
        orderId: order._id,
        tableId: order.tableId,
        amount: remaining,
        tip: Number(tip || 0),
        method,
        status: 'completed',
      });
    }

    order.paidAmount = order.total;
    order.tip = Number((order.tip + Number(tip || 0)).toFixed(2));
    order.paymentStatus = 'paid';
    order.status = 'completed';
    await order.save();

    if (freeTable) {
      const table = await Table.findByIdAndUpdate(
        order.tableId,
        { status: 'available', currentSessionId: null },
        { new: true }
      );
      if (table) {
        emitToRestaurant(req.restaurantId, 'table:updated', {
          tableId: table._id,
          tableNumber: table.tableNumber,
          status: table.status,
        });
      }
    }

    emitToRestaurant(req.restaurantId, 'order:updated', order);
    emitToTable(order.tableId, 'order:updated', order);

    res.json({ order });
  })
);

// Acknowledge / resolve help requests
router.patch(
  '/help/:id',
  asyncHandler(async (req, res) => {
    const { status } = req.body;
    if (!['acknowledged', 'resolved'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }
    const updates = { status };
    if (status === 'resolved') {
      updates.resolvedBy = req.user.id;
      updates.resolvedAt = new Date();
    }
    const helpRequest = await HelpRequest.findOneAndUpdate(
      { _id: req.params.id, restaurantId: req.restaurantId },
      updates,
      { new: true }
    );
    if (!helpRequest) return res.status(404).json({ error: 'Help request not found' });

    emitToRestaurant(req.restaurantId, 'help:updated', helpRequest);
    res.json({ helpRequest });
  })
);

module.exports = router;
