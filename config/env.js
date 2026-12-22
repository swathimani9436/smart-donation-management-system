const REQUIRED_VARS = ['MONGO_URI', 'JWT_SECRET'];

function validateConfig() {
  const missing = REQUIRED_VARS.filter(
    (key) => !process.env[key] || process.env[key].trim() === ''
  );

  if (missing.length > 0) {
    console.error(
      'FATAL: Missing required environment variables:',
      missing.join(', ')
    );
    console.error('Check your .env file against .env.example');
    process.exit(1);
  }

  if (process.env.JWT_SECRET.length < 20) {
    console.error(
      'FATAL: JWT_SECRET is too short (must be at least 20 characters). Use a long random string.'
    );
    process.exit(1);
  }
}

validateConfig();

module.exports = {
  port: Number(process.env.PORT) || 5000,

  nodeEnv: process.env.NODE_ENV || 'development',

  isProduction: process.env.NODE_ENV === 'production',

  mongoUri: process.env.MONGO_URI,

  jwtSecret: process.env.JWT_SECRET,

  jwtExpire: process.env.JWT_EXPIRE || '7d',

  emailUser: process.env.EMAIL_USER,

  emailPass: process.env.EMAIL_PASS,

  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',

  // ==========================
  // Cloudinary Configuration
  // ==========================
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME,
    apiKey: process.env.CLOUDINARY_API_KEY,
    apiSecret: process.env.CLOUDINARY_API_SECRET,
  },

  rateLimit: {
    windowMs: 15 * 60 * 1000,
    max: Number(process.env.RATE_LIMIT_MAX) || 300,
  },
};