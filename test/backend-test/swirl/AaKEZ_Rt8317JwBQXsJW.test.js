const { describe, test } = require("node:test");
const assert = require("node:assert");
const { UptimeKumaServer } = require("../../../server/uptime-kuma-server");
const { log } = require("../../../src/util");

describe("UptimeKumaServer.disconnectAllSocketClients()", () => {
    test("logs a failing socket and continues with the remaining sockets", () => {
        const disconnected = [];
        const failing = {
            id: "bad",
            userID: 1,
            emit() {
                throw new Error("emit boom");
            },
            disconnect() {},
        };
        const healthy = {
            id: "good",
            userID: 1,
            emit() {},
            disconnect() {
                disconnected.push("good");
            },
        };
        const fakeServer = {
            io: { sockets: { sockets: new Map([["bad", failing], ["good", healthy]]) } },
        };

        const originalWarn = log.warn;
        const warnings = [];
        log.warn = (module, msg) => warnings.push({ module, msg });

        try {
            UptimeKumaServer.prototype.disconnectAllSocketClients.call(fakeServer, 1);
        } finally {
            log.warn = originalWarn;
        }

        assert.deepStrictEqual(disconnected, ["good"]);
        assert.strictEqual(warnings.length, 1);
        assert.strictEqual(warnings[0].module, "socket");
        assert.match(warnings[0].msg, /bad/);
        assert.match(warnings[0].msg, /emit boom/);
    });
});
