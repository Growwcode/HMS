const express = require('express');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const env = require('../config/env');
const asyncHandler = require('../utils/asyncHandler');
const { authenticateStaff } = require('../middleware/auth');
const { requireActiveSubscription } = require('../middleware/subscription');
const { User, Restaurant, Subscription, Table, Settings } = require('../models');
const { emitToRestaurant } = require('../socket');

const router = express.Router();

// Staff & Superadmin Login
router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+passwordHash');
    if (!user || !user.isActive) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const valid = await user.comparePassword(password);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const token = jwt.sign(
      {
        userId: user._id.toString(),
        role: user.role,
        restaurantId: user.restaurantId ? user.restaurantId.toString() : null,
      },
      env.jwtSecret,
      { expiresIn: env.jwtExpiresIn }
    );

    let restaurant = null;
    let subscription = null;
    if (user.restaurantId) {
      restaurant = await Restaurant.findById(user.restaurantId).lean();
      subscription = await Subscription.findOne({ restaurantId: user.restaurantId })
        .populate('planId')
        .lean();
    }

    res.json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        station: user.station,
        restaurantId: user.restaurantId,
      },
      restaurant,
      subscription,
    });
  })
);

// Current authenticated staff/superadmin profile
router.get(
  '/me',
  authenticateStaff,
  asyncHandler(async (req, res) => {
    let restaurant = null;
    let subscription = null;
    if (req.user.restaurantId) {
      restaurant = await Restaurant.findById(req.user.restaurantId).lean();
      subscription = await Subscription.findOne({ restaurantId: req.user.restaurantId })
        .populate('planId')
        .lean();
    }
    res.json({ user: req.user, restaurant, subscription });
  })
);

// Customer QR scan -> table-session token (no login required)
router.post(
  '/customer/session',
  asyncHandler(async (req, res, next) => {
    const { qrToken } = req.body;
    if (!qrToken) {
      return res.status(400).json({ error: 'QR token is required' });
    }

    const table = await Table.findOne({ qrToken });
    if (!table) {
      return res.status(404).json({ error: 'Invalid QR code. Table not found.' });
    }

    req.restaurantId = table.restaurantId.toString();
    req.tableRecord = table;
    next();
  }),
  requireActiveSubscription,
  asyncHandler(async (req, res) => {
    const table = req.tableRecord;
    if (!table.currentSessionId) {
      table.currentSessionId = crypto.randomUUID();
    }
    if (table.status === 'available') {
      table.status = 'occupied';
    }
    await table.save();

    const [restaurant, settings] = await Promise.all([
      Restaurant.findById(table.restaurantId).lean(),
      Settings.findOne({ restaurantId: table.restaurantId }).lean(),
    ]);

    const token = jwt.sign(
      {
        type: 'customer',
        restaurantId: table.restaurantId.toString(),
        tableId: table._id.toString(),
        tableNumber: table.tableNumber,
        sessionId: table.currentSessionId,
      },
      env.jwtSecret,
      { expiresIn: env.customerTokenExpiresIn }
    );

    emitToRestaurant(table.restaurantId, 'table:updated', {
      tableId: table._id,
      tableNumber: table.tableNumber,
      status: table.status,
    });

    res.json({
      token,
      table: {
        id: table._id,
        tableNumber: table.tableNumber,
        name: table.name,
        floorArea: table.floorArea,
        status: table.status,
      },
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
      settings,
    });
  })
);

module.exports = router;
