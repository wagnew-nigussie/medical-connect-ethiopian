function parsePagination(query = {}, defaults = { page: 1, limit: 20, maxLimit: 100 }) {
  const rawPage = parseInt(query.page, 10);
  const rawLimit = parseInt(query.limit, 10);

  const page = Number.isNaN(rawPage) || rawPage < 1 ? defaults.page : rawPage;
  const limit =
    Number.isNaN(rawLimit) || rawLimit < 1
      ? defaults.limit
      : Math.min(rawLimit, defaults.maxLimit);

  const offset = (page - 1) * limit;

  return { page, limit, offset };
}

function buildPaginatedMeta(total, { page, limit }) {
  const safeTotal = Number(total) || 0;
  const totalPages = Math.max(1, Math.ceil(safeTotal / limit));
  return {
    total: safeTotal,
    page,
    limit,
    totalPages,
  };
}

module.exports = {
  parsePagination,
  buildPaginatedMeta,
};