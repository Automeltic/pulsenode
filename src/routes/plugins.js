function pluginRoutes(req, res, next) {
  const { pluginManager } = req.app.locals;
  const url = new URL(req.url, `http://${req.headers.host}`);
  const path = url.pathname;
  const method = req.method;

  // GET /api/plugins
  if (method === 'GET' && path === '/api/plugins') {
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify(pluginManager.list()));
    return;
  }

  // POST /api/plugins/:name/enable
  const enableMatch = path.match(/^\/api\/plugins\/([^/]+)\/enable$/);
  if (method === 'POST' && enableMatch) {
    const result = pluginManager.enable(enableMatch[1]);
    if (!result) { res.statusCode = 404; res.end(JSON.stringify({ error: 'Plugin not found' })); return; }
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify(result));
    return;
  }

  // POST /api/plugins/:name/disable
  const disableMatch = path.match(/^\/api\/plugins\/([^/]+)\/disable$/);
  if (method === 'POST' && disableMatch) {
    const result = pluginManager.disable(disableMatch[1]);
    if (!result) { res.statusCode = 404; res.end(JSON.stringify({ error: 'Plugin not found' })); return; }
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify(result));
    return;
  }

  next();
}

module.exports = pluginRoutes;
