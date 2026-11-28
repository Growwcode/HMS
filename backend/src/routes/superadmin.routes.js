const express = require('express');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const asyncHandler = require('../utils/asyncHandler');
const { authenticateStaff, requireRoles } = require('../middleware/auth');
const {
  Restaurant,
  Plan,
  Subscription,
  User,
  Settings,
  Order,
  Payment,
} = require('../models');

const router = express.Router();

router.use(authenticateStaff, requireRoles('superadmin'));

// Platform Analytics
router.get(
  '/analytics',
  asyncHandler(async (req, res) => {
    const [restaurants, subscriptions, ordersCount, paymentsAgg] = await Promise.all([
      Restaurant.countDocuments(),
      Subscription.find().populate('planId').lean(),
      Order.countDocuments(),
      Payment.aggregate([
        { $match: { status: 'completed' } },
        { $group: { _id: null, totalOrderVolume: { $sum: '$amount' } } },
      ]),
    ]);

    const now = new Date();
    let activeSubs = 0;
    let expiredSubs = 0;
    let suspendedSubs = 0;
    let subscriptionRevenue = 0;

    for (const sub of subscriptions) {
      const isExpired = sub.status === 'expired' || (sub.status === 'active' && new Date(sub.expiryDate) < now);
      if (sub.status === 'suspended') suspendedSubs += 1;
      else if (isExpired) expiredSubs += 1;
      else if (sub.status === 'active') activeSubs += 1;

      subscriptionRevenue += Number(sub.amountPaid || 0);
    }

    res.json({
      totalRestaurants: restaurants,
      activeSubscriptions: activeSubs,
      expiredSubscriptions: expiredSubs,
      suspendedSubscriptions: suspendedSubs,
      subscriptionRevenue,
      totalOrders: ordersCount,
      totalOrderVolume: paymentsAgg[0]?.totalOrderVolume || 0,
    });
  })
);

// Restaurants CRUD & Onboarding
router.get(
  '/restaurants',
  asyncHandler(async (req, res) => {
    const restaurants = await Restaurant.find().sort({ createdAt: -1 }).lean();
    const subs = await Subscription.find().populate('planId').lean();
    const subMap = new Map(subs.map((s) => [s.restaurantId.toString(), s]));

    const result = restaurants.map((r) => ({
      ...r,
      subscription: subMap.get(r._id.toString()) || null,
    }));
    res.json({ restaurants: result });
  })
);

router.post(
  '/restaurants',
  asyncHandler(async (req, res) => {
    const {
      name,
      slug,
      address,
      phone,
      email,
      currency,
      wifiName,
      wifiPassword,
      ownerName,
      ownerEmail,
      ownerPassword,
      planId,
      billingCycle = 'monthly',
    } = req.body;

    if (!name || !ownerName || !ownerEmail || !ownerPassword) {
      return res.status(400).json({ error: 'Restaurant name and owner details are required' });
    }

    const generatedSlug =
      (slug || name)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '') +
      '-' +
      Math.floor(100 + Math.random() * 900);

    const existingUser = await User.findOne({ email: ownerEmail.toLowerCase().trim() });
    if (existingUser) {
      return res.status(409).json({ error: 'Owner email is already registered' });
    }

    const restaurant = await Restaurant.create({
      name,
      slug: slug ? slug.toLowerCase().trim() : generatedSlug,
      address,
      phone,
      email,
      currency: currency || 'USD',
      wifiName: wifiName || `${name} Guest WiFi`,
      wifiPassword: wifiPassword || 'welcome123',
    });

    await Settings.create({ restaurantId: restaurant._id });

    const passwordHash = await User.hashPassword(ownerPassword);
    const owner = await User.create({
      restaurantId: restaurant._id,
      name: ownerName,
      email: ownerEmail,
      passwordHash,
      role: 'owner',
    });

    let subscription = null;
    if (planId) {
      const plan = await Plan.findById(planId);
      if (plan) {
        const startDate = new Date();
        const expiryDate = new Date(startDate);
        if (billingCycle === 'yearly') expiryDate.setFullYear(expiryDate.getFullYear() + 1);
        else expiryDate.setMonth(expiryDate.getMonth() + 1);

        subscription = await Subscription.create({
          restaurantId: restaurant._id,
          planId: plan._id,
          billingCycle,
          amountPaid: billingCycle === 'yearly' ? plan.yearlyPrice : plan.monthlyPrice,
          startDate,
          expiryDate,
          status: 'active',
        });
      }
    }

    res.status(201).json({
      restaurant,
      owner: { id: owner._id, name: owner.name, email: owner.email, role: owner.role },
      subscription,
    });
  })
);

