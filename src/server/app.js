const { rateLimiter } = require('../middleware/rateLimiter');
const { jsonParser, cors, logger, staticFiles } = require('../middleware/common');
const documentRoutes = require('../routes/documents');
const commentRoutes = require('../routes/comments');
const analyticsRoutes = require('../routes/analytics');
const pluginRoutes = require('../routes/plugins');
const versionRoutes = require('../routes/versions');
const { notFound, errorHandler } = require('../middleware/errorHandler');

function createApp() {
  const middleware = [];

  function use(fn) {
    middleware.push(fn);
  }

  use(logger);
  use(cors);
  use(staticFiles);
  use(jsonParser);
  use(rateLimiter);
  use(documentRoutes);
  use(commentRoutes);
  use(analyticsRoutes);
  use(pluginRoutes);
  use(versionRoutes);
  use(notFound);
  use(errorHandler);

  const app = function (req, res) {
    req.app = app;
    let idx = 0;
    function next(err) {
      if (err) {
        errorHandler(err, req, res, next);
        return;
      }
      const fn = middleware[idx++];
      if (!fn) return;
      try {
        fn(req, res, next);
      } catch (e) {
        errorHandler(e, req, res, next);
      }
    }
    next();
  };

  app.locals = {};
  app.use = use;

  return app;
}

const app = createApp();

module.exports = app;
