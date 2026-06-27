const { AnalyticsEvent } = require('../models');

class AnalyticsService {
  constructor() {
    this.events = [];
  }

  track({ type, documentId, userId, data }) {
    const event = new AnalyticsEvent({ type, documentId, userId, data });
    this.events.push(event);
    return event;
  }

  getByDocument(documentId) {
    return this.events.filter(e => e.documentId === documentId);
  }

  getByType(type) {
    return this.events.filter(e => e.type === type);
  }

  getAll() {
    return this.events;
  }

  getStats(documentId) {
    const docEvents = this.events.filter(e => e.documentId === documentId);
    const edits = docEvents.filter(e => e.type === 'edit').length;
    const views = docEvents.filter(e => e.type === 'view').length;
    const comments = docEvents.filter(e => e.type === 'comment').length;
    const uniqueUsers = new Set(docEvents.map(e => e.userId)).size;
    return { edits, views, comments, uniqueUsers, total: docEvents.length };
  }
}

module.exports = { AnalyticsService };
