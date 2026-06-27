class PulseNodeApp {
  constructor() {
    this.ws = null;
    this.clientId = null;
    this.currentDocId = null;
    this.documents = [];
    this.plugins = [];
    this.collaborators = [];
    this.comments = [];
    this.connected = false;
    this.isLocalEdit = false;

    this.editor = document.getElementById('editor');
    this.docTitle = document.getElementById('docTitle');
    this.docType = document.getElementById('docType');
    this.docList = document.getElementById('docList');
    this.collabList = document.getElementById('collabList');
    this.pluginList = document.getElementById('pluginList');
    this.commentsList = document.getElementById('commentsList');
    this.commentInput = document.getElementById('commentInput');
    this.analyticsContent = document.getElementById('analyticsContent');
    this.versionsList = document.getElementById('versionsList');
    this.connectionStatus = document.getElementById('connectionStatus');
    this.docStats = document.getElementById('docStats');
    this.docVersion = document.getElementById('docVersion');
    this.previewPane = document.getElementById('previewPane');
    this.welcomeScreen = document.getElementById('welcomeScreen');
    this.editorView = document.getElementById('editorView');
    this.commentsPanel = document.getElementById('commentsPanel');
    this.analyticsPanel = document.getElementById('analyticsPanel');
    this.versionsModal = document.getElementById('versionsModal');

    this.bindEvents();
    this.connectWebSocket();
    this.loadDocuments();
    this.loadPlugins();
  }

  bindEvents() {
    document.getElementById('newDocBtn').addEventListener('click', () => this.createDocument());
    document.getElementById('addCommentBtn').addEventListener('click', () => this.addComment());
    document.getElementById('saveVersionBtn').addEventListener('click', () => this.saveVersion());
    document.getElementById('versionsBtn').addEventListener('click', () => this.showVersions());
    document.getElementById('closeVersionsModal').addEventListener('click', () => this.hideVersions());

    this.editor.addEventListener('input', () => {
      if (!this.currentDocId || !this.connected) return;
      this.isLocalEdit = true;
      const content = this.editor.value;
      this.updateStats(content);
      this.send({ type: 'edit', documentId: this.currentDocId, patch: content, version: 0 });
      this.updatePreview(content);
      this.isLocalEdit = false;
    });

    this.docTitle.addEventListener('change', () => this.updateDocMeta());
    this.docType.addEventListener('change', () => this.updateDocMeta());

    this.commentInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); this.addComment(); }
    });
  }

  connectWebSocket() {
    const protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
    this.ws = new WebSocket(`${protocol}//${location.host}`);

    this.ws.onopen = () => {
      this.connected = true;
      this.connectionStatus.textContent = 'Connected';
      this.connectionStatus.className = 'status-badge connected';
    };

    this.ws.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      this.handleWSMessage(msg);
    };

    this.ws.onclose = () => {
      this.connected = false;
      this.connectionStatus.textContent = 'Disconnected';
      this.connectionStatus.className = 'status-badge';
      setTimeout(() => this.connectWebSocket(), 2000);
    };

    this.ws.onerror = () => this.ws.close();
  }

  handleWSMessage(msg) {
    switch (msg.type) {
      case 'connected':
        this.clientId = msg.clientId;
        if (this.currentDocId) this.joinDocument(this.currentDocId);
        break;
      case 'joined':
        this.currentDocId = msg.documentId;
        if (!this.isLocalEdit) {
          this.editor.value = msg.content;
          this.updateStats(msg.content);
          this.updatePreview(msg.content);
        }
        this.docVersion.textContent = `v${msg.version}`;
        this.collaborators = msg.clients || [];
        this.renderCollaborators();
        break;
      case 'user-joined':
        this.collaborators.push({ clientId: msg.clientId, userId: msg.userId });
        this.renderCollaborators();
        break;
      case 'user-left':
        this.collaborators = this.collaborators.filter(c => c.clientId !== msg.clientId);
        this.renderCollaborators();
        break;
      case 'edit':
        if (!this.isLocalEdit) {
          this.editor.value = msg.patch;
          this.updateStats(msg.patch);
          this.updatePreview(msg.patch);
          this.docVersion.textContent = `v${msg.version}`;
        }
        break;
      case 'cursor':
        break;
      case 'version-saved':
        break;
      case 'error':
        console.error('WS Error:', msg.message);
        break;
    }
  }

  send(msg) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(msg));
    }
  }

  async loadDocuments() {
    try {
      const res = await fetch('/api/documents');
      this.documents = await res.json();
      this.renderDocuments();
    } catch (e) {
      console.error('Failed to load documents:', e);
    }
  }

  async loadPlugins() {
    try {
      const res = await fetch('/api/plugins');
      this.plugins = await res.json();
      this.renderPlugins();
    } catch (e) {
      console.error('Failed to load plugins:', e);
    }
  }

  async createDocument() {
    try {
      const res = await fetch('/api/documents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'Untitled Document', content: '', type: 'text' }),
      });
      const doc = await res.json();
      this.documents.push(doc);
      this.renderDocuments();
      this.openDocument(doc.id);
    } catch (e) {
      console.error('Failed to create document:', e);
    }
  }

  async openDocument(id) {
    try {
      const res = await fetch(`/api/documents/${id}`);
      const doc = await res.json();
      this.currentDocId = doc.id;
      this.docTitle.value = doc.title;
      this.docType.value = doc.type;
      this.editor.value = doc.content;
      this.updateStats(doc.content);
      this.updatePreview(doc.content);
      this.docVersion.textContent = `v${doc.version}`;
      this.welcomeScreen.classList.add('hidden');
      this.editorView.classList.remove('hidden');
      this.commentsPanel.classList.remove('hidden');
      this.analyticsPanel.classList.remove('hidden');
      this.renderDocuments();
      this.loadComments(doc.id);
      this.loadAnalytics(doc.id);
      this.joinDocument(doc.id);
    } catch (e) {
      console.error('Failed to open document:', e);
    }
  }

  joinDocument(documentId) {
    this.send({ type: 'join', documentId, userId: 'user-' + Math.random().toString(36).slice(2, 6) });
  }

  async updateDocMeta() {
    if (!this.currentDocId) return;
    try {
      await fetch(`/api/documents/${this.currentDocId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: this.docTitle.value, type: this.docType.value }),
      });
      this.loadDocuments();
    } catch (e) {
      console.error('Failed to update document:', e);
    }
  }

  async loadComments(documentId) {
    try {
      const res = await fetch(`/api/documents/${documentId}/comments`);
      this.comments = await res.json();
      this.renderComments();
    } catch (e) {
      console.error('Failed to load comments:', e);
    }
  }

  async addComment() {
    const text = this.commentInput.value.trim();
    if (!text || !this.currentDocId) return;
    try {
      const res = await fetch(`/api/documents/${this.currentDocId}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, selection: this.getSelection() }),
      });
      const comment = await res.json();
      this.comments.push(comment);
      this.renderComments();
      this.commentInput.value = '';
      this.loadAnalytics(this.currentDocId);
    } catch (e) {
      console.error('Failed to add comment:', e);
    }
  }

  getSelection() {
    const start = this.editor.selectionStart;
    const end = this.editor.selectionEnd;
    if (start === end) return null;
    return { start, end, text: this.editor.value.substring(start, end) };
  }

  async resolveComment(id) {
    try {
      await fetch(`/api/comments/${id}/resolve`, { method: 'POST' });
      this.comments = this.comments.map(c => c.id === id ? { ...c, resolved: true } : c);
      this.renderComments();
    } catch (e) {
      console.error('Failed to resolve comment:', e);
    }
  }

  async loadAnalytics(documentId) {
    try {
      const res = await fetch(`/api/analytics/documents/${documentId}`);
      const stats = await res.json();
      this.renderAnalytics(stats);
    } catch (e) {
      console.error('Failed to load analytics:', e);
    }
  }

  async saveVersion() {
    if (!this.currentDocId) return;
    const description = prompt('Version description (optional):');
    this.send({ type: 'save-version', documentId: this.currentDocId, userId: 'user', description: description || '' });
  }

  async showVersions() {
    if (!this.currentDocId) return;
    try {
      const res = await fetch(`/api/documents/${this.currentDocId}/versions`);
      const versions = await res.json();
      this.versionsList.innerHTML = versions.length === 0
        ? '<p style="color: var(--text-secondary);">No versions saved yet.</p>'
        : versions.slice().reverse().map(v => `
          <div class="version-item">
            <div>
              <strong>v${v.version}</strong>
              <div class="version-info">${v.description || 'No description'} &mdash; ${new Date(v.createdAt).toLocaleString()}</div>
            </div>
            <span class="version-restore" data-version="${v.version}">Restore</span>
          </div>
        `).join('');
      this.versionsModal.classList.remove('hidden');
      this.versionsList.querySelectorAll('.version-restore').forEach(el => {
        el.addEventListener('click', () => this.restoreVersion(parseInt(el.dataset.version, 10)));
      });
    } catch (e) {
      console.error('Failed to load versions:', e);
    }
  }

  hideVersions() {
    this.versionsModal.classList.add('hidden');
  }

  async restoreVersion(version) {
    if (!this.currentDocId) return;
    try {
      const res = await fetch(`/api/documents/${this.currentDocId}/versions/${version}/restore`, { method: 'POST' });
      const doc = await res.json();
      this.editor.value = doc.content;
      this.updateStats(doc.content);
      this.updatePreview(doc.content);
      this.docVersion.textContent = `v${doc.version}`;
      this.hideVersions();
    } catch (e) {
      console.error('Failed to restore version:', e);
    }
  }

  updateStats(content) {
    const words = content.split(/\s+/).filter(Boolean).length;
    const chars = content.length;
    const lines = content.split('\n').length;
    this.docStats.textContent = `Words: ${words} | Chars: ${chars} | Lines: ${lines}`;
  }

  updatePreview(content) {
    const type = this.docType.value;
    if (type === 'markdown') {
      this.previewPane.classList.remove('hidden');
      this.renderMarkdown(content);
    } else if (type === 'json') {
      this.previewPane.classList.remove('hidden');
      this.validateJSON(content);
    } else {
      this.previewPane.classList.add('hidden');
    }
  }

  renderMarkdown(content) {
    let html = content
      .replace(/^### (.+)$/gm, '<h3>$1</h3>')
      .replace(/^## (.+)$/gm, '<h2>$1</h2>')
      .replace(/^# (.+)$/gm, '<h1>$1</h1>')
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.+?)\*/g, '<em>$1</em>')
      .replace(/`(.+?)`/g, '<code>$1</code>')
      .replace(/^- (.+)$/gm, '<li>$1</li>')
      .replace(/\n{2,}/g, '</p><p>')
      .replace(/\n/g, '<br>');
    this.previewPane.innerHTML = `<p>${html}</p>`;
  }

  validateJSON(content) {
    try {
      JSON.parse(content);
      this.previewPane.innerHTML = '<div style="color: var(--success);">Valid JSON</div>';
    } catch (e) {
      this.previewPane.innerHTML = `<div style="color: var(--danger);">Invalid JSON: ${e.message}</div>`;
    }
  }

  renderDocuments() {
    this.docList.innerHTML = this.documents.map(d => `
      <li class="${d.id === this.currentDocId ? 'active' : ''}" data-id="${d.id}">
        <span>${d.title}</span>
        <span class="doc-meta">${d.type}</span>
      </li>
    `).join('');
    this.docList.querySelectorAll('li').forEach(el => {
      el.addEventListener('click', () => this.openDocument(el.dataset.id));
    });
  }

  renderCollaborators() {
    this.collabList.innerHTML = this.collaborators.map(c =>
      `<li>${c.userId}</li>`
    ).join('');
  }

  renderPlugins() {
    this.pluginList.innerHTML = this.plugins.map(p => `
      <li>
        <span>${p.name}</span>
        <button class="plugin-toggle ${p.enabled ? 'active' : ''}" data-name="${p.name}">
          ${p.enabled ? 'ON' : 'OFF'}
        </button>
      </li>
    `).join('');
    this.pluginList.querySelectorAll('.plugin-toggle').forEach(el => {
      el.addEventListener('click', () => this.togglePlugin(el.dataset.name, el));
    });
  }

  async togglePlugin(name, btn) {
    const action = btn.classList.contains('active') ? 'disable' : 'enable';
    try {
      const res = await fetch(`/api/plugins/${name}/${action}`, { method: 'POST' });
      const result = await res.json();
      if (result.enabled) {
        btn.classList.add('active');
        btn.textContent = 'ON';
      } else {
        btn.classList.remove('active');
        btn.textContent = 'OFF';
      }
    } catch (e) {
      console.error('Failed to toggle plugin:', e);
    }
  }

  renderComments() {
    this.commentsList.innerHTML = this.comments.map(c => `
      <div class="comment-item ${c.resolved ? 'resolved' : ''}">
        <div>${c.text}</div>
        <div class="comment-meta">
          <span>${c.userId}</span>
          ${!c.resolved ? `<span class="comment-resolve" data-id="${c.id}">Resolve</span>` : '<span>Resolved</span>'}
        </div>
      </div>
    `).join('');
    this.commentsList.querySelectorAll('.comment-resolve').forEach(el => {
      el.addEventListener('click', () => this.resolveComment(el.dataset.id));
    });
  }

  renderAnalytics(stats) {
    this.analyticsContent.innerHTML = `
      <div class="stat-row"><span class="stat-label">Edits</span><span class="stat-value">${stats.edits}</span></div>
      <div class="stat-row"><span class="stat-label">Views</span><span class="stat-value">${stats.views}</span></div>
      <div class="stat-row"><span class="stat-label">Comments</span><span class="stat-value">${stats.comments}</span></div>
      <div class="stat-row"><span class="stat-label">Unique Users</span><span class="stat-value">${stats.uniqueUsers}</span></div>
      <div class="stat-row"><span class="stat-label">Total Events</span><span class="stat-value">${stats.total}</span></div>
    `;
  }
}

document.addEventListener('DOMContentLoaded', () => {
  window.app = new PulseNodeApp();
});
