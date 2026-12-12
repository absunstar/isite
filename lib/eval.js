// Retained API name for legacy callers. The former implicit remote code
// download and configuration upload are intentionally retired.
module.exports = function init(site) {
    site.httpTrustedOnline = function () {
        return false;
    };
};
