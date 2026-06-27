const { Comment } = require('../models');

class CommentService {
  constructor() {
    this.comments = new Map();
  }

  create({ documentId, userId, text, selection, parentId }) {
    const comment = new Comment({ documentId, userId, text, selection, parentId });
    this.comments.set(comment.id, comment);
    return comment;
  }

  getByDocument(documentId) {
    return Array.from(this.comments.values()).filter(c => c.documentId === documentId);
  }

  get(id) {
    return this.comments.get(id) || null;
  }

  update(id, updates) {
    const comment = this.comments.get(id);
    if (!comment) return null;
    if (updates.text !== undefined) comment.text = updates.text;
    if (updates.resolved !== undefined) comment.resolved = updates.resolved;
    return comment;
  }

  delete(id) {
    return this.comments.delete(id);
  }

  resolve(id) {
    const comment = this.comments.get(id);
    if (!comment) return null;
    comment.resolved = true;
    return comment;
  }
}

module.exports = { CommentService };
