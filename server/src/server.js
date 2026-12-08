const dns = require('dns');
dns.setServers(['8.8.8.8', '1.1.1.1']);

require('dotenv').config();
const http = require('http');
const jwt = require('jsonwebtoken');
const { Server } = require('socket.io');
const app = require('./app');
const connectDB = require('./config/db');

const PORT = process.env.PORT || 5000;
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: [
      process.env.CLIENT_URL,
      'http://localhost:3000',
      'https://sahulat-peach.vercel.app',
    ].filter(Boolean),
    credentials: true,
  },
});

io.use((socket, next) => {
  try {
    const token = socket.handshake.auth?.token;
    socket.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch (error) { next(new Error('Unauthorized socket')); }
});

io.on('connection', socket => socket.join(String(socket.user.id)));
app.set('io', io);

connectDB().then(() => {
  server.listen(PORT, () => console.log(`Sahulat server running on port ${PORT}`));
}).catch(error => {
  console.error('Failed to start Sahulat server:', error.message);
  process.exitCode = 1;
});

server.on('error', error => {
  if (error.code === 'EADDRINUSE') {
    console.error(`Port ${PORT} is already in use. Stop the existing Sahulat server, then run npm run dev again.`);
  } else {
    console.error('Sahulat server error:', error.message);
  }
  process.exitCode = 1;
});