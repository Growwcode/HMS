const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const { authenticateStaff, requireRoles } = require('../middleware/auth');
const { requireTenant } = require('../middleware/tenancy');
const { requireActiveSubscription } = require('../middleware/subscription');
const { emitToRestaurant, emitToTable } = require('../socket');
const { Order } = require('../models');

const router = express.Router();

router.use(authenticateStaff, requireTenant, requireActiveSubscription, requireRoles('owner', 'manager', 'kitchen'));

// Get active kitchen orders (with optional station filter)
router.get(
  '/orders',
  asyncHandler(async (req, res) => {
    const { station } = req.query;
    const query = {
      restaurantId: req.restaurantId,
      status: { $in: ['sent_to_kitchen', 'preparing', 'ready'] },
    };
    if (station && station !== 'all') {
      query['items.station'] = station;
    }

    const orders = await Order.find(query).sort({ kitchenSentAt: 1, createdAt: 1 }).lean();
    res.json({ orders });
  })
);

// Update kitchen order status: sent_to_kitchen -> preparing -> ready
router.patch(
  '/orders/:id/status',
  asyncHandler(async (req, res) => {
    const { status } = req.body;
    if (!['sent_to_kitchen', 'preparing', 'ready'].includes(status)) {
      return res.status(400).json({ error: 'Invalid kitchen status' });
    }

    const order = await Order.findOne({ _id: req.params.id, restaurantId: req.restaurantId });
    if (!order) return res.status(404).json({ error: 'Order not found' });

    order.status = status;
    if (status === 'ready') {
      order.readyAt = new Date();
    }
    await order.save();

    emitToRestaurant(req.restaurantId, 'order:updated', order);
    emitToTable(order.tableId, 'order:updated', order);

    if (status === 'ready') {
      emitToRestaurant(req.restaurantId, 'kitchen:ready', {
        orderId: order._id,
        orderNumber: order.orderNumber,
        tableNumber: order.tableNumber,
        readyAt: order.readyAt,
      });
    }

    res.json({ order });
  })
);

module.exports = router;
