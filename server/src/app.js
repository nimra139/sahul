const express = require('express');
const cors = require('cors');
const apiRoutes = require('./routes/api');

const app = express();

const allowedOrigins = [
  process.env.CLIENT_URL,
  'http://localhost:3000',
  'https://sahulat-peach.vercel.app',
].filter(Boolean);

app.use(cors({ origin: allowedOrigins, credentials: true }));
app.use(express.json({ limit: '2mb' }));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'Sahulat API' });
});

app.use('/api', apiRoutes);

module.exports = app;