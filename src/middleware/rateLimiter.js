function rateLimiter(req, res, next) {
  const config = req.app.locals.config;
  const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
  if (!req.app.locals.rateMap) req.app.locals.rateMap = new Map();
  const now = Date.now();
  const entry = req.app.locals.rateMap.get(ip) || { count: 0, windowStart: now };
  if (now - entry.windowStart > config.rateLimitWindow) {
    entry.count = 0;
    entry.windowStart = now;
  }
  entry.count++;
  req.app.locals.rateMap.set(ip, entry);
  if (entry.count > config.rateLimitMax) {
    res.statusCode = 429;
    res.end(JSON.stringify({ error: 'Too many requests' }));
    return;
  }
  next();
}

module.exports = { rateLimiter };
