const express = require('express');
const crypto = require('crypto');
const QRCode = require('qrcode');
const env = require('../config/env');
const asyncHandler = require('../utils/asyncHandler');
const { authenticateStaff, requireRoles } = require('../middleware/auth');
const { requireTenant } = require('../middleware/tenancy');
const { requireActiveSubscription } = require('../middleware/subscription');
const {
  Restaurant,
  Settings,
  Category,
  MenuItem,
  Deal,
  Table,
  User,
  Reward,
  Game,
  Order,
  Review,
  Subscription,
} = require('../models');

const router = express.Router();

router.use(authenticateStaff, requireTenant, requireActiveSubscription, requireRoles('owner', 'manager'));

// Subscription status for this restaurant
router.get(
  '/subscription',
  asyncHandler(async (req, res) => {
    const subscription = await Subscription.findOne({ restaurantId: req.restaurantId })
      .populate('planId')
      .lean();
    res.json({ subscription });
  })
);

// Restaurant profile & settings
router.get(
  '/settings',
  asyncHandler(async (req, res) => {
    const [restaurant, settings] = await Promise.all([
      Restaurant.findById(req.restaurantId).lean(),
      Settings.findOne({ restaurantId: req.restaurantId }).lean(),
    ]);
    res.json({ restaurant, settings });
  })
);

router.put(
  '/settings',
  asyncHandler(async (req, res) => {
    const { restaurant: restUpdates, settings: settingsUpdates } = req.body;
    const [restaurant, settings] = await Promise.all([
      restUpdates
        ? Restaurant.findByIdAndUpdate(req.restaurantId, restUpdates, { new: true })
        : Restaurant.findById(req.restaurantId),
      settingsUpdates
        ? Settings.findOneAndUpdate(
            { restaurantId: req.restaurantId },
            { ...settingsUpdates, restaurantId: req.restaurantId },
            { new: true, upsert: true }
          )
        : Settings.findOne({ restaurantId: req.restaurantId }),
    ]);
    res.json({ restaurant, settings });
  })
);

// Categories CRUD
router.get(
  '/categories',
  asyncHandler(async (req, res) => {
    const categories = await Category.find({ restaurantId: req.restaurantId })
      .sort({ sortOrder: 1, name: 1 })
      .lean();
    res.json({ categories });
  })
);

router.post(
  '/categories',
  asyncHandler(async (req, res) => {
    const category = await Category.create({ ...req.body, restaurantId: req.restaurantId });
    res.status(201).json({ category });
  })
);

router.put(
  '/categories/:id',
  asyncHandler(async (req, res) => {
    const category = await Category.findOneAndUpdate(
      { _id: req.params.id, restaurantId: req.restaurantId },
      req.body,
      { new: true, runValidators: true }
    );
    if (!category) return res.status(404).json({ error: 'Category not found' });
    res.json({ category });
  })
);

router.delete(
  '/categories/:id',
  asyncHandler(async (req, res) => {
    const category = await Category.findOneAndDelete({
      _id: req.params.id,
      restaurantId: req.restaurantId,
    });
    if (!category) return res.status(404).json({ error: 'Category not found' });
    res.json({ message: 'Category deleted' });
  })
);

// Menu Items CRUD
router.get(
  '/menu-items',
  asyncHandler(async (req, res) => {
    const items = await MenuItem.find({ restaurantId: req.restaurantId })
      .populate('categoryId', 'name station')
      .sort({ createdAt: -1 })
      .lean();
    res.json({ items });
  })
);

router.post(
  '/menu-items',
  asyncHandler(async (req, res) => {
    const item = await MenuItem.create({ ...req.body, restaurantId: req.restaurantId });
    res.status(201).json({ item });
  })
);

router.put(
  '/menu-items/:id',
  asyncHandler(async (req, res) => {
    const item = await MenuItem.findOneAndUpdate(
      { _id: req.params.id, restaurantId: req.restaurantId },
      req.body,
      { new: true, runValidators: true }
    );
    if (!item) return res.status(404).json({ error: 'Menu item not found' });
    res.json({ item });
  })
);

router.delete(
  '/menu-items/:id',
  asyncHandler(async (req, res) => {
    const item = await MenuItem.findOneAndDelete({
      _id: req.params.id,
      restaurantId: req.restaurantId,
    });
    if (!item) return res.status(404).json({ error: 'Menu item not found' });
    res.json({ message: 'Menu item deleted' });
  })
);

