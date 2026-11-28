const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { User } = require('../models');

async function authenticateStaff(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
    if (!token) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const payload = jwt.verify(token, env.jwtSecret);
    if (payload.type === 'customer') {
      return res.status(403).json({ error: 'Staff credentials required' });
    }

    const user = await User.findById(payload.userId).lean();
    if (!user || !user.isActive) {
      return res.status(401).json({ error: 'Account not found or inactive' });
    }

    req.user = {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: payload.impersonatedRole || user.role,
      actualRole: user.role,
      station: user.station || 'all',
      restaurantId: payload.restaurantId || (user.restaurantId ? user.restaurantId.toString() : null),
      impersonatedBy: payload.impersonatedBy || null,
    };

    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

function requireRoles(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    if (req.user.role === 'superadmin' || roles.includes(req.user.role)) {
      return next();
    }
    return res.status(403).json({ error: 'Insufficient permissions for this action' });
  };
}

function authenticateCustomer(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
    const token = bearer || req.headers['x-table-session'];

    if (!token) {
      return res.status(401).json({ error: 'Table session token required. Please scan the table QR code.' });
    }

    const payload = jwt.verify(token, env.jwtSecret);
    if (payload.type !== 'customer' || !payload.restaurantId || !payload.tableId) {
      return res.status(401).json({ error: 'Invalid table session' });
    }

    req.customer = {
      restaurantId: payload.restaurantId,
      tableId: payload.tableId,
      tableNumber: payload.tableNumber,
      sessionId: payload.sessionId,
    };

    next();
  } catch (err) {
    return res.status(401).json({ error: 'Table session expired. Please re-scan the QR code.' });
  }
}

module.exports = {
  authenticateStaff,
  requireRoles,
  authenticateCustomer,
};
