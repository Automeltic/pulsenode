function jsonParser(req, res, next) {
  if (req.method === 'GET' || req.method === 'DELETE') return next();
  let body = '';
  req.on('data', chunk => { body += chunk; });
  req.on('end', () => {
    try {
      req.body = body ? JSON.parse(body) : {};
    } catch {
      req.body = {};
    }
    next();
  });
}

function cors(req, res, next) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }
  next();
}

function logger(req, res, next) {
  const start = Date.now();
  const originalEnd = res.end;
  res.end = function (...args) {
    const duration = Date.now() - start;
    console.log(`${req.method} ${req.url} ${res.statusCode} ${duration}ms`);
    return originalEnd.apply(this, args);
  };
  next();
}

const path = require('path');
const fs = require('fs');

const publicDir = path.join(__dirname, '..', '..', 'public');

const mimeTypes = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'application/javascript',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

function staticFiles(req, res, next) {
  if (req.method !== 'GET') return next();
  let filePath = req.url === '/' ? '/index.html' : req.url;
  const fullPath = path.join(publicDir, filePath);
  if (!fullPath.startsWith(publicDir)) return next();
  fs.readFile(fullPath, (err, data) => {
    if (err) return next();
    const ext = path.extname(fullPath);
    res.setHeader('Content-Type', mimeTypes[ext] || 'application/octet-stream');
    res.statusCode = 200;
    res.end(data);
  });
}

module.exports = { jsonParser, cors, logger, staticFiles };
