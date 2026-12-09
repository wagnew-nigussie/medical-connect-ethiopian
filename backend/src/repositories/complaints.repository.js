const db = require('../config/db');
async function createComplaint(trx, data) { const [created] = await trx('complaints').insert({ user_id: data.userId, subject: data.subject, body: data.body ?? data.description, status: 'open' }).returning('*'); return created; }
async function findComplaintById(id, trx = db) { return trx('complaints').where('id', id).first(); }
async function listComplaints({ userId, status, limit, offset }) { const query = db('complaints'); if (userId) query.where('user_id', userId); if (status) query.where('status', status); const [{ count }] = await query.clone().count({ count: '*' }); const items = await query.clone().select('*').orderBy('created_at', 'desc').limit(limit).offset(offset); return { items, total: Number(count) || 0 }; }
async function updateComplaintStatus(trx, id, patch) { const [updated] = await trx('complaints').where('id', id).update({ ...patch, updated_at: trx.fn.now() }).returning('*'); return updated; }
module.exports = { createComplaint, findComplaintById, listComplaints, updateComplaintStatus };
