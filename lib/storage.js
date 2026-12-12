module.exports = function init(____0) {
    const storage = {};
    storage.list = [];
    storage.byKey = new Map();
    storage.busy = true;
    // v20 startup fast path: when MongoDB is disabled there is nothing to
    // preload. Keep the legacy $collectoin property available, but create the
    // wrapper only on first access instead of paying collection setup during init.
    let storageCollection;
    const getStorageCollection = () => storageCollection || (storageCollection = ____0.connectCollection({ collection: 'app_options', identity: { enabled: true } }));
    Object.defineProperty(storage, '$collectoin', { enumerable: true, configurable: true, get: getStorageCollection });

    if (____0.options.mongodb && ____0.options.mongodb.enabled) {
        const preload = setImmediate(() => getStorageCollection().findAll(
            { where: { app_name: 'storage' }, limit: 10000 },
            (err, docs) => {
                if (!err && docs && docs.length > 0) {
                    docs.forEach((doc) => {
                        if (!storage.byKey.has(doc.key)) {
                            storage.list.push(doc);
                            storage.byKey.set(doc.key, doc);
                        }
                    });
                }
                storage.busy = false;
            },
            true,
        ));
        if (preload && preload.unref) preload.unref();
    } else {
        storage.busy = false;
    }

    storage.save = function () {
        storage.list.forEach((doc, i) => {
            doc.app_name = 'storage';
            if (doc.$update) {
                delete doc.$update;
                storage.$collectoin.update(doc, (err, result) => {
                    if (!err && result.doc) {
                        const previous = storage.byKey.get(result.doc.key);
                        if (previous) {
                            const index = storage.list.indexOf(previous);
                            if (index !== -1) storage.list[index] = result.doc;
                        }
                        storage.byKey.set(result.doc.key, result.doc);
                    }
                });
            } else if (doc.$add) {
                delete doc.$add;
                storage.$collectoin.add(doc, (err, newDoc, oldDoc) => {
                    if (!err && newDoc) {
                        const previous = storage.byKey.get(newDoc.key);
                        if (previous) {
                            const index = storage.list.indexOf(previous);
                            if (index !== -1) storage.list[index] = newDoc;
                        } else {
                            storage.list.push(newDoc);
                        }
                        storage.byKey.set(newDoc.key, newDoc);
                    } else if (err) {
                        console.log(err.message, oldDoc);
                    }
                });
            }
        });
    };

    storage.fn = function (key, value) {
        if (key && value !== undefined) {
            const existing = storage.byKey.get(key);
            if (existing) {
                existing.value = value;
                existing.$update = true;
            } else {
                const doc = { key: key, value: value, $add: true };
                storage.list.push(doc);
                storage.byKey.set(key, doc);
            }
        } else if (key && value === undefined) {
            return storage.byKey.get(key)?.value;
        } else {
            return null;
        }
    };
    ____0.on('[any][saving data]', function () {
        storage.save();
    });

    // Storage is a server-side API. Do not expose privileged storage mutation,
    // event/queue inspection or execution of request-supplied code over HTTP.

    ____0.lib.storage = storage;
    return storage;
};
