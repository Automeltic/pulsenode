const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('http');
const { WebSocketServer } = require('ws');
const { WebSocket } = require('ws');
const app = require('../src/server/app');
const { DocumentService } = require('../src/services/document');
const { CommentService } = require('../src/services/comment');
const { VersionService } = require('../src/services/version');
const { AnalyticsService } = require('../src/services/analytics');
const { PluginManager, Plugin } = require('../src/plugins/manager');
const { CollaborationServer } = require('../src/ws/collaboration');

let server;
let wss;
let baseUrl;
let wsUrl;

function makeRequest(method, path, body) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: '127.0.0.1',
      port: server.address().port,
      path,
      method,
      headers: { 'Content-Type': 'application/json' },
    };
    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, body: data ? JSON.parse(data) : null });
        } catch {
          resolve({ status: res.statusCode, body: data });
        }
      });
    });
    req.on('error', reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

describe('PulseNode', () => {
  before(() => {
    return new Promise((resolve) => {
      const documentService = new DocumentService();
      const analyticsService = new AnalyticsService();
      const commentService = new CommentService();
      const versionService = new VersionService(documentService);
      const pluginManager = new PluginManager();
      pluginManager.loadBuiltins();

      app.locals = {
        documentService,
        analyticsService,
        commentService,
        versionService,
        pluginManager,
        config: { rateLimitWindow: 60000, rateLimitMax: 100 },
      };

      server = http.createServer(app);
      wss = new WebSocketServer({ server });
      new CollaborationServer(wss, documentService, versionService, analyticsService);
      server.listen(0, '127.0.0.1', () => {
        const port = server.address().port;
        baseUrl = `http://127.0.0.1:${port}`;
        wsUrl = `ws://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  after(() => {
    wss.close();
    server.close();
  });

  describe('Document API', () => {
    it('should create a document', async () => {
      const res = await makeRequest('POST', '/api/documents', { title: 'Test Doc', type: 'text' });
      assert.equal(res.status, 201);
      assert.equal(res.body.title, 'Test Doc');
      assert.equal(res.body.type, 'text');
      assert.ok(res.body.id);
    });

    it('should list documents', async () => {
      const res = await makeRequest('GET', '/api/documents');
      assert.equal(res.status, 200);
      assert.ok(Array.isArray(res.body));
      assert.ok(res.body.length > 0);
    });

    it('should get a document by id', async () => {
      const create = await makeRequest('POST', '/api/documents', { title: 'Get Test' });
      const res = await makeRequest('GET', `/api/documents/${create.body.id}`);
      assert.equal(res.status, 200);
      assert.equal(res.body.title, 'Get Test');
    });

    it('should return 404 for missing document', async () => {
      const res = await makeRequest('GET', '/api/documents/nonexistent');
      assert.equal(res.status, 404);
    });

    it('should update a document', async () => {
      const create = await makeRequest('POST', '/api/documents', { title: 'Update Test' });
      const res = await makeRequest('PUT', `/api/documents/${create.body.id}`, { title: 'Updated', content: 'hello' });
      assert.equal(res.status, 200);
      assert.equal(res.body.title, 'Updated');
      assert.equal(res.body.content, 'hello');
    });

    it('should delete a document', async () => {
      const create = await makeRequest('POST', '/api/documents', { title: 'Delete Test' });
      const res = await makeRequest('DELETE', `/api/documents/${create.body.id}`);
      assert.equal(res.status, 204);
      const get = await makeRequest('GET', `/api/documents/${create.body.id}`);
      assert.equal(get.status, 404);
    });
  });

  describe('Comment API', () => {
    it('should create and list comments', async () => {
      const doc = await makeRequest('POST', '/api/documents', { title: 'Comment Test' });
      const res = await makeRequest('POST', `/api/documents/${doc.body.id}/comments`, { text: 'Nice work!' });
      assert.equal(res.status, 201);
      assert.equal(res.body.text, 'Nice work!');

      const list = await makeRequest('GET', `/api/documents/${doc.body.id}/comments`);
      assert.equal(list.status, 200);
      assert.equal(list.body.length, 1);
    });

    it('should resolve a comment', async () => {
      const doc = await makeRequest('POST', '/api/documents', { title: 'Resolve Test' });
      const comment = await makeRequest('POST', `/api/documents/${doc.body.id}/comments`, { text: 'Fix this' });
      const res = await makeRequest('POST', `/api/comments/${comment.body.id}/resolve`);
      assert.equal(res.status, 200);
      assert.equal(res.body.resolved, true);
    });
  });

  describe('Version API', () => {
    it('should create and list versions', async () => {
      const doc = await makeRequest('POST', '/api/documents', { title: 'Version Test', content: 'v1 content' });
      const v1 = await makeRequest('POST', `/api/documents/${doc.body.id}/versions`, { description: 'First save' });
      assert.equal(v1.status, 201);

      await makeRequest('PUT', `/api/documents/${doc.body.id}`, { content: 'v2 content' });
      const v2 = await makeRequest('POST', `/api/documents/${doc.body.id}/versions`, { description: 'Second save' });
      assert.equal(v2.status, 201);

      const list = await makeRequest('GET', `/api/documents/${doc.body.id}/versions`);
      assert.equal(list.status, 200);
      assert.equal(list.body.length, 2);
    });

    it('should restore a version', async () => {
      const doc = await makeRequest('POST', '/api/documents', { title: 'Restore Test', content: 'original' });
      await makeRequest('POST', `/api/documents/${doc.body.id}/versions`, { description: 'Original' });
      await makeRequest('PUT', `/api/documents/${doc.body.id}`, { content: 'modified' });
      const res = await makeRequest('POST', `/api/documents/${doc.body.id}/versions/1/restore`);
      assert.equal(res.status, 200);
      assert.equal(res.body.content, 'original');
    });
  });

  describe('Analytics API', () => {
    it('should track events and return stats', async () => {
      const doc = await makeRequest('POST', '/api/documents', { title: 'Analytics Test' });
      await makeRequest('POST', '/api/analytics/track', { type: 'edit', documentId: doc.body.id });
      await makeRequest('POST', '/api/analytics/track', { type: 'view', documentId: doc.body.id });
      const stats = await makeRequest('GET', `/api/analytics/documents/${doc.body.id}`);
      assert.equal(stats.status, 200);
      assert.equal(stats.body.edits, 1);
      assert.equal(stats.body.views, 1);
    });
  });

  describe('Plugin API', () => {
    it('should list plugins', async () => {
      const res = await makeRequest('GET', '/api/plugins');
      assert.equal(res.status, 200);
      assert.ok(res.body.length >= 4);
    });

    it('should enable/disable plugins', async () => {
      const res = await makeRequest('POST', '/api/plugins/word-count/disable');
      assert.equal(res.status, 200);
      assert.equal(res.body.enabled, false);

      const res2 = await makeRequest('POST', '/api/plugins/word-count/enable');
      assert.equal(res2.status, 200);
      assert.equal(res2.body.enabled, true);
    });
  });

  describe('Plugin System', () => {
    it('should execute hooks', () => {
      const pm = new PluginManager();
      pm.register(new Plugin({
        name: 'test-plugin',
        hooks: {
          'test:hook': (ctx) => ({ value: ctx.input * 2 }),
        },
      }));
      const results = pm.executeHook('test:hook', { input: 5 });
      assert.equal(results.length, 1);
      assert.equal(results[0].result.value, 10);
    });

    it('should return word count stats', () => {
      const pm = new PluginManager();
      pm.loadBuiltins();
      const results = pm.executeHook('document:stats', { content: 'hello world foo' });
      const wordCount = results.find(r => r.plugin === 'word-count');
      assert.ok(wordCount);
      assert.equal(wordCount.result.words, 3);
      assert.equal(wordCount.result.chars, 15);
    });
  });

  describe('Collaboration Server', () => {
    it('should connect and exchange messages', async () => {
      const doc = await makeRequest('POST', '/api/documents', { title: 'Collab Test' });
      const ws1 = new WebSocket(wsUrl);
      const ws2 = new WebSocket(wsUrl);

      const p1 = new Promise((resolve) => {
        ws1.on('message', (data) => {
          const msg = JSON.parse(data.toString());
          if (msg.type === 'connected') {
            ws1.send(JSON.stringify({ type: 'join', documentId: doc.body.id, userId: 'alice' }));
          }
          if (msg.type === 'user-joined') resolve(msg);
        });
      });

      const p2 = new Promise((resolve) => {
        ws2.on('message', (data) => {
          const msg = JSON.parse(data.toString());
          if (msg.type === 'connected') {
            ws2.send(JSON.stringify({ type: 'join', documentId: doc.body.id, userId: 'bob' }));
          }
          if (msg.type === 'joined') resolve(msg);
        });
      });

      const [userJoined, joined] = await Promise.all([p1, p2]);
      assert.equal(joined.documentId, doc.body.id);
      assert.equal(userJoined.userId, 'bob');

      ws1.close();
      ws2.close();
    });
  });

  describe('Static Files', () => {
    it('should serve index.html', async () => {
      const res = await makeRequest('GET', '/');
      assert.equal(res.status, 200);
      assert.ok(res.body.includes('PulseNode'));
    });
  });
});
