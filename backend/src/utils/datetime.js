const EAT_OFFSET_HOURS = 3;

function toUtcIso(input) {
  const date = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString();
}

function formatEatDisplay(input) {
  const date = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(date.getTime())) return null;
  const shifted = new Date(date.getTime() + EAT_OFFSET_HOURS * 3600 * 1000);
  return `${shifted.toISOString().replace('T', ' ').slice(0, 19)} EAT`;
}

module.exports = {
  EAT_OFFSET_HOURS,
  toUtcIso,
  formatEatDisplay,
};