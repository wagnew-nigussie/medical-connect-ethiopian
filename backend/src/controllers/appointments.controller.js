const asyncHandler = require('../utils/asyncHandler');
const appointmentsService = require('../services/appointments.service');

const slots = asyncHandler(async (req, res) => {
  const data = await appointmentsService.getAvailableSlots(req.query);
  res.status(200).json({ success: true, data });
});

const create = asyncHandler(async (req, res) => {
  const data = await appointmentsService.createAppointment(req.user, req.body, req.ip);
  res.status(201).json({ success: true, data });
});

const list = asyncHandler(async (req, res) => {
  const data = await appointmentsService.listAppointments(req.user, req.query);
  res.status(200).json({ success: true, data });
});

const getById = asyncHandler(async (req, res) => {
  const data = await appointmentsService.getAppointmentById(req.user, req.params.id);
  res.status(200).json({ success: true, data });
});

const confirm = asyncHandler(async (req, res) => {
  const data = await appointmentsService.confirmAppointment(req.user, req.params.id, req.ip);
  res.status(200).json({ success: true, data });
});

const reject = asyncHandler(async (req, res) => {
  const data = await appointmentsService.rejectAppointment(
    req.user,
    req.params.id,
    req.body?.reason,
    req.ip
  );
  res.status(200).json({ success: true, data });
});

const cancel = asyncHandler(async (req, res) => {
  const data = await appointmentsService.cancelAppointment(
    req.user,
    req.params.id,
    req.body?.reason,
    req.ip
  );
  res.status(200).json({ success: true, data });
});

const complete = asyncHandler(async (req, res) => {
  const data = await appointmentsService.completeAppointment(req.user, req.params.id, req.ip);
  res.status(200).json({ success: true, data });
});

const noShow = asyncHandler(async (req, res) => {
  const data = await appointmentsService.markNoShow(req.user, req.params.id, req.ip);
  res.status(200).json({ success: true, data });
});

const reschedule = asyncHandler(async (req, res) => {
  const data = await appointmentsService.rescheduleAppointment(
    req.user,
    req.params.id,
    req.body,
    req.ip
  );
  res.status(201).json({ success: true, data });
});

module.exports = {
  slots,
  create,
  list,
  getById,
  confirm,
  reject,
  cancel,
  complete,
  noShow,
  reschedule,
};