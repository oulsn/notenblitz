// Bildet die Claude-Artefakt-Speicher-API (window.storage) 1:1 auf
// localStorage ab, damit die Notenschule-Komponente unverändert bleibt.
if (typeof window !== "undefined" && !window.storage) {
  window.storage = {
    async get(key) {
      try {
        const value = window.localStorage.getItem(key);
        return { key, value, shared: false };
      } catch {
        return null;
      }
    },
    async set(key, value) {
      try {
        window.localStorage.setItem(key, value);
        return { key, value, shared: false };
      } catch {
        return null;
      }
    },
    async delete(key) {
      try {
        window.localStorage.removeItem(key);
        return { key, deleted: true, shared: false };
      } catch {
        return null;
      }
    },
    async list(prefix) {
      try {
        const keys = Object.keys(window.localStorage).filter(
          (k) => !prefix || k.startsWith(prefix)
        );
        return { keys, prefix, shared: false };
      } catch {
        return null;
      }
    },
  };
}
