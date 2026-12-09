module.exports = function init(____0, legacyBundle = false) {
    // Read only the mail settings from the application's .env, not the library
    // directory. Do not mutate process.env or copy secrets into bundled source.
    function readMailEnv(name) {
        if (Object.prototype.hasOwnProperty.call(process.env, name)) return process.env[name];
        const fs = require("node:fs"), path = require("node:path");
        const file = path.resolve(process.cwd(), ".env");
        let source;
        try { source = fs.readFileSync(file, "utf8"); }
        catch (error) { if (error.code === "ENOENT") return ""; throw new Error("Unable to read application .env"); }
        const parseEnv = require("node:util").parseEnv;
        if (typeof parseEnv === "function") {
            try { return parseEnv(source)[name] || ""; }
            catch (_) { throw new Error("Invalid application .env"); }
        }
        // Compatibility for Node versions without util.parseEnv. Mail keys are
        // single-line strings; allow whitespace, export, quotes and comments.
        let result = "";
        const assignment = new RegExp("^\\s*(?:export\\s+)?" + name + "\\s*=\\s*(.*)$");
        for (const line of source.split(/\r?\n/)) {
            const match = line.match(assignment);
            if (!match) continue;
            const raw = match[1].trim();
            if (raw[0] === '"' || raw[0] === "'") {
                const end = raw.indexOf(raw[0], 1);
                if (end < 0 || !/^\s*(?:#.*)?$/.test(raw.slice(end + 1))) throw new Error("Invalid mail setting in application .env");
                result = raw.slice(1, end);
            } else {
                result = raw.split("#", 1)[0].trim();
            }
        }
        return result;
    }

    // The optional numeric values use iSite's existing reversible 123 codec.
    // This is an encoding, not encryption; the installed file is deployment-local.
    function resolveMailKey(social, options = {}) {
        const config = ____0.options?.mail || {};
        const name = social ? "socialBrowser" : "egytag";
        const env = social ? "ISITE_SOCIAL_BROWSER_MAIL_API_KEY" : "ISITE_EGYTAG_MAIL_API_KEY";
        let value = String(options.apiKey || "").trim();
        if (value) return value;
        let encoded = options.apiKey123;
        if (!encoded) {
            value = String(config[name + "ApiKey"] || readMailEnv(env) || "").trim();
            if (value) return value;
            encoded = config[name + "ApiKey123"] || readMailEnv(env + "_123");
        }
        if (!encoded) {
            const fs = require("node:fs"), path = require("node:path");
            const file = path.join(__dirname, "temp-mail-keys.local.json");
            if (fs.existsSync(file)) encoded = JSON.parse(fs.readFileSync(file, "utf8"))[name];
        }
        if (!encoded) return "";
        if (typeof ____0.from123 !== "function" || typeof ____0.to123 !== "function" || typeof encoded !== "string" || !/^\d+$/.test(encoded)) throw new Error("Invalid Temp Mail 123 configuration");
        value = ____0.from123(encoded);
        if (!/^tmk_[A-Za-z0-9_-]{43}$/.test(value) || ____0.to123(value) !== encoded) throw new Error("Invalid Temp Mail 123 configuration");
        return value;
    }

    ____0.sendFreeMail = function (mail, callback) {
        callback =
            callback ||
            function (err, res) {
                console.log((err || (res && res.done === false)) ? "Mail operation failed" : "Mail operation completed");
            };

        let url = "http://emails.egytag.com/api/emails/add";
        if (!mail || typeof mail !== "object") {
            callback({ message: " Check Mail All Fields [ from , to , subject , message ] " });
            return;
        }
        mail.from = mail.from || "no-reply@egytag.com";

        // Resolve independently: a broken key for the other origin must not
        // disable the selected origin. Never fall back if its own key is invalid.
        const readKey = social => {
            try { return { value: resolveMailKey(social) }; }
            catch (error) { return { error }; }
        };
        const egytag = readKey(false), socialBrowser = readKey(true);
        const configured = egytag.value || egytag.error || socialBrowser.value || socialBrowser.error;
        // Older generated bundles routed all unkeyed mail through Egytag.
        // Preserve that behavior until this installation opts into API keys.
        if (legacyBundle === true && !configured && !mail.from.like("*@egytag.com")) {
            mail.from0 = mail.from;
            mail.from = "no-reply@egytag.com";
        } else if (!mail.from.like("*@egytag.com") && !mail.from.like("*@social-browser.com")) {
            mail.from0 = mail.from;
            mail.from = "guest@egytag.com";
        }

        if (mail.from.like("*@social-browser.com")) {
            url = "http://emails.social-browser.com/api/emails/add";
            mail.from = mail.from || "no-reply@social-browser.com";
        }

        if (!mail || !mail.from || !mail.to || !mail.subject || (!mail.message && !mail.html && !mail.text)) {
            callback({ message: " Check Mail All Fields [ from , to , subject , message ] " });
            return;
        }
        mail.source = "isite";
        mail.from_email = mail.from;
        mail.to_email = mail.to;

        const social = mail.from.like("*@social-browser.com");
        const selected = social ? socialBrowser : egytag;
        if (selected.error) { callback(selected.error, null); return; }
        const apiKey = selected.value;
        const headers = { "Content-Type": "application/json" };
        if (apiKey) {
            url = url.replace(/^http:/, "https:");
            headers["X-Temp-Mail-API-Key"] = apiKey;
        }
        ____0
            .fetch(url, {
                method: "POST",
                headers,
                ...(apiKey ? { redirect: "error" } : {}),
                body: JSON.stringify(mail),
            })
            .then((res) => res.json())
            .then((body) => {
                callback(null, body);
            })
            .catch(async (err) => {
                callback(err, null);
            });
    };

    // First-party API client: every public Temp Mail service, no client-side quota.
    ____0.createTempMailClient = function (options = {}) {
        const server = options.server || "egytag";
        if (!["egytag", "social-browser"].includes(server)) throw new Error("Unknown Temp Mail server");
        const social = server === "social-browser";
        const origin = social ? "https://emails.social-browser.com" : "https://emails.egytag.com";
        const key = resolveMailKey(social, options);
        if (!key) throw new Error("Temp Mail API key is required");
        async function request(route, data) {
            const res = await ____0.fetch(origin + route, { method: "POST", redirect: "error", headers: { "Content-Type": "application/json", "X-Temp-Mail-API-Key": key }, body: JSON.stringify(data) });
            const body = await res.json();
            if (res.ok === false || body?.done !== true) {
                const error = new Error("Temp Mail API request failed");
                error.status = res.status;
                error.code = typeof body?.error === "string" && /^[A-Z][A-Z0-9_]{1,80}$/.test(body.error) ? body.error : "TEMP_MAIL_REQUEST_FAILED";
                throw error;
            }
            return body;
        }
        function mailbox(email, ownerToken) {
            if (typeof email !== "string" || !email.trim() || typeof ownerToken !== "string" || !ownerToken.trim()) throw new Error("Mailbox email and ownerToken are required");
            return { email: email.trim(), ownerToken: ownerToken.trim() };
        }
        function message(email, ownerToken, guid) {
            if (typeof guid !== "string" || !guid.trim()) throw new Error("Message guid is required");
            return { ...mailbox(email, ownerToken), guid: guid.trim() };
        }
        return Object.freeze({
            generate: () => request("/generate-new-email", {}),
            inbox: (email, ownerToken, limit = 50) => request("/api/temp-mail/inbox", { ...mailbox(email, ownerToken), limit }),
            read: (email, ownerToken, guid) => request("/api/temp-mail/message", message(email, ownerToken, guid)),
            delete: (email, ownerToken, guid) => request("/api/temp-mail/delete", message(email, ownerToken, guid)),
            send: (mail) => request("/api/emails/add", mail),
        });
    };

    ____0.sendSmptMail = function (mail, callback) {
        callback =
            callback ||
            function (err, res) {
                console.log((err || (res && res.done === false)) ? "Mail operation failed" : "Mail operation completed");
            };
        if (!mail || !mail.from || !mail.to || !mail.subject || !mail.message) {
            callback({ message: " Check Mail All Fields [ from , to , subject , message ] " });
            return;
        }
        mail = { ...____0.options.mail, ...mail };
        var transporter = ____0.nodemailer.createTransport({
            host: mail.host,
            port: mail.port || 587,
            service: "Mandrill",
            secure: mail.secure, // true for 465, false for other ports
            auth: {
                user: mail.username, // generated ethereal user
                pass: mail.password, // generated ethereal password
                apiKey: mail.password,
            },
            // SMTP protocol logs can contain sensitive customer metadata.
            logger: false,
            debug: false,
        });

        var mailOptions = {
            from: mail.from,
            to: mail.to,
            cc: mail.cc,
            bcc: mail.bcc,
            subject: mail.subject,
            html: mail.message,
            text: mail.message.replace(/<[^>]+>/g, ""),
            //  headers: {
            //    'x-lib': 'isite',
            //  },
            date: ____0.getDateTime(),
            //  attachments: [{ filename: 'isite.txt', content: 'test attachment', contentType: 'text/plain' }],
        };

        transporter.sendMail(mailOptions, function (err, info) {
            callback(err, info);
        });
    };

    ____0.checkMailConfig = function (mail, callback) {
        callback =
            callback ||
            function (err, res) {
                console.log((err || (res && res.done === false)) ? "Mail operation failed" : "Mail operation completed");
            };

        mail = { ...____0.options.mail, ...mail };
        var transporter = ____0.nodemailer.createTransport({
            host: mail.host,
            port: mail.port || 587,
            secure: mail.secure, // true for 465, false for other ports
            auth: {
                user: mail.username, // generated ethereal user
                pass: mail.password, // generated ethereal password
            },
        });

        transporter.verify(function (err, success) {
            callback(err, success);
        });
    };

    //   let transporter = nodemailer.createTransport({
    //     host: "smtp.gmail.com",
    //     port: 465,
    //     secure: true,
    //     auth: {
    //       type: "OAuth2",
    //       user: "user@example.com",
    //       accessToken: "ya29.Xx_XX0xxxxx-xX0X0XxXXxXxXXXxX0x",
    //     },
    //   });
};
