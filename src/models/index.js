const { v4: uuidv4 } = require('uuid');

class Document {
  constructor({ id, title, content, type, meta }) {
    this.id = id || uuidv4();
    this.title = title || 'Untitled';
    this.content = content || '';
    this.type = type || 'text';
    this.meta = meta || {};
    this.createdAt = Date.now();
    this.updatedAt = Date.now();
    this.version = 1;
  }

  toJSON() {
    return {
      id: this.id,
      title: this.title,
      content: this.content,
      type: this.type,
      meta: this.meta,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
      version: this.version,
    };
  }
}

class Comment {
  constructor({ id, documentId, userId, text, selection, parentId }) {
    this.id = id || uuidv4();
    this.documentId = documentId;
    this.userId = userId || 'anonymous';
    this.text = text;
    this.selection = selection || null;
    this.parentId = parentId || null;
    this.createdAt = Date.now();
    this.resolved = false;
  }

  toJSON() {
    return {
      id: this.id,
      documentId: this.documentId,
      userId: this.userId,
      text: this.text,
      selection: this.selection,
      parentId: this.parentId,
      createdAt: this.createdAt,
      resolved: this.resolved,
    };
  }
}

class Version {
  constructor({ id, documentId, content, version, userId, description }) {
    this.id = id || uuidv4();
    this.documentId = documentId;
    this.content = content;
    this.version = version;
    this.userId = userId || 'anonymous';
    this.description = description || '';
    this.createdAt = Date.now();
  }

  toJSON() {
    return {
      id: this.id,
      documentId: this.documentId,
      content: this.content,
      version: this.version,
      userId: this.userId,
      description: this.description,
      createdAt: this.createdAt,
    };
  }
}

class AnalyticsEvent {
  constructor({ type, documentId, userId, data }) {
    this.id = uuidv4();
    this.type = type;
    this.documentId = documentId;
    this.userId = userId || 'anonymous';
    this.data = data || {};
    this.timestamp = Date.now();
  }

  toJSON() {
    return {
      id: this.id,
      type: this.type,
      documentId: this.documentId,
      userId: this.userId,
      data: this.data,
      timestamp: this.timestamp,
    };
  }
}

module.exports = { Document, Comment, Version, AnalyticsEvent };
