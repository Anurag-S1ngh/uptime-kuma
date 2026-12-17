const { describe, test } = require("node:test");
const assert = require("node:assert");
const { log } = require("../../../src/util");
const { UptimeKumaServer } = require("../../../server/uptime-kuma-server");

describe("UptimeKumaServer.disconnectAllSocketClients()", () => {
    test("logs a failing socket disconnect and still disconnects the other sockets", () => {
        const disconnected = [];
        const failingSocket = {
            id: "bad",
            userID: 1,
            emit() {
                throw new Error("emit failed");
            },
            disconnect() {},
        };
        const okSocket = {
            id: "ok",
            userID: 1,
            emit() {},
            disconnect() {
                disconnected.push("ok");
            },
        };
        const fakeServer = {
            io: { sockets: { sockets: new Map([["bad", failingSocket], ["ok", okSocket]]) } },
        };

        const warnings = [];
        const originalWarn = log.warn;
        log.warn = (module, ...msg) => warnings.push({ module, msg: msg.join(" ") });

        try {
            UptimeKumaServer.prototype.disconnectAllSocketClients.call(fakeServer, 1);
        } finally {
            log.warn = originalWarn;
        }

        assert.deepStrictEqual(disconnected, ["ok"]);
        assert.strictEqual(warnings.length, 1);
        assert.strictEqual(warnings[0].module, "server");
        assert.match(warnings[0].msg, /bad/);
        assert.match(warnings[0].msg, /emit failed/);
    });
});
