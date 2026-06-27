function notFound(req, res) {
  res.statusCode = 404;
  res.end(JSON.stringify({ error: 'Not found' }));
}

function errorHandler(err, req, res, next) {
  console.error(err);
  res.statusCode = err.status || 500;
  res.end(JSON.stringify({ error: err.message || 'Internal server error' }));
}

module.exports = { notFound, errorHandler };
