const { Subscription, Restaurant } = require('../models');

async function requireActiveSubscription(req, res, next) {
  try {
    const restaurantId = req.restaurantId;
    if (!restaurantId) {
      return res.status(400).json({ error: 'Restaurant context required' });
    }

    const restaurant = await Restaurant.findById(restaurantId).lean();
    if (!restaurant || !restaurant.isActive) {
      return res.status(403).json({
        error: 'This restaurant account is currently inactive.',
        code: 'RESTAURANT_INACTIVE',
      });
    }

    const sub = await Subscription.findOne({ restaurantId });
    if (!sub) {
      return res.status(403).json({
        error: 'No active subscription found for this restaurant.',
        code: 'SUBSCRIPTION_INACTIVE',
        status: 'none',
      });
    }

    const now = new Date();
    if (sub.status === 'active' && sub.expiryDate && now > new Date(sub.expiryDate)) {
      sub.status = 'expired';
      await sub.save();
    }

    if (sub.status !== 'active') {
      return res.status(403).json({
        error:
          sub.status === 'suspended'
            ? 'This restaurant subscription has been suspended. Please contact platform support.'
            : 'This restaurant subscription has expired. Please renew to continue.',
        code: 'SUBSCRIPTION_INACTIVE',
        status: sub.status,
        expiryDate: sub.expiryDate,
      });
    }

    req.subscription = sub;
    next();
  } catch (err) {
    next(err);
  }
}

module.exports = { requireActiveSubscription };
