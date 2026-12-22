const QRCode = require('qrcode');

const generateTrackingQR = async (trackingId) => {
  const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';

  const trackingUrl = `${clientUrl}/track/${trackingId}`;

  return await QRCode.toDataURL(trackingUrl);
};

module.exports = generateTrackingQR;