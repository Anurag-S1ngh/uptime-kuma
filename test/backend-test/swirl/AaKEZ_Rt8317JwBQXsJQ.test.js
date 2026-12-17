const { describe, test } = require("node:test");
const assert = require("node:assert");
const { log } = require("../../../src/util");
const { UptimeKumaServer } = require("../../../server/uptime-kuma-server");
const { Settings } = require("../../../server/settings");

describe("screenshots middleware error handling", () => {
    test("logs the error and still responds 401 when authorization fails", async () => {
        const handlers = {};
        const fakeServer = Object.create(UptimeKumaServer.prototype);
        fakeServer.app = {
            use(route, handler) {
                handlers[route] = handler;
            },
        };
        fakeServer.getTimezone = async () => "UTC";
        fakeServer.loadMaintenanceList = async () => {};

        const originalGet = Settings.get;
        const originalWarn = log.warn;
        const warnings = [];
        Settings.get = async () => {
            throw new Error("settings boom");
        };
        log.warn = (module, msg) => {
            warnings.push({ module, msg });
        };

        try {
            await fakeServer.initAfterDatabaseReady();

            let status = null;
            const res = {
                sendStatus(code) {
                    status = code;
                },
            };
            await handlers["/screenshots"]({ headers: {} }, res, () => {});

            assert.strictEqual(status, 401);
            assert.ok(
                warnings.some((w) => w.module === "screenshots" && w.msg.includes("settings boom")),
                "the swallowed error should be logged"
            );
        } finally {
            Settings.get = originalGet;
            log.warn = originalWarn;
        }
    });
});
