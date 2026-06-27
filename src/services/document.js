const { Document } = require('../models');

class DocumentService {
  constructor() {
    this.documents = new Map();
  }

  create({ title, content, type, meta }) {
    const doc = new Document({ title, content, type, meta });
    this.documents.set(doc.id, doc);
    return doc;
  }

  get(id) {
    return this.documents.get(id) || null;
  }

  getAll() {
    return Array.from(this.documents.values());
  }

  update(id, updates) {
    const doc = this.documents.get(id);
    if (!doc) return null;
    if (updates.title !== undefined) doc.title = updates.title;
    if (updates.content !== undefined) doc.content = updates.content;
    if (updates.type !== undefined) doc.type = updates.type;
    if (updates.meta !== undefined) doc.meta = { ...doc.meta, ...updates.meta };
    doc.updatedAt = Date.now();
    doc.version++;
    return doc;
  }

  delete(id) {
    return this.documents.delete(id);
  }

  applyPatch(id, patch) {
    const doc = this.documents.get(id);
    if (!doc) return null;
    doc.content = patch;
    doc.updatedAt = Date.now();
    doc.version++;
    return doc;
  }
}

module.exports = { DocumentService };
