const asyncHandler = require('../utils/asyncHandler');
const authService = require('../services/auth.service');

const register = asyncHandler(async (req, res) => {
  const data = await authService.registerPatient(req.body, req.ip);
  res.status(201).json({
    success: true,
    data,
  });
});

const login = asyncHandler(async (req, res) => {
  const data = await authService.login(req.body, req.ip);
  res.status(200).json({
    success: true,
    data,
  });
});

const refresh = asyncHandler(async (req, res) => {
  const data = await authService.refreshSession(req.body.refreshToken, req.ip);
  res.status(200).json({
    success: true,
    data,
  });
});

const logout = asyncHandler(async (req, res) => {
  const data = await authService.logout(
    req.body?.refreshToken,
    req.user?.id || null,
    req.ip
  );
  res.status(200).json({
    success: true,
    data,
  });
});

const me = asyncHandler(async (req, res) => {
  const user = await authService.getCurrentUser(req.user.id);
  res.status(200).json({
    success: true,
    data: { user },
  });
});

const profile = asyncHandler(async (req, res) => {
  const data = await authService.getProfile(req.user.id);
  res.status(200).json({ success: true, data });
});

const updateProfile = asyncHandler(async (req, res) => {
  const data = await authService.updateProfile(req.user.id, req.body, req.ip);
  res.status(200).json({ success: true, data });
});

const forgotPassword = asyncHandler(async (req, res) => {
  const data = await authService.forgotPassword(req.body, req.ip);
  res.status(200).json({ success: true, data });
});

const resetPassword = asyncHandler(async (req, res) => {
  const data = await authService.resetPassword(req.body, req.ip);
  res.status(200).json({ success: true, data });
});

const changePassword = asyncHandler(async (req, res) => {
  const data = await authService.changePassword(req.user, req.body, req.ip);
  res.status(200).json({ success: true, data });
});

module.exports = {
  register,
  login,
  refresh,
  logout,
  me,
  profile,
  updateProfile,
  forgotPassword,
  resetPassword,
  changePassword,
};
