function documentRoutes(req, res, next) {
  const { documentService, analyticsService } = req.app.locals;
  const url = new URL(req.url, `http://${req.headers.host}`);
  const path = url.pathname;
  const method = req.method;

  // GET /api/documents
  if (method === 'GET' && path === '/api/documents') {
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify(documentService.getAll()));
    return;
  }

  // POST /api/documents
  if (method === 'POST' && path === '/api/documents') {
    const doc = documentService.create(req.body || {});
    analyticsService.track({ type: 'create', documentId: doc.id, data: { title: doc.title } });
    res.statusCode = 201;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify(doc));
    return;
  }

  // GET /api/documents/:id
  const getMatch = path.match(/^\/api\/documents\/([^/]+)$/);
  if (method === 'GET' && getMatch) {
    const doc = documentService.get(getMatch[1]);
    if (!doc) { res.statusCode = 404; res.end(JSON.stringify({ error: 'Document not found' })); return; }
    analyticsService.track({ type: 'view', documentId: doc.id });
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify(doc));
    return;
  }

  // PUT /api/documents/:id
  if (method === 'PUT' && getMatch) {
    const doc = documentService.update(getMatch[1], req.body);
    if (!doc) { res.statusCode = 404; res.end(JSON.stringify({ error: 'Document not found' })); return; }
    analyticsService.track({ type: 'edit', documentId: doc.id });
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify(doc));
    return;
  }

  // DELETE /api/documents/:id
  if (method === 'DELETE' && getMatch) {
    const deleted = documentService.delete(getMatch[1]);
    if (!deleted) { res.statusCode = 404; res.end(JSON.stringify({ error: 'Document not found' })); return; }
    res.statusCode = 204;
    res.end();
    return;
  }

  next();
}

module.exports = documentRoutes;
