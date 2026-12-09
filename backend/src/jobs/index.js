const env = require('../config/env');
const logger = require('../utils/logger');
const { expirePendingAppointments } = require('./pendingExpiry');
const { sendUpcomingReminders } = require('./reminders');

const timers = [];

function startJobs() {
  if (env.nodeEnv === 'test') return;
  if (timers.length) return;

  timers.push(
    setInterval(() => {
      expirePendingAppointments().catch((err) =>
        logger.error('pendingExpiry job failed', { error: err.message })
      );
    }, 5 * 60 * 1000)
  );

  timers.push(
    setInterval(() => {
      sendUpcomingReminders().catch((err) =>
        logger.error('reminders job failed', { error: err.message })
      );
    }, 15 * 60 * 1000)
  );
}

function stopJobs() {
  while (timers.length) clearInterval(timers.pop());
}

module.exports = {
  startJobs,
  stopJobs,
  expirePendingAppointments,
  sendUpcomingReminders,
};