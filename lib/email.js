module.exports = function init(____0, legacyBundle = false) {
    ____0.sendFreeMail = function (mail, callback) {
        callback =
            callback ||
            function (err, res) {
                console.log(err || res);
            };

        let url = "http://emails.egytag.com/api/emails/add";
        if (!mail || typeof mail !== "object") {
            callback({ message: " Check Mail All Fields [ from , to , subject , message ] " });
            return;
        }
        mail.from = mail.from || "no-reply@egytag.com";

        const config = ____0.options?.mail || {};
        const egytagKey = String(config.egytagApiKey || process.env.ISITE_EGYTAG_MAIL_API_KEY || "").trim();
        const socialKey = String(config.socialBrowserApiKey || process.env.ISITE_SOCIAL_BROWSER_MAIL_API_KEY || "").trim();
        // Older generated bundles routed all unkeyed mail through Egytag.
        // Preserve that behavior until this installation opts into API keys.
        if (legacyBundle === true && !egytagKey && !socialKey && !mail.from.like("*@egytag.com")) {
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
        const apiKey = social ? socialKey : egytagKey;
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
        const config = ____0.options?.mail || {};
        const key = String(options.apiKey || (social ? config.socialBrowserApiKey || process.env.ISITE_SOCIAL_BROWSER_MAIL_API_KEY : config.egytagApiKey || process.env.ISITE_EGYTAG_MAIL_API_KEY) || "").trim();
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
        console.log(mail);
        callback =
            callback ||
            function (err, res) {
                console.log(err || res);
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
            logger: true, // log to console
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
                console.log(err || res);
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
