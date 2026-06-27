function versionRoutes(req, res, next) {
  const { versionService } = req.app.locals;
  const url = new URL(req.url, `http://${req.headers.host}`);
  const path = url.pathname;
  const method = req.method;

  // GET /api/documents/:id/versions
  const listMatch = path.match(/^\/api\/documents\/([^/]+)\/versions$/);
  if (method === 'GET' && listMatch) {
    const versions = versionService.getByDocument(listMatch[1]);
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify(versions));
    return;
  }

  // POST /api/documents/:id/versions
  if (method === 'POST' && listMatch) {
    const version = versionService.create(listMatch[1], req.body.userId, req.body.description);
    if (!version) { res.statusCode = 404; res.end(JSON.stringify({ error: 'Document not found' })); return; }
    res.statusCode = 201;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify(version));
    return;
  }

  // POST /api/documents/:id/versions/:version/restore
  const restoreMatch = path.match(/^\/api\/documents\/([^/]+)\/versions\/(\d+)\/restore$/);
  if (method === 'POST' && restoreMatch) {
    const doc = versionService.restore(restoreMatch[1], parseInt(restoreMatch[2], 10));
    if (!doc) { res.statusCode = 404; res.end(JSON.stringify({ error: 'Version or document not found' })); return; }
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify(doc));
    return;
  }

  next();
}

module.exports = versionRoutes;
