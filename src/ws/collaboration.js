const { v4: uuidv4 } = require('uuid');

class CollaborationServer {
  constructor(wss, documentService, versionService, analyticsService) {
    this.wss = wss;
    this.documentService = documentService;
    this.versionService = versionService;
    this.analyticsService = analyticsService;
    this.sessions = new Map();
    this.clientSessions = new Map();

    wss.on('connection', (ws, req) => {
      const clientId = uuidv4();
      ws.clientId = clientId;
      ws.send(JSON.stringify({ type: 'connected', clientId }));

      ws.on('message', (data) => {
        try {
          const msg = JSON.parse(data.toString());
          this.handleMessage(ws, msg);
        } catch (e) {
          ws.send(JSON.stringify({ type: 'error', message: 'Invalid message' }));
        }
      });

      ws.on('close', () => {
        this.handleDisconnect(ws);
      });
    });
  }

  handleMessage(ws, msg) {
    switch (msg.type) {
      case 'join':
        this.handleJoin(ws, msg);
        break;
      case 'leave':
        this.handleLeave(ws, msg);
        break;
      case 'edit':
        this.handleEdit(ws, msg);
        break;
      case 'cursor':
        this.handleCursor(ws, msg);
        break;
      case 'save-version':
        this.handleSaveVersion(ws, msg);
        break;
      default:
        ws.send(JSON.stringify({ type: 'error', message: `Unknown message type: ${msg.type}` }));
    }
  }

  handleJoin(ws, { documentId, userId }) {
    const doc = this.documentService.get(documentId);
    if (!doc) {
      ws.send(JSON.stringify({ type: 'error', message: 'Document not found' }));
      return;
    }

    if (!this.sessions.has(documentId)) {
      this.sessions.set(documentId, new Map());
    }
    const session = this.sessions.get(documentId);
    session.set(ws.clientId, { ws, userId: userId || 'anonymous', cursor: null });

    this.clientSessions.set(ws.clientId, documentId);

    ws.send(JSON.stringify({
      type: 'joined',
      documentId,
      content: doc.content,
      version: doc.version,
      clients: Array.from(session.values()).map(c => ({ clientId: c.ws.clientId, userId: c.userId })),
    }));

    this.broadcast(documentId, ws.clientId, {
      type: 'user-joined',
      clientId: ws.clientId,
      userId: userId || 'anonymous',
    });

    this.analyticsService.track({ type: 'view', documentId, userId: userId || 'anonymous' });
  }

  handleLeave(ws, msg) {
    const documentId = this.clientSessions.get(ws.clientId);
    if (documentId) this.removeFromSession(documentId, ws);
  }

  handleDisconnect(ws) {
    const documentId = this.clientSessions.get(ws.clientId);
    if (documentId) this.removeFromSession(documentId, ws);
  }

  removeFromSession(documentId, ws) {
    const session = this.sessions.get(documentId);
    if (!session) return;
    session.delete(ws.clientId);
    this.clientSessions.delete(ws.clientId);
    this.broadcast(documentId, null, {
      type: 'user-left',
      clientId: ws.clientId,
    });
    if (session.size === 0) this.sessions.delete(documentId);
  }

  handleEdit(ws, { documentId, patch, version }) {
    const doc = this.documentService.applyPatch(documentId, patch);
    if (!doc) {
      ws.send(JSON.stringify({ type: 'error', message: 'Document not found' }));
      return;
    }
    this.analyticsService.track({ type: 'edit', documentId, userId: ws.userId });
    this.broadcast(documentId, ws.clientId, {
      type: 'edit',
      patch,
      version: doc.version,
      clientId: ws.clientId,
    });
  }

  handleCursor(ws, { documentId, position }) {
    const session = this.sessions.get(documentId);
    if (!session) return;
    const client = session.get(ws.clientId);
    if (client) client.cursor = position;
    this.broadcast(documentId, ws.clientId, {
      type: 'cursor',
      clientId: ws.clientId,
      position,
    });
  }

  handleSaveVersion(ws, { documentId, userId, description }) {
    const version = this.versionService.create(documentId, userId, description);
    if (!version) {
      ws.send(JSON.stringify({ type: 'error', message: 'Document not found' }));
      return;
    }
    this.broadcast(documentId, null, {
      type: 'version-saved',
      version: version.toJSON(),
    });
  }

  broadcast(documentId, excludeClientId, message) {
    const session = this.sessions.get(documentId);
    if (!session) return;
    const data = JSON.stringify(message);
    for (const [clientId, client] of session) {
      if (clientId !== excludeClientId && client.ws.readyState === 1) {
        client.ws.send(data);
      }
    }
  }
}

module.exports = { CollaborationServer };
