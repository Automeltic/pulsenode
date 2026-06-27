const http = require('http');
const { WebSocketServer } = require('ws');
const { v4: uuidv4 } = require('uuid');
const app = require('./app');
const { CollaborationServer } = require('../ws/collaboration');
const { PluginManager } = require('../plugins/manager');
const { DocumentService } = require('../services/document');
const { AnalyticsService } = require('../services/analytics');
const { CommentService } = require('../services/comment');
const { VersionService } = require('../services/version');
const config = require('./config');

const server = http.createServer(app);

const documentService = new DocumentService();
const analyticsService = new AnalyticsService();
const commentService = new CommentService();
const versionService = new VersionService(documentService);

const pluginManager = new PluginManager();
pluginManager.loadBuiltins();

const wss = new WebSocketServer({ server });
const collabServer = new CollaborationServer(wss, documentService, versionService, analyticsService);

app.locals = {
  documentService,
  analyticsService,
  commentService,
  versionService,
  pluginManager,
  collabServer,
  config,
};

server.listen(config.port, () => {
  console.log(`PulseNode running on port ${config.port}`);
  console.log(`Environment: ${config.env}`);
});

process.on('SIGTERM', () => {
  wss.close();
  server.close(() => process.exit(0));
});
