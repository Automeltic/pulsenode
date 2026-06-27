const { Version } = require('../models');

class VersionService {
  constructor(documentService) {
    this.versions = new Map();
    this.documentService = documentService;
  }

  create(documentId, userId, description) {
    const doc = this.documentService.get(documentId);
    if (!doc) return null;
    if (!this.versions.has(documentId)) this.versions.set(documentId, []);
    const versions = this.versions.get(documentId);
    const version = new Version({
      documentId,
      content: doc.content,
      version: doc.version,
      userId,
      description,
    });
    versions.push(version);
    return version;
  }

  getByDocument(documentId) {
    return this.versions.get(documentId) || [];
  }

  get(documentId, versionNumber) {
    const versions = this.versions.get(documentId) || [];
    return versions.find(v => v.version === versionNumber) || null;
  }

  restore(documentId, versionNumber) {
    const version = this.get(documentId, versionNumber);
    if (!version) return null;
    return this.documentService.update(documentId, { content: version.content });
  }
}

module.exports = { VersionService };
