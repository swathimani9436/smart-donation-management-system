
require('dotenv').config();

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const mongoSanitize = require('express-mongo-sanitize');

const config = require('./config/env');
const connectDB = require('./config/db');
const logger = require('./utils/logger');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');

const authRoutes = require('./routes/authRoutes');
const donationRoutes = require('./routes/donationRoutes');
const needRoutes = require('./routes/needRoutes');
const matchRoutes = require('./routes/matchRoutes');
const adminRoutes = require('./routes/adminRoutes');
const beneficiaryRoutes = require('./routes/beneficiaryRoutes');
const allocationRoutes = require('./routes/allocationRoutes');
const uploadRoutes = require('./routes/uploadRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const fraudRoutes = require('./routes/fraudRoutes');

const app = express();
app.set('trust proxy', 1);
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: config.clientUrl,
    methods: ['GET', 'POST'],
  },
});

app.set('io', io);

connectDB();

// ---------------- Socket.IO ----------------

io.on('connection', (socket) => {
  logger.info(`Socket Connected : ${socket.id}`);

  socket.on('join', (userId) => {
    socket.join(userId);
    logger.info(`User ${userId} joined notification room`);
  });

  socket.on('disconnect', () => {
    logger.info(`Socket Disconnected : ${socket.id}`);
  });
});

// ---------------- Middleware ----------------

app.use(helmet());

app.use(
  cors({
    origin: config.clientUrl,
  })
);

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

app.use(compression());
app.use(mongoSanitize());

if (!config.isProduction) {
  app.use(morgan('dev'));
}

app.use('/api/fraud', fraudRoutes);

// ---------------- Rate Limiting ----------------

const apiLimiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.max,
  message: {
    success: false,
    message: 'Too many requests, please try again later',
  },
});

app.use('/api', apiLimiter);

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: {
    success: false,
    message: 'Too many auth attempts, please try again later',
  },
});

app.use('/api/auth', authLimiter);

// ---------------- Health ----------------

// Root route
app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Welcome to Smart Donation Management System API',
    status: 'Server is running',
  });
});

// API health check
app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'SDMS API is running',
    timestamp: new Date(),
  });
});

// ---------------- Routes ----------------

app.use('/api/auth', authRoutes);
app.use('/api/donations', donationRoutes);
app.use('/api/needs', needRoutes);
app.use('/api/matches', matchRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/beneficiaries', beneficiaryRoutes);
app.use('/api/allocations', allocationRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/notifications', notificationRoutes);

// ---------------- Errors ----------------

app.use(notFound);
app.use(errorHandler);

// ---------------- Server ----------------

server.listen(config.port, () => {
  logger.info(
    `SDMS server running in ${config.nodeEnv} mode on port ${config.port}`
  );
});

module.exports = { app, io };
