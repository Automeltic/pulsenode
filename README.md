# PulseNode

Real-time collaboration platform for co-editing documents, code, and data dashboards.

## Features

- **Real-time Co-editing** — Multiple users edit the same document simultaneously via WebSocket streams
- **Document Management** — Create, edit, delete, and organize documents (text, markdown, JSON, code)
- **Inline Comments** — Add and resolve comments on documents with selection context
- **Version History** — Save snapshots and restore any previous version
- **Live Analytics** — Track edits, views, comments, and unique users per document
- **Plugin System** — Extend functionality with hooks (word count, markdown preview, JSON validation, auto-save)
- **Minimalist UI** — Dark-themed, responsive interface with real-time collaborator presence
- **RESTful API** — Full JSON API for documents, comments, versions, analytics, and plugins

## Quick Start

```bash
# Install dependencies
npm install

# Start the server
npm start

# Open in browser
open http://localhost:3000
```

## API Endpoints

### Documents
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/documents` | List all documents |
| POST | `/api/documents` | Create a document |
| GET | `/api/documents/:id` | Get a document |
| PUT | `/api/documents/:id` | Update a document |
| DELETE | `/api/documents/:id` | Delete a document |

### Comments
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/documents/:id/comments` | List comments for a document |
| POST | `/api/documents/:id/comments` | Add a comment |
| PATCH | `/api/comments/:id` | Update a comment |
| DELETE | `/api/comments/:id` | Delete a comment |
| POST | `/api/comments/:id/resolve` | Resolve a comment |

### Versions
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/documents/:id/versions` | List versions |
| POST | `/api/documents/:id/versions` | Save a version |
| POST | `/api/documents/:id/versions/:n/restore` | Restore a version |

### Analytics
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/analytics/documents/:id` | Get document stats |
| GET | `/api/analytics/events` | List all events |
| POST | `/api/analytics/track` | Track an event |

### Plugins
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/plugins` | List plugins |
| POST | `/api/plugins/:name/enable` | Enable a plugin |
| POST | `/api/plugins/:name/disable` | Disable a plugin |

## WebSocket Protocol

Connect to `ws://localhost:3000` and send JSON messages:

```json
{ "type": "join", "documentId": "...", "userId": "alice" }
{ "type": "edit", "documentId": "...", "patch": "new content", "version": 0 }
{ "type": "cursor", "documentId": "...", "position": { "line": 5, "col": 12 } }
{ "type": "save-version", "documentId": "...", "userId": "alice", "description": "..." }
{ "type": "leave", "documentId": "..." }
```

## Built-in Plugins

- **word-count** — Shows word, character, and line counts
- **auto-save** — Automatic version snapshots
- **markdown-preview** — Live markdown rendering for `.md` documents
- **json-validator** — Real-time JSON validation

## Development

```bash
# Run with auto-reload
npm run dev

# Run tests
npm test
```

## Tech Stack

- **Runtime:** Node.js
- **WebSocket:** ws
- **Frontend:** Vanilla JS, CSS custom properties
- **Testing:** Node.js built-in test runner