// Deals CRUD
router.get(
  '/deals',
  asyncHandler(async (req, res) => {
    const deals = await Deal.find({ restaurantId: req.restaurantId }).sort({ createdAt: -1 }).lean();
    res.json({ deals });
  })
);

router.post(
  '/deals',
  asyncHandler(async (req, res) => {
    const deal = await Deal.create({ ...req.body, restaurantId: req.restaurantId });
    res.status(201).json({ deal });
  })
);

router.put(
  '/deals/:id',
  asyncHandler(async (req, res) => {
    const deal = await Deal.findOneAndUpdate(
      { _id: req.params.id, restaurantId: req.restaurantId },
      req.body,
      { new: true, runValidators: true }
    );
    if (!deal) return res.status(404).json({ error: 'Deal not found' });
    res.json({ deal });
  })
);

router.delete(
  '/deals/:id',
  asyncHandler(async (req, res) => {
    const deal = await Deal.findOneAndDelete({ _id: req.params.id, restaurantId: req.restaurantId });
    if (!deal) return res.status(404).json({ error: 'Deal not found' });
    res.json({ message: 'Deal deleted' });
  })
);

// Tables & QR Generation
router.get(
  '/tables',
  asyncHandler(async (req, res) => {
    const tables = await Table.find({ restaurantId: req.restaurantId })
      .sort({ tableNumber: 1 })
      .lean();
    res.json({ tables });
  })
);

router.post(
  '/tables',
  asyncHandler(async (req, res) => {
    const qrToken = crypto.randomBytes(16).toString('hex');
    const table = await Table.create({
      ...req.body,
      restaurantId: req.restaurantId,
      qrToken,
    });
    res.status(201).json({ table });
  })
);

router.put(
  '/tables/:id',
  asyncHandler(async (req, res) => {
    const table = await Table.findOneAndUpdate(
      { _id: req.params.id, restaurantId: req.restaurantId },
      req.body,
      { new: true, runValidators: true }
    );
    if (!table) return res.status(404).json({ error: 'Table not found' });
    res.json({ table });
  })
);

router.delete(
  '/tables/:id',
  asyncHandler(async (req, res) => {
    const table = await Table.findOneAndDelete({ _id: req.params.id, restaurantId: req.restaurantId });
    if (!table) return res.status(404).json({ error: 'Table not found' });
    res.json({ message: 'Table deleted' });
  })
);

router.get(
  '/tables/:id/qr',
  asyncHandler(async (req, res) => {
    const table = await Table.findOne({ _id: req.params.id, restaurantId: req.restaurantId }).lean();
    if (!table) return res.status(404).json({ error: 'Table not found' });
    const url = `${env.customerAppUrl}?qr=${table.qrToken}`;
    const qrDataUrl = await QRCode.toDataURL(url, { width: 320, margin: 2 });
    res.json({ url, qrDataUrl, qrToken: table.qrToken, tableNumber: table.tableNumber });
  })
);

// Staff & Roles CRUD
router.get(
  '/staff',
  asyncHandler(async (req, res) => {
    const staff = await User.find({
      restaurantId: req.restaurantId,
      role: { $in: ['owner', 'manager', 'waiter', 'kitchen'] },
    })
      .sort({ createdAt: -1 })
      .lean();
    res.json({ staff });
  })
);

router.post(
  '/staff',
  asyncHandler(async (req, res) => {
    const { name, email, password, role, station } = req.body;
    if (!name || !email || !password || !role) {
      return res.status(400).json({ error: 'Name, email, password, and role are required' });
    }
    if (!['owner', 'manager', 'waiter', 'kitchen'].includes(role)) {
      return res.status(400).json({ error: 'Invalid staff role' });
    }
    const passwordHash = await User.hashPassword(password);
    const member = await User.create({
      restaurantId: req.restaurantId,
      name,
      email,
      passwordHash,
      role,
      station: station || 'all',
    });
    res.status(201).json({
      member: {
        _id: member._id,
        name: member.name,
        email: member.email,
        role: member.role,
        station: member.station,
        isActive: member.isActive,
      },
    });
  })
);

router.put(
  '/staff/:id',
  asyncHandler(async (req, res) => {
    const updates = { ...req.body };
    if (updates.password) {
      updates.passwordHash = await User.hashPassword(updates.password);
      delete updates.password;
    }
    const member = await User.findOneAndUpdate(
      { _id: req.params.id, restaurantId: req.restaurantId },
      updates,
      { new: true, runValidators: true }
    );
    if (!member) return res.status(404).json({ error: 'Staff member not found' });
    res.json({ member });
  })
);

