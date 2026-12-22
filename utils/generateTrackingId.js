// Generates a human-readable unique tracking ID
// Format: SDMS-YYYYMMDD-XXXXXX  e.g. SDMS-20260617-A1B2C3
const generateTrackingId = () => {
  const date = new Date();
  const dateStr = date.toISOString().slice(0, 10).replace(/-/g, '');
  const randomStr = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `SDMS-${dateStr}-${randomStr}`;
};

module.exports = generateTrackingId;
