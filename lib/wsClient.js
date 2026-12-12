// The legacy remote support transport accepted executable network payloads
// and uploaded application configuration. Retire it without changing the
// ordinary application WebSocket server or the public method names.
module.exports = function init(site) {
    site.ws.client = {};
    site.ws.serverURL = "";
    site.ws.wsSupport = async function () {
        return null;
    };
    site.ws.supportHandle = function (client, message) {
        return false;
    };
};
