class Plugin {
  constructor({ name, version, description, hooks }) {
    this.name = name;
    this.version = version || '1.0.0';
    this.description = description || '';
    this.hooks = hooks || {};
    this.enabled = true;
  }

  executeHook(hookName, context) {
    if (!this.enabled) return null;
    const hook = this.hooks[hookName];
    if (!hook) return null;
    return hook(context);
  }
}

class PluginManager {
  constructor() {
    this.plugins = new Map();
  }

  register(plugin) {
    this.plugins.set(plugin.name, plugin);
    return plugin;
  }

  unregister(name) {
    return this.plugins.delete(name);
  }

  get(name) {
    return this.plugins.get(name) || null;
  }

  list() {
    return Array.from(this.plugins.values()).map(p => ({
      name: p.name,
      version: p.version,
      description: p.description,
      enabled: p.enabled,
    }));
  }

  enable(name) {
    const plugin = this.plugins.get(name);
    if (!plugin) return null;
    plugin.enabled = true;
    return { name, enabled: true };
  }

  disable(name) {
    const plugin = this.plugins.get(name);
    if (!plugin) return null;
    plugin.enabled = false;
    return { name, enabled: false };
  }

  executeHook(hookName, context) {
    const results = [];
    for (const plugin of this.plugins.values()) {
      const result = plugin.executeHook(hookName, context);
      if (result !== null) results.push({ plugin: plugin.name, result });
    }
    return results;
  }

  loadBuiltins() {
    this.register(new Plugin({
      name: 'word-count',
      version: '1.0.0',
      description: 'Displays word and character count for documents',
      hooks: {
        'document:stats': (ctx) => {
          const content = ctx.content || '';
          return {
            words: content.split(/\s+/).filter(Boolean).length,
            chars: content.length,
            lines: content.split('\n').length,
          };
        },
      },
    }));

    this.register(new Plugin({
      name: 'auto-save',
      version: '1.0.0',
      description: 'Automatically saves document versions every 30 seconds',
      hooks: {
        'document:beforeEdit': (ctx) => {
          return { autoSave: true };
        },
      },
    }));

    this.register(new Plugin({
      name: 'markdown-preview',
      version: '1.0.0',
      description: 'Provides live markdown rendering for .md documents',
      hooks: {
        'document:render': (ctx) => {
          if (ctx.type !== 'markdown') return null;
          const content = ctx.content || '';
          const html = content
            .replace(/^### (.+)$/gm, '<h3>$1</h3>')
            .replace(/^## (.+)$/gm, '<h2>$1</h2>')
            .replace(/^# (.+)$/gm, '<h1>$1</h1>')
            .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
            .replace(/\*(.+?)\*/g, '<em>$1</em>')
            .replace(/`(.+?)`/g, '<code>$1</code>')
            .replace(/^- (.+)$/gm, '<li>$1</li>')
            .replace(/\n{2,}/g, '</p><p>')
            .replace(/\n/g, '<br>');
          return { html: `<p>${html}</p>` };
        },
      },
    }));

    this.register(new Plugin({
      name: 'json-validator',
      version: '1.0.0',
      description: 'Validates JSON content in real-time',
      hooks: {
        'document:validate': (ctx) => {
          if (ctx.type !== 'json') return null;
          try {
            JSON.parse(ctx.content);
            return { valid: true, error: null };
          } catch (e) {
            return { valid: false, error: e.message };
          }
        },
      },
    }));
  }
}

module.exports = { PluginManager, Plugin };
