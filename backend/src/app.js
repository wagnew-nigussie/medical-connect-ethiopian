const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const swaggerUi = require('swagger-ui-express');
const db = require('./config/db');
const env = require('./config/env');
const swaggerSpec = require('./docs/swagger');
const { apiRateLimiter } = require('./middleware/rateLimit');
const authRoutes = require('./routes/auth.routes');
const directoryRoutes = require('./routes/directory.routes');
const appointmentsRoutes = require('./routes/appointments.routes');
const reviewsRoutes = require('./routes/reviews.routes');
const complaintsRoutes = require('./routes/complaints.routes');
const notificationsRoutes = require('./routes/notifications.routes');
const adminRoutes = require('./routes/admin.routes');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');

const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

if (env.nodeEnv !== 'test') {
  app.use(morgan('dev'));
}

app.use('/api/v1', apiRateLimiter);

app.get('/api/v1/health', async (_req, res, next) => {
  try {
    await db.raw('SELECT 1 AS ok');
    res.status(200).json({
      success: true,
      service: 'medical-connect-ethiopia-api',
      version: '1.0.0',
      env: env.nodeEnv,
      db: 'connected',
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    next(err);
  }
});

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1', directoryRoutes);
app.use('/api/v1/appointments', appointmentsRoutes);
app.use('/api/v1/reviews', reviewsRoutes);
app.use('/api/v1/complaints', complaintsRoutes);
app.use('/api/v1/notifications', notificationsRoutes);
app.use('/api/v1/admin', adminRoutes);
app.use('/api/v1/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

app.use(notFound);
app.use(errorHandler);

module.exports = app;