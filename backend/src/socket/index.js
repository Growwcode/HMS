const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const env = require('../config/env');

let io = null;

function initSocket(httpServer) {
  io = new Server(httpServer, {
    cors: {
      origin: env.clientOrigins,
      credentials: true,
    },
  });

  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth?.token || socket.handshake.query?.token;
      if (!token) {
        return next(new Error('Socket authentication required'));
      }
      const payload = jwt.verify(token, env.jwtSecret);
      socket.data.auth = payload;
      next();
    } catch (_err) {
      next(new Error('Invalid socket token'));
    }
  });

  io.on('connection', (socket) => {
    const auth = socket.data.auth || {};
    if (auth.restaurantId) {
      socket.join(`restaurant:${auth.restaurantId}`);
    }
    if (auth.type === 'customer' && auth.tableId) {
      socket.join(`table:${auth.tableId}`);
    }
    if (auth.role) {
      socket.join(`restaurant:${auth.restaurantId}:${auth.role}`);
    }

    socket.on('join:restaurant', (restaurantId) => {
      if (auth.role === 'superadmin' && restaurantId) {
        socket.join(`restaurant:${restaurantId}`);
      }
    });

    socket.on('disconnect', () => {});
  });

  return io;
}

function getIO() {
  return io;
}

function emitToRestaurant(restaurantId, event, payload) {
  if (!io || !restaurantId) return;
  io.to(`restaurant:${restaurantId.toString()}`).emit(event, payload);
}

function emitToTable(tableId, event, payload) {
  if (!io || !tableId) return;
  io.to(`table:${tableId.toString()}`).emit(event, payload);
}

module.exports = {
  initSocket,
  getIO,
  emitToRestaurant,
  emitToTable,
};
