const { describe, test, afterEach } = require("node:test");
const assert = require("node:assert");
const { log } = require("../../../src/util");
const { UptimeKumaServer } = require("../../../server/uptime-kuma-server");

const originalError = log.error;

afterEach(() => {
    log.error = originalError;
});

describe("websocket origin check", () => {
    test("logs the underlying error when the origin url is invalid", async () => {
        const server = UptimeKumaServer.getInstance();
        server.getClientIPwithProxy = async () => "127.0.0.1";

        const messages = [];
        log.error = (module, msg) => {
            messages.push(`${module}: ${msg}`);
        };

        const allowRequest = server.io.engine.opts.allowRequest;
        const results = [];
        await allowRequest(
            {
                _query: { transport: "websocket" },
                connection: { remoteAddress: "127.0.0.1" },
                headers: { origin: "not a valid url", host: "localhost" },
            },
            (err, success) => results.push([err, success])
        );

        assert.deepStrictEqual(results, [[null, false]]);
        const entry = messages.find((m) => m.includes("Invalid origin url"));
        assert.ok(entry, "invalid origin should be logged");
        assert.match(entry, /error: .*Invalid URL/i);
    });
});
