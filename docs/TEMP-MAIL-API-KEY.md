# Optional Temp Mail API credentials
Set ISITE_EGYTAG_MAIL_API_KEY and/or ISITE_SOCIAL_BROWSER_MAIL_API_KEY in the server environment, or use site.options.mail.egytagApiKey / socialBrowserApiKey. Use separate keys for the respective email services. sendFreeMail(mail, callback) keeps its existing calling convention and response. Keyed requests use HTTPS and reject redirects; an authentication failure is not retried without a key.
No configuration is required for older installations; unkeyed standalone modules preserve their prior sender routing and unkeyed startup bundles preserve their historical routing until an installation opts into API keys.

## Full-service client

`site.createTempMailClient({ server: 'egytag' })` reads the configured key, or pass an explicit `apiKey` on a trusted backend. Select `social-browser` for the other server. Methods: `generate()`, `inbox(email, ownerToken, limit)`, `read(email, ownerToken, guid)`, `delete(email, ownerToken, guid)`, `send(mail)`. All public services are supported, without client-side quota. The server-issued key determines authorization and quotas. Errors expose `status` and `code`; no unauthenticated retry is made. Recreate the client after secret rotation. Keep keys and ownership tokens private.

## Numeric 123 representation

The existing `site.to123` / `site.from123` conversion is supported for credentials. Use `site.options.mail.egytagApiKey123` and `socialBrowserApiKey123`, `ISITE_EGYTAG_MAIL_API_KEY_123` and `ISITE_SOCIAL_BROWSER_MAIL_API_KEY_123`, or `site.createTempMailClient({apiKey123: encoded})`. The installed library can also contain `lib/temp-mail-keys.local.json` with fields `egytag` and `socialBrowser`, each containing a string returned by `site.to123(key)`. This file is not committed. Explicit client credentials take precedence over installation defaults (plain before encoded at each level). A malformed encoded credential fails for its own origin rather than falling back to unauthenticated requests; another origin remains independent. The numeric representation is reversible and does not protect confidentiality.