router.delete(
  '/staff/:id',
  asyncHandler(async (req, res) => {
    const member = await User.findOneAndDelete({ _id: req.params.id, restaurantId: req.restaurantId });
    if (!member) return res.status(404).json({ error: 'Staff member not found' });
    res.json({ message: 'Staff member removed' });
  })
);

// Rewards CRUD
router.get(
  '/rewards',
  asyncHandler(async (req, res) => {
    const rewards = await Reward.find({ restaurantId: req.restaurantId }).sort({ pointsRequired: 1 }).lean();
    res.json({ rewards });
  })
);

router.post(
  '/rewards',
  asyncHandler(async (req, res) => {
    const reward = await Reward.create({ ...req.body, restaurantId: req.restaurantId });
    res.status(201).json({ reward });
  })
);

router.put(
  '/rewards/:id',
  asyncHandler(async (req, res) => {
    const reward = await Reward.findOneAndUpdate(
      { _id: req.params.id, restaurantId: req.restaurantId },
      req.body,
      { new: true }
    );
    if (!reward) return res.status(404).json({ error: 'Reward not found' });
    res.json({ reward });
  })
);

router.delete(
  '/rewards/:id',
  asyncHandler(async (req, res) => {
    const reward = await Reward.findOneAndDelete({ _id: req.params.id, restaurantId: req.restaurantId });
    if (!reward) return res.status(404).json({ error: 'Reward not found' });
    res.json({ message: 'Reward deleted' });
  })
);

// Games CRUD
router.get(
  '/games',
  asyncHandler(async (req, res) => {
    const games = await Game.find({ restaurantId: req.restaurantId }).lean();
    res.json({ games });
  })
);

router.post(
  '/games',
  asyncHandler(async (req, res) => {
    const game = await Game.create({ ...req.body, restaurantId: req.restaurantId });
    res.status(201).json({ game });
  })
);

router.put(
  '/games/:id',
  asyncHandler(async (req, res) => {
    const game = await Game.findOneAndUpdate(
      { _id: req.params.id, restaurantId: req.restaurantId },
      req.body,
      { new: true }
    );
    if (!game) return res.status(404).json({ error: 'Game not found' });
    res.json({ game });
  })
);

router.delete(
  '/games/:id',
  asyncHandler(async (req, res) => {
    const game = await Game.findOneAndDelete({ _id: req.params.id, restaurantId: req.restaurantId });
    if (!game) return res.status(404).json({ error: 'Game not found' });
    res.json({ message: 'Game deleted' });
  })
);

// Reports: sales, top dishes, peak hours, reviews
router.get(
  '/reports',
  asyncHandler(async (req, res) => {
    const [orders, reviews] = await Promise.all([
      Order.find({ restaurantId: req.restaurantId, status: { $ne: 'cancelled' } }).lean(),
      Review.find({ restaurantId: req.restaurantId }).sort({ createdAt: -1 }).limit(50).lean(),
    ]);

    let totalSales = 0;
    let totalTips = 0;
    const dishCounts = {};
    const hourCounts = Array.from({ length: 24 }, (_, h) => ({ hour: h, orders: 0, revenue: 0 }));

    for (const order of orders) {
      totalSales += Number(order.total || 0);
      totalTips += Number(order.tip || 0);

      const hr = new Date(order.placedAt || order.createdAt).getHours();
      if (hourCounts[hr]) {
        hourCounts[hr].orders += 1;
        hourCounts[hr].revenue += Number(order.total || 0);
      }

      for (const item of order.items || []) {
        if (!dishCounts[item.name]) {
          dishCounts[item.name] = { name: item.name, quantity: 0, revenue: 0 };
        }
        dishCounts[item.name].quantity += item.quantity;
        dishCounts[item.name].revenue += item.quantity * item.unitPrice;
      }
    }

    const topDishes = Object.values(dishCounts)
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 10);

    const avgRating = reviews.length
      ? Number((reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1))
      : 0;

    res.json({
      summary: {
        totalOrders: orders.length,
        totalSales: Number(totalSales.toFixed(2)),
        totalTips: Number(totalTips.toFixed(2)),
        avgOrderValue: orders.length ? Number((totalSales / orders.length).toFixed(2)) : 0,
        avgRating,
        reviewCount: reviews.length,
      },
      topDishes,
      peakHours: hourCounts.filter((h) => h.orders > 0),
      reviews,
    });
  })
);

module.exports = router;
