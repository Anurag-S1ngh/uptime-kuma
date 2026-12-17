const { describe, test } = require("node:test");
const assert = require("node:assert");
const { UptimeKumaServer } = require("../../../server/uptime-kuma-server");
const { log } = require("../../../src/util");

describe("socket.io allowRequest origin check", () => {
    test("logs the parse error and rejects an invalid origin url", async () => {
        const server = UptimeKumaServer.getInstance();
        const allowRequest = server.io.engine.opts.allowRequest;
        const originalGetClientIP = server.getClientIPwithProxy;
        const originalError = log.error;
        const errors = [];

        server.getClientIPwithProxy = async () => "127.0.0.1";
        log.error = (module, ...msg) => errors.push({ module, msg: msg.join(" ") });

        try {
            const results = [];
            const req = {
                _query: { transport: "websocket" },
                connection: { remoteAddress: "127.0.0.1" },
                headers: { host: "localhost:3001", origin: "not a valid url" },
            };
            await allowRequest(req, (err, ok) => results.push({ err, ok }));

            assert.deepStrictEqual(results, [{ err: null, ok: false }]);
            assert.strictEqual(errors.length, 1);
            assert.strictEqual(errors[0].module, "auth");
            assert.match(errors[0].msg, /Invalid origin url \(not a valid url\)/);
            assert.match(errors[0].msg, /error: .*Invalid URL/);
        } finally {
            server.getClientIPwithProxy = originalGetClientIP;
            log.error = originalError;
        }
    });
});
