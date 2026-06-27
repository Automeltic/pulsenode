const config = {
  port: parseInt(process.env.PORT, 10) || 3000,
  env: process.env.NODE_ENV || 'development',
  maxDocumentSize: 10 * 1024 * 1024,
  maxCommentLength: 10000,
  versionLimit: 100,
  rateLimitWindow: 60000,
  rateLimitMax: 100,
};

module.exports = config;
