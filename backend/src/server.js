const http = require('http');
const env = require('./config/env');
const connectDB = require('./config/db');
const app = require('./app');
const { initSocket } = require('./socket');

async function start() {
  try {
    await connectDB();
    const server = http.createServer(app);
    initSocket(server);
    server.listen(env.port, () => {
      console.log(`HMS API & Socket.io running on http://localhost:${env.port}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

start();
