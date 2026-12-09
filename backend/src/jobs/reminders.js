const db = require('../config/db');
const logger = require('../utils/logger');

async function sendUpcomingReminders(now = new Date(), windowHours = 24) {
  const windowEnd = new Date(now.getTime() + windowHours * 3600 * 1000);

  return db.transaction(async (trx) => {
    const upcoming = await trx('appointments')
      .where('status', 'approved')
      .where('slot_start', '>', now)
      .where('slot_start', '<=', windowEnd)
      .select('id', 'patient_id', 'doctor_id', 'facility_id', 'slot_start');

    const notifs = [];
    for (const appt of upcoming) {
      const existing = await trx('notifications')
        .where('user_id', appt.patient_id)
        .where('type', 'appointment_reminder')
        .whereRaw("payload->>'appointmentId' = ?", [String(appt.id)])
        .first();

      if (!existing) {
        notifs.push({
          user_id: appt.patient_id,
          type: 'appointment_reminder',
          payload: JSON.stringify({
            appointmentId: appt.id,
            slotStart: appt.slot_start,
            message: 'Upcoming appointment reminder',
          }),
        });
      }
    }

    if (notifs.length) await trx('notifications').insert(notifs);
    logger.info('Sent appointment reminders', { count: notifs.length });
    return { remindedCount: notifs.length };
  });
}

module.exports = { sendUpcomingReminders };