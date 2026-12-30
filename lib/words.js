module.exports = function init(____0) {
  let app = function () {};
  let wordsCollection;
  const getWordsCollection = () => wordsCollection || (wordsCollection = ____0.connectCollection('words'));
  Object.defineProperty(app, '$collection', { enumerable: true, configurable: true, get: getWordsCollection });
  app.list = [];
  app.byName = new Map();

  // v20: skip a collection wrapper + preload query when MongoDB is disabled.
  // The public $collection property remains available and initializes lazily.
  if (____0.options.mongodb && ____0.options.mongodb.enabled) {
    const preload = setImmediate(() => {
      getWordsCollection().findAll(
        { limit: 10000 },
        (err, docs) => {
          if (!err && docs) {
            docs.forEach((doc) => {
              const previous = app.byName.get(doc.name);
              if (!previous) app.list.unshift(doc);
              else { const index = app.list.indexOf(previous); if (index !== -1) app.list[index] = doc; }
              app.byName.set(doc.name, doc);
            });
          }
        },
        true
      );
    });
    if (preload && preload.unref) preload.unref();
  }

  app.word = function (obj) {
    if (typeof obj === 'string') {
      return app.get(obj);
    }
    if (typeof obj === 'object') {
      return app.add(obj);
    }
  };

  app.get = function (name) {
    const found = app.byName.get(name);
    if (found) {
      return found;
    } else {
      return app.add({ name: name });
    }
  };

  app.add = function (word) {
    const previous = app.byName.get(word.name);
    if (!previous) { app.list.push(word); app.byName.set(word.name, word); return word; }
    return previous;
  };

  app.set = function (word) {
    const previous = app.byName.get(word.name);
    if (!previous) app.list.push(word);
    else { const index = app.list.indexOf(previous); if (index !== -1) app.list[index] = word; }
    app.byName.set(word.name, word);
    return word;
  };

  app.addList = function (list) {
    if (Array.isArray(list)) {
      list.forEach((doc) => {
        app.add(doc);
      });
    }
  };

  app.addFile = function (path) {
    ____0.readFile(path, (err, file) => {
      if (!err) {
        let arr = ____0.fromJson(file.content);
        if (Array.isArray(arr)) {
          arr.forEach((doc) => {
            app.add(doc);
          });
        }
      }
    });
  };

  app.save = function () {
    app.list.forEach((w, i) => {
      if (w.id) {
        app.$collection.update(w, (err, result) => {
          if (!err && result.doc) {
            app.list[i] = result.doc;
            if (result.doc.name != null) app.byName.set(result.doc.name, result.doc);
          }
        });
      } else {
        app.$collection.add(w, (err, doc) => {
          if (!err && doc) {
            app.list[i] = doc;
            if (doc.name != null) app.byName.set(doc.name, doc);
          }
        });
      }
    });
  };

  // The application owns authentication, authorization, CSRF protection and persistence.
  // Nothing is enabled until trusted server-side code explicitly supplies both callbacks.
  let writePolicy = null;
  let writeBusy = false;
  app.configureTranslationWrites = function (policy) {
    if (policy === null) { writePolicy = null; return; }
    if (!policy || typeof policy.authorize !== 'function' || typeof policy.persist !== 'function') {
      throw new TypeError('Translation write policy requires authorize and persist callbacks');
    }
    writePolicy = Object.freeze({ authorize: policy.authorize, persist: policy.persist });
  };

  function plainTranslation(value) {
    return typeof value === 'string' && value.length <= 4096 && !/[<>&\x00-\x08\x0b\x0c\x0e-\x1f]/.test(value) && !value.includes('##') && !value.includes('{{') && !value.includes('}}');
  }

  function translationChanges(rows) {
    if (!Array.isArray(rows) || rows.length > 10000) return null;
    const seen = new Set();
    const changes = [];
    for (const row of rows) {
      if (!row || typeof row !== 'object' || Array.isArray(row) || typeof row.name !== 'string' || row.name.length > 1024 || seen.has(row.name)) return null;
      seen.add(row.name);
      const existing = app.byName.get(row.name);
      if (!existing) return null;
      const patch = { name: row.name };
      for (const lang of ['Ar', 'En']) {
        if (!Object.prototype.hasOwnProperty.call(row, lang) || row[lang] === existing[lang]) continue;
        if (!plainTranslation(row[lang])) return null;
        patch[lang] = row[lang];
      }
      if (Object.keys(patch).length > 1) changes.push(Object.freeze(patch));
    }
    return Object.freeze(changes);
  }

  ____0.on(____0.strings[9], () => {
    ____0.get({ name: '/x-api/words' }, (req, res) => {
      res.json({ done: !0, words: app.list });
    });

    ____0.post({ name: '/x-api/words/save' }, async (req, res) => {
      const reject = (status, error) => res.status(status).json({ done: false, error });
      const policy = writePolicy;
      if (!policy) return reject(403, 'Translation changes require application authorization');
      if (writeBusy) return reject(409, 'Another translation write is in progress');
      writeBusy = true;
      try {
        if (await policy.authorize(req) !== true || writePolicy !== policy) return reject(403, 'Translation changes require application authorization');
        if (!/^application\/json(?:\s*;|$)/i.test(req.headers?.['content-type'] || '')) return reject(415, 'JSON required');
        const changes = translationChanges(req.data);
        if (!changes) return reject(400, 'Invalid translation changes');
        if (changes.length && await policy.persist(changes) !== true) return reject(503, 'Translation persistence failed');
        for (const patch of changes) {
          const current = app.byName.get(patch.name);
          if (current) app.set({ ...current, ...patch });
        }
        return res.json({ done: true, count: changes.length });
      } catch (_) {
        return reject(503, 'Translation write failed');
      } finally { writeBusy = false; }
    });

    ____0.get('/x-api/words/get/:name', (req, res) => {
      res.json({
        word: app.byName.get(req.params.name) || { name: req.params.name },
      });
    });
  });

  return app;
};
