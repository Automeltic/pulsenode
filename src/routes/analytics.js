function analyticsRoutes(req, res, next) {
  const { analyticsService } = req.app.locals;
  const url = new URL(req.url, `http://${req.headers.host}`);
  const path = url.pathname;
  const method = req.method;

  // GET /api/analytics/documents/:id
  const docMatch = path.match(/^\/api\/analytics\/documents\/([^/]+)$/);
  if (method === 'GET' && docMatch) {
    const stats = analyticsService.getStats(docMatch[1]);
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify(stats));
    return;
  }

  // GET /api/analytics/events
  if (method === 'GET' && path === '/api/analytics/events') {
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify(analyticsService.getAll()));
    return;
  }

  // POST /api/analytics/track
  if (method === 'POST' && path === '/api/analytics/track') {
    const event = analyticsService.track(req.body);
    res.statusCode = 201;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify(event));
    return;
  }

  next();
}

module.exports = analyticsRoutes;
