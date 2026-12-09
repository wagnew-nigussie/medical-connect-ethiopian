const asyncHandler = require('../utils/asyncHandler');
const reviewsService = require('../services/reviews.service');

const create = asyncHandler(async (req, res) => {
  const data = await reviewsService.createReview(req.user, req.body, req.ip);
  res.status(201).json({ success: true, data });
});

const list = asyncHandler(async (req, res) => {
  const data = await reviewsService.listReviews(req.query);
  res.status(200).json({ success: true, data });
});

const getById = asyncHandler(async (req, res) => {
  const data = await reviewsService.getReviewById(req.params.id);
  res.status(200).json({ success: true, data });
});

const update = asyncHandler(async (req, res) => {
  const data = await reviewsService.updateReview(req.user, req.params.id, req.body, req.ip);
  res.status(200).json({ success: true, data });
});

module.exports = {
  create,
  list,
  getById,
  update,
};