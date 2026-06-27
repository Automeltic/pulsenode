function commentRoutes(req, res, next) {
  const { commentService, analyticsService } = req.app.locals;
  const url = new URL(req.url, `http://${req.headers.host}`);
  const path = url.pathname;
  const method = req.method;

  // GET /api/documents/:id/comments
  const listMatch = path.match(/^\/api\/documents\/([^/]+)\/comments$/);
  if (method === 'GET' && listMatch) {
    const comments = commentService.getByDocument(listMatch[1]);
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify(comments));
    return;
  }

  // POST /api/documents/:id/comments
  if (method === 'POST' && listMatch) {
    const comment = commentService.create({ documentId: listMatch[1], ...req.body });
    analyticsService.track({ type: 'comment', documentId: listMatch[1] });
    res.statusCode = 201;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify(comment));
    return;
  }

  // PATCH /api/comments/:id
  const patchMatch = path.match(/^\/api\/comments\/([^/]+)$/);
  if (method === 'PATCH' && patchMatch) {
    const comment = commentService.update(patchMatch[1], req.body);
    if (!comment) { res.statusCode = 404; res.end(JSON.stringify({ error: 'Comment not found' })); return; }
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify(comment));
    return;
  }

  // DELETE /api/comments/:id
  if (method === 'DELETE' && patchMatch) {
    const deleted = commentService.delete(patchMatch[1]);
    if (!deleted) { res.statusCode = 404; res.end(JSON.stringify({ error: 'Comment not found' })); return; }
    res.statusCode = 204;
    res.end();
    return;
  }

  // POST /api/comments/:id/resolve
  const resolveMatch = path.match(/^\/api\/comments\/([^/]+)\/resolve$/);
  if (method === 'POST' && resolveMatch) {
    const comment = commentService.resolve(resolveMatch[1]);
    if (!comment) { res.statusCode = 404; res.end(JSON.stringify({ error: 'Comment not found' })); return; }
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify(comment));
    return;
  }

  next();
}

module.exports = commentRoutes;
