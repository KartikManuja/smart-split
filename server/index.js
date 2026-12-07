const express = require('express');
const mongoose = require('mongoose');
require('dotenv').config();
const cors = require('cors');
const expenseRoutes = require('./routes/expenses');
const authRoutes = require('./routes/auth');
const groupRoutes = require('./routes/groups');

const app = express();

let connectPromise = null;
async function connectDB() {
  if (mongoose.connection.readyState === 1) return;
  if (!connectPromise) {
    connectPromise = mongoose.connect(process.env.MONGO_URI).catch((err) => {
      connectPromise = null;
      throw err;
    });
  }
  await connectPromise;
}

if (!process.env.VERCEL) {
  require('./utils/cronJobs');
  connectDB()
    .then(() => console.log('MongoDB connected'))
    .catch((err) => console.error('MongoDB connection error:', err));
}

app.use(cors());
app.use(express.json());

// Ensure MongoDB is connected before any API route runs (prevents serverless buffering timeouts)
app.use('/api', async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (err) {
    console.error('MongoDB connection error:', err.message);
    res.status(500).json({ error: 'Database connection failed' });
  }
});

app.use('/api/expenses', expenseRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/groups', groupRoutes);

app.get('/', (req, res) => {
  res.send('Smart Split API is Working');
});

app.get('/api/test', (req, res) => {
  res.json({ message: 'Server is working!' });
});

if (!process.env.VERCEL) {
  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
}

module.exports = app;