const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const { authenticateCustomer } = require('../middleware/auth');
const { requireTenant } = require('../middleware/tenancy');
const { requireActiveSubscription } = require('../middleware/subscription');
const { sendReceiptEmail } = require('../utils/email');
const { emitToRestaurant, emitToTable } = require('../socket');
const {
  Restaurant,
  Settings,
  Category,
  MenuItem,
  Deal,
  Reward,
  Game,
  Order,
  HelpRequest,
  Payment,
  Review,
  Table,
} = require('../models');

const router = express.Router();

router.use(authenticateCustomer, requireTenant, requireActiveSubscription);

// Load everything needed for the customer QR session
router.get(
  '/bootstrap',
  asyncHandler(async (req, res) => {
    const restaurantId = req.restaurantId;
    const [restaurant, settings, categories, menuItems, deals, rewards, games, orders, table] =
      await Promise.all([
        Restaurant.findById(restaurantId).lean(),
        Settings.findOne({ restaurantId }).lean(),
        Category.find({ restaurantId, isActive: true }).sort({ sortOrder: 1 }).lean(),
        MenuItem.find({ restaurantId, isAvailable: true }).sort({ isFeatured: -1, name: 1 }).lean(),
        Deal.find({ restaurantId, isActive: true }).lean(),
        Reward.find({ restaurantId, isActive: true }).sort({ pointsRequired: 1 }).lean(),
        Game.find({ restaurantId, isActive: true }).lean(),
        Order.find({
          restaurantId,
          tableId: req.customer.tableId,
          sessionId: req.customer.sessionId,
          status: { $ne: 'cancelled' },
        })
          .sort({ createdAt: -1 })
          .lean(),
        Table.findById(req.customer.tableId).lean(),
      ]);

    res.json({
      restaurant: {
        id: restaurant._id,
        name: restaurant.name,
        logo: restaurant.logo,
        currency: restaurant.currency,
        taxRate: restaurant.taxRate,
        serviceChargeRate: restaurant.serviceChargeRate,
        wifiName: restaurant.wifiName,
        wifiPassword: restaurant.wifiPassword,
      },
      table,
      settings,
      categories,
      menuItems,
      deals,
      rewards,
      games,
      orders,
    });
  })
);

// Place an order from QR cart
router.post(
  '/orders',
  asyncHandler(async (req, res) => {
    const { items = [], dealCode = '', customerNotes = '' } = req.body;
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Your cart is empty' });
    }

    const [restaurant, settings, menuDocs] = await Promise.all([
      Restaurant.findById(req.restaurantId).lean(),
      Settings.findOne({ restaurantId: req.restaurantId }).lean(),
      MenuItem.find({
        _id: { $in: items.map((i) => i.menuItemId) },
        restaurantId: req.restaurantId,
      }).lean(),
    ]);

    const menuMap = new Map(menuDocs.map((m) => [m._id.toString(), m]));
    const orderItems = [];
    let subtotal = 0;

    for (const cartItem of items) {
      const doc = menuMap.get(String(cartItem.menuItemId));
      if (!doc) continue;
      let unitPrice = doc.price;
      if (cartItem.size && Array.isArray(doc.sizes)) {
        const matchedSize = doc.sizes.find((s) => s.name === cartItem.size);
        if (matchedSize) unitPrice = matchedSize.price;
      }
      const qty = Math.max(1, Number(cartItem.quantity) || 1);
      subtotal += unitPrice * qty;
      orderItems.push({
        menuItemId: doc._id,
        name: doc.name,
        size: cartItem.size || '',
        quantity: qty,
        unitPrice,
        notes: cartItem.notes || '',
        station: doc.station || 'kitchen',
        itemStatus: 'new',
      });
    }

    if (orderItems.length === 0) {
      return res.status(400).json({ error: 'No valid menu items in cart' });
    }

    let discount = 0;
    if (dealCode) {
      const deal = await Deal.findOne({
        restaurantId: req.restaurantId,
        code: dealCode.toUpperCase().trim(),
        isActive: true,
      }).lean();
      if (deal && subtotal >= (deal.minOrderAmount || 0)) {
        discount =
          deal.discountType === 'percentage'
            ? (subtotal * deal.discountValue) / 100
            : Math.min(subtotal, deal.discountValue);
      }
    }

    const taxable = Math.max(0, subtotal - discount);
    const tax = Number(((taxable * (restaurant.taxRate || 0)) / 100).toFixed(2));
    const total = Number((taxable + tax).toFixed(2));

    const autoKitchen = Boolean(settings?.autoSendToKitchen);
    const orderNumber = `ORD-${Date.now().toString().slice(-5)}`;

    const order = await Order.create({
      restaurantId: req.restaurantId,
      tableId: req.customer.tableId,
      tableNumber: req.customer.tableNumber,
      orderNumber,
      sessionId: req.customer.sessionId,
      source: 'qr',
      status: autoKitchen ? 'sent_to_kitchen' : 'pending_waiter',
      items: orderItems,
      subtotal: Number(subtotal.toFixed(2)),
      discount: Number(discount.toFixed(2)),
      tax,
      total,
      dealCode: dealCode.toUpperCase().trim(),
      customerNotes,
      kitchenSentAt: autoKitchen ? new Date() : null,
    });

    emitToRestaurant(req.restaurantId, 'order:new', order);

    res.status(201).json({ order });
  })
);

router.get(
  '/orders',
  asyncHandler(async (req, res) => {
    const orders = await Order.find({
      restaurantId: req.restaurantId,
      tableId: req.customer.tableId,
      sessionId: req.customer.sessionId,
      status: { $ne: 'cancelled' },
    })
      .sort({ createdAt: -1 })
      .lean();
    res.json({ orders });
  })
);

// Call waiter / help request
router.post(
  '/help',
  asyncHandler(async (req, res) => {
    const { type = 'call_waiter', message = '' } = req.body;
    const helpRequest = await HelpRequest.create({
      restaurantId: req.restaurantId,
      tableId: req.customer.tableId,
      tableNumber: req.customer.tableNumber,
      type,
      message,
    });

    emitToRestaurant(req.restaurantId, 'help:new', helpRequest);
    res.status(201).json({ helpRequest });
  })
);

// Pay / split bill / tip / email receipt
router.post(
  '/pay',
  asyncHandler(async (req, res) => {
    const { orderId, amount, tip = 0, splitCount = 1, method = 'card', customerEmail = '' } = req.body;
    const order = await Order.findOne({
      _id: orderId,
      restaurantId: req.restaurantId,
      tableId: req.customer.tableId,
    });

    if (!order) return res.status(404).json({ error: 'Order not found' });

    const payAmount = Number(amount || Math.max(0, order.total - order.paidAmount));
    const tipAmount = Number(tip || 0);

    const payment = await Payment.create({
      restaurantId: req.restaurantId,
      orderId: order._id,
      tableId: order.tableId,
      amount: payAmount,
      tip: tipAmount,
      splitCount,
      method,
      customerEmail,
      status: 'completed',
    });

    order.paidAmount = Number((order.paidAmount + payAmount).toFixed(2));
    order.tip = Number((order.tip + tipAmount).toFixed(2));
    order.paymentStatus = order.paidAmount >= order.total - 0.01 ? 'paid' : 'partial';
    if (order.paymentStatus === 'paid' && order.status === 'served') {
      order.status = 'completed';
    }
    await order.save();

    if (customerEmail) {
      const restaurant = await Restaurant.findById(req.restaurantId).lean();
      await sendReceiptEmail({
        to: customerEmail,
        restaurantName: restaurant?.name || 'Restaurant',
        order,
        payment,
      });
      payment.receiptSent = true;
      await payment.save();
    }

    emitToRestaurant(req.restaurantId, 'order:updated', order);
    emitToTable(order.tableId, 'order:updated', order);

    res.json({ payment, order });
  })
);

// Submit review
router.post(
  '/reviews',
  asyncHandler(async (req, res) => {
    const { orderId, customerName = 'Guest', rating, foodRating, serviceRating, comment = '' } = req.body;
    if (!rating) return res.status(400).json({ error: 'Rating is required' });

    const review = await Review.create({
      restaurantId: req.restaurantId,
      orderId: orderId || null,
      tableId: req.customer.tableId,
      customerName,
      rating,
      foodRating: foodRating || rating,
      serviceRating: serviceRating || rating,
      comment,
    });

    res.status(201).json({ review });
  })
);

module.exports = router;
