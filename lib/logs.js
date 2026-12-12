module.exports = function init(____0) {
  const logs = function () {};
  logs.list = [];
  let logsCollection;
  const getLogsCollection = () => logsCollection || (logsCollection = ____0.connectCollection('app_options'));
  Object.defineProperty(logs, '$collectoin', { enumerable: true, configurable: true, get: getLogsCollection });

  // v20 startup fast path for projects that intentionally run without MongoDB.
  if (____0.options.mongodb && ____0.options.mongodb.enabled) {
    const preload = setImmediate(() => getLogsCollection().findAll(
      { app_name: 'logs' },
      (err, docs) => {
        if (!err && docs && docs.length > 0) {
          logs.list = docs;
        }
      },
      true
    ));
    if (preload && preload.unref) preload.unref();
  }

  logs.save = function () {
    logs.list.forEach((doc) => {
      if (doc.id) {
        logs.$collectoin.update(doc);
      } else {
        doc.app_name = 'logs';
        logs.$collectoin.add(doc, (err, newDoc) => {
          if (!err && newDoc) {
            doc = newDoc;
          }
        });
      }
    });
  };

  logs.fn = function (key, value) {
    if (key && value !== undefined) {
      value = value;
      for (let i = 0; i < logs.list.length; i++) {
        if (key === logs.list[i].key) {
          logs.list[i].value = value;
          logs.save();
          return;
        }
      }
      logs.list.push({
        key: key,
        value: value,
      });
      logs.save();
    } else if (key && value === undefined) {
      for (let i = 0; i < logs.list.length; i++) {
        if (key === logs.list[i].key) {
          return logs.list[i].value;
        }
      }
    } else {
      return null;
    }
  };

  // Do not expose application logs or collect arbitrary request headers over HTTP.

  return logs;
};
