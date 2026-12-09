const db = require('../config/db');
const logger = require('../utils/logger');

async function expirePendingAppointments(now = new Date()) {
  return db.transaction(async (trx) => {
    const overdue = await trx('appointments')
      .where('status', 'pending')
      .where('slot_start', '<=', now)
      .select('id', 'patient_id', 'doctor_id', 'facility_id', 'slot_start');

    if (!overdue.length) return { expiredCount: 0 };

    const ids = overdue.map((r) => r.id);
    await trx('appointments')
      .whereIn('id', ids)
      .update({ status: 'expired', updated_at: trx.fn.now() });

    const notifs = overdue.map((appt) => ({
      user_id: appt.patient_id,
      type: 'appointment_expired',
      payload: JSON.stringify({
        appointmentId: appt.id,
        slotStart: appt.slot_start,
        message: 'Pending appointment expired',
      }),
    }));

    await trx('notifications').insert(notifs);
    logger.info('Expired pending appointments', { count: overdue.length });
    return { expiredCount: overdue.length };
  });
}

module.exports = { expirePendingAppointments };