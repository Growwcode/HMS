function requireTenant(req, res, next) {
  if (req.customer?.restaurantId) {
    req.restaurantId = req.customer.restaurantId;
    return next();
  }

  if (req.user?.restaurantId) {
    req.restaurantId = req.user.restaurantId;
    return next();
  }

  if (req.user?.actualRole === 'superadmin') {
    const headerTenant = req.headers['x-restaurant-id'] || req.query.restaurantId;
    if (headerTenant) {
      req.restaurantId = headerTenant;
      return next();
    }
  }

  return res.status(400).json({ error: 'Restaurant context (restaurantId) is required' });
}

module.exports = { requireTenant };
