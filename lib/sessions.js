module.exports = function init(____0) {
    const sessions = function () {};
    sessions.list = [];
    sessions.byToken = new Map();
    sessions.byUserId = new Map();
    sessions.path = ____0.path.resolve(____0.cwd + '/' + ____0.options.name + '_sessions.db');
    if (____0.options.mongodb && ____0.options.mongodb.enabled === false) {
        let sessionCollection;
        Object.defineProperty(sessions, '$collection', {
            configurable: true,
            enumerable: true,
            get() {
                if (!sessionCollection) sessionCollection = ____0.connectCollection({ collection: ____0.options.session.collection, db: ____0.options.session.db });
                return sessionCollection;
            },
            set(value) { sessionCollection = value; },
        });
    } else {
        sessions.$collection = ____0.connectCollection({ collection: ____0.options.session.collection, db: ____0.options.session.db });
    }

    sessions.rebuildIndexes = function () {
        sessions.byToken.clear();
        sessions.byUserId.clear();
        for (const session of sessions.list) {
            if (!session) continue;
            if (session.accessToken) sessions.byToken.set(session.accessToken, session);
            if (session.user_id) {
                let set = sessions.byUserId.get(session.user_id);
                if (!set) sessions.byUserId.set(session.user_id, (set = new Set()));
                set.add(session);
            }
        }
    };

    sessions.indexSession = function (session) {
        if (!session) return session;
        if (session.accessToken) sessions.byToken.set(session.accessToken, session);
        if (session.user_id) {
            let set = sessions.byUserId.get(session.user_id);
            if (!set) sessions.byUserId.set(session.user_id, (set = new Set()));
            set.add(session);
        }
        return session;
    };

    sessions.push = function (session) {
        sessions.list.push(session);
        return sessions.indexSession(session);
    };


    sessions.invalidateUser = function (userId) {
        const set = sessions.byUserId.get(userId);
        if (!set) return;
        for (const session of set) session.$userLoadedAt = 0;
    };

    sessions.replaceList = function (list) {
        sessions.list = Array.isArray(list) ? list : [];
        sessions.rebuildIndexes();
        return sessions.list;
    };

    const config = ____0.options.session;
    const valid = s => s && s.accessToken && (!(config.timeout > 0) || Date.now() - s.createdTime < config.timeout * 60000);
    sessions.loadAll = function (callback = () => {}) {
        if (!config.save || config.storage === 'memory') return callback(null, []);
        const done = (err, docs) => {
            if (!err && Array.isArray(docs)) {
                for (const doc of docs) {
                    if (valid(doc) && !sessions.byToken.has(doc.accessToken)) sessions.push(doc);
                }
            }
            callback(err, docs);
        };
        if (____0.options.session.storage === 'mongodb') {
            sessions.$collection.findAll({}, done);
        } else {
            let ss;
            try { ss = ____0.readFileSync(sessions.path); }
            catch (error) { return callback(error); }
            if (!ss) return done(null, []);
            let docs;
            try { docs = JSON.parse(ss); }
            catch (error) { return callback(error); }
            done(null, docs);
        }
    };

    sessions.handleSessions = function () {
        const now = Date.now();
        const timeout = 1000 * 60 * ____0.options.session.timeout;
        const memoryTimeout = 1000 * 60 * ____0.options.session.memoryTimeout;
        sessions.replaceList(sessions.list.filter((s) => valid(s) && (s.user_id || now - s.$time < memoryTimeout)));
        if (timeout > 0 && config.save && config.storage === 'mongodb') {
            sessions.$collection.deleteAll({ createdTime: { $lt: now - timeout } });
        }
    };

    // Serialize writes for each session so a timer and a login cannot both insert it.
    const writes = new WeakMap();
    sessions.persist = function (session, callback = () => {}) {
        if (!config.save || !config.timeout || config.storage === 'memory') return callback(null);
        if (config.storage !== 'mongodb') return sessions.saveAll(callback);
        if (!valid(session)) return callback(new Error('Invalid or expired session'));
        if (writes.has(session)) {
            writes.get(session).push(callback);
            return;
        }
        writes.set(session, []);
        const doc = { ...session };
        for (const key of Object.keys(doc)) if (key.startsWith('$')) delete doc[key];
        const finish = (err, saved) => {
            if (!err && saved?.matchedCount === 0) err = new Error('Session was not found');
            if (!err && !session.id && saved) {
                session.id = saved.id;
                session._id = saved._id;
            }
            const next = writes.get(session);
            writes.delete(session);
            if (next.length) sessions.persist(session, error => next.forEach(fn => fn(error)));
            callback(err);
        };
        if (doc.id) sessions.$collection.update(doc, finish);
        else sessions.$collection.insert(doc, finish);
    };

    sessions.saveAll = function (callback = err => { if (err) console.log(err.message); }) {
        sessions.handleSessions();
        if (!config.save || !config.timeout || config.storage === 'memory') return callback(null, []);
        if (config.storage !== 'mongodb') {
            return ____0.writeFile(sessions.path, JSON.stringify(sessions.list), err => callback(err, sessions.list));
        }
        let remaining = sessions.list.length;
        if (!remaining) return callback(null, []);
        let failure;
        sessions.list.forEach(s => sessions.persist(s, err => {
            if (err) failure = err;
            if (!--remaining) callback(failure, sessions.list);
        }));
    };

    function prepareSession(session) {
        session.$new = !0;
        session.language = ____0.options.language;
        session.lang = session.language.id;
        session.theme = ____0.options.theme;
        session.data = [];
        session.requestesCount = 1;
        session.createdTime = Date.now();
        session.$time = Date.now();
        return session;
    }

    ____0.getSession = sessions.attach = function (req, callback) {
        let session = { accessToken: req.headers['Access-Token'] || req.headers['access-token'] || req.query['access-token'] || req.cookie('access_token') };
        callback = callback || function () {};
        if (session.accessToken) {
            const cached = sessions.byToken.get(session.accessToken);
            if (cached && valid(cached)) {
                cached.$time = Date.now();
                cached.requestesCount = (cached.requestesCount || 0) + 1;
                cached.language = cached.language || ____0.options.language;
                cached.lang = cached.language.id;
                callback(cached);
                return;
            }
            if (____0.options.session.save && ____0.options.session.storage == 'mongodb') {
                sessions.$collection.find({ accessToken: session.accessToken }, (err, doc) => {
                    if (!err && valid(doc)) {
                        const existing = sessions.byToken.get(session.accessToken);
                        if (valid(existing)) return callback(existing);
                        doc.$time = Date.now();
                        doc.requestesCount = (doc.requestesCount || 0) + 1;
                        if (!doc.language || !doc.language.id) doc.language = ____0.options.language;
                        doc.lang = doc.language.id;
                        callback(sessions.push(doc));
                    } else {
                        session.accessToken = ____0.x0md50x(req.host + req.ip + Date.now().toString() + '_' + Math.random());
                        callback(sessions.push(prepareSession(session)));
                    }
                }, true);
            } else {
                session.accessToken = ____0.x0md50x(req.host + req.ip + Date.now().toString() + '_' + Math.random());
                callback(sessions.push(prepareSession(session)));
            }
        } else {
            prepareSession(session);
            session.accessToken = ____0.x0md50x(req.host + req.ip + Date.now().toString() + '_' + Math.random());
            callback(sessions.push(session));
        }
    };

    ____0.saveSession = sessions.save = function (session) {
        if (!session || !session.accessToken) return;
        const current = sessions.byToken.get(session.accessToken);
        if (current && current !== session) {
            const index = sessions.list.indexOf(current);
            if (index !== -1) sessions.list[index] = session;
        } else if (!current) {
            sessions.list.push(session);
        }
        sessions.rebuildIndexes();
    };

    ____0.on('[any][saving data]', function () { sessions.saveAll(); });

    ____0.onPOST({ name: '/x-language/change', public: true }, (req, res) => {
        req.session.language = req.data;
        req.session.lang = req.session.language.id || req.data.name;
        req.session.langDir = req.session.language?.dir;
        req.session.$save();
        res.json({ done: true, language: req.session.language });
    });
    // Do not serialize raw session objects over a built-in HTTP endpoint.
    // Global session enumeration and mutation are server-side operations only.

    if (config.enabled !== false && config.save && config.storage === 'file') sessions.loadAll();
    sessions.handleSessions();
    return sessions;
};
