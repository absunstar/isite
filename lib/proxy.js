module.exports = function init(____0) {
  ____0.proxyList = [];
  ____0.proxyByPort = new Map();
  ____0.startProxy = function (options = { name: 'internal Proxy', port: 55555 }) {
    try {
      const existing = ____0.proxyByPort.get(Number(options.port));
      if (!existing) {
        let child = ____0.child_process.fork('./proxy', [], { cwd: ____0.localDir });
        child.send({ type: 'start', options: options });
        const entry = { child: child, options: options };
        ____0.proxyList.push(entry);
        ____0.proxyByPort.set(Number(options.port), entry);
        return entry;
      } else {
        existing.options = { ...existing.options, ...options };
        existing.child.send(existing.options);
        return existing;
      }
    } catch (error) {
      console.log(error);
      return null;
    }
  };
  ____0.closeProxy = function (options = { name: 'internal Proxy', port: 55555 }) {
    const entry = ____0.proxyByPort.get(Number(options.port));
    if (entry) {
      let child = entry.child;
      if (entry.timeout) clearTimeout(entry.timeout);
      child.send({ type: 'close', options: options });
      const index = ____0.proxyList.indexOf(entry);
      if (index !== -1) ____0.proxyList.splice(index, 1);
      ____0.proxyByPort.delete(Number(options.port));
      return true;
    }
    return false;
  };
  // Proxy lifecycle is available to trusted server-side code only.
};