router.put(
  '/restaurants/:id',
  asyncHandler(async (req, res) => {
    const restaurant = await Restaurant.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!restaurant) return res.status(404).json({ error: 'Restaurant not found' });
    res.json({ restaurant });
  })
);

router.delete(
  '/restaurants/:id',
  asyncHandler(async (req, res) => {
    const restaurant = await Restaurant.findById(req.params.id);
    if (!restaurant) return res.status(404).json({ error: 'Restaurant not found' });
    restaurant.isActive = !restaurant.isActive;
    await restaurant.save();
    res.json({ restaurant });
  })
);

// Plans CRUD
router.get(
  '/plans',
  asyncHandler(async (req, res) => {
    const plans = await Plan.find().sort({ monthlyPrice: 1 }).lean();
    res.json({ plans });
  })
);

router.post(
  '/plans',
  asyncHandler(async (req, res) => {
    const plan = await Plan.create(req.body);
    res.status(201).json({ plan });
  })
);

router.put(
  '/plans/:id',
  asyncHandler(async (req, res) => {
    const plan = await Plan.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!plan) return res.status(404).json({ error: 'Plan not found' });
    res.json({ plan });
  })
);

router.delete(
  '/plans/:id',
  asyncHandler(async (req, res) => {
    const plan = await Plan.findByIdAndDelete(req.params.id);
    if (!plan) return res.status(404).json({ error: 'Plan not found' });
    res.json({ message: 'Plan deleted' });
  })
);

// Subscriptions management
router.get(
  '/subscriptions',
  asyncHandler(async (req, res) => {
    const subscriptions = await Subscription.find()
      .populate('restaurantId', 'name email slug isActive')
      .populate('planId')
      .sort({ updatedAt: -1 })
      .lean();
    res.json({ subscriptions });
  })
);

router.post(
  '/subscriptions/assign',
  asyncHandler(async (req, res) => {
    const { restaurantId, planId, billingCycle = 'monthly', customExpiryDate, notes } = req.body;
    const plan = await Plan.findById(planId);
    if (!plan) return res.status(404).json({ error: 'Plan not found' });

    const startDate = new Date();
    const expiryDate = customExpiryDate ? new Date(customExpiryDate) : new Date(startDate);
    if (!customExpiryDate) {
      if (billingCycle === 'yearly') expiryDate.setFullYear(expiryDate.getFullYear() + 1);
      else expiryDate.setMonth(expiryDate.getMonth() + 1);
    }

    const amountPaid = billingCycle === 'yearly' ? plan.yearlyPrice : plan.monthlyPrice;

    const subscription = await Subscription.findOneAndUpdate(
      { restaurantId },
      {
        restaurantId,
        planId,
        billingCycle,
        amountPaid,
        startDate,
        expiryDate,
        status: 'active',
        notes: notes || '',
      },
      { new: true, upsert: true, runValidators: true }
    ).populate('planId');

    res.json({ subscription });
  })
);

router.patch(
  '/subscriptions/:id/status',
  asyncHandler(async (req, res) => {
    const { status } = req.body;
    if (!['active', 'expired', 'suspended'].includes(status)) {
      return res.status(400).json({ error: 'Invalid subscription status' });
    }
    const subscription = await Subscription.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    ).populate('planId');
    if (!subscription) return res.status(404).json({ error: 'Subscription not found' });
    res.json({ subscription });
  })
);

// Impersonate any restaurant
router.post(
  '/impersonate/:restaurantId',
  asyncHandler(async (req, res) => {
    const restaurant = await Restaurant.findById(req.params.restaurantId).lean();
    if (!restaurant) return res.status(404).json({ error: 'Restaurant not found' });

    const token = jwt.sign(
      {
        userId: req.user.id,
        role: 'superadmin',
        impersonatedRole: 'owner',
        impersonatedBy: req.user.id,
        restaurantId: restaurant._id.toString(),
      },
      env.jwtSecret,
      { expiresIn: '4h' }
    );

    const subscription = await Subscription.findOne({ restaurantId: restaurant._id })
      .populate('planId')
      .lean();

    res.json({
      token,
      restaurant,
      subscription,
      user: {
        id: req.user.id,
        name: `${req.user.name} (Impersonating)`,
        email: req.user.email,
        role: 'owner',
        restaurantId: restaurant._id,
        impersonatedBy: req.user.id,
      },
    });
  })
);

module.exports = router;
