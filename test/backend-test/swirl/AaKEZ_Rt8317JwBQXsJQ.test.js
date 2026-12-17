const { describe, test } = require("node:test");
const assert = require("node:assert");
const { UptimeKumaServer } = require("../../../server/uptime-kuma-server");
const { Settings } = require("../../../server/settings");
const { log } = require("../../../src/util");

describe("screenshots middleware", () => {
    test("logs the error and responds 401 when authorization fails", async () => {
        const originals = {
            get: Settings.get,
            warn: log.warn,
            tz: process.env.TZ,
        };
        const warnings = [];
        let middleware;
        const server = Object.create(UptimeKumaServer.prototype);
        server.app = {
            use: (route, handler) => {
                if (route === "/screenshots") {
                    middleware = handler;
                }
            },
        };
        server.getTimezone = async () => "UTC";
        server.loadMaintenanceList = async () => {};

        try {
            Settings.get = async () => {
                throw new Error("settings boom");
            };
            log.warn = (module, ...msg) => warnings.push({ module, msg: msg.join(" ") });

            await server.initAfterDatabaseReady();
            assert.strictEqual(typeof middleware, "function");

            let status;
            await middleware({ headers: {} }, { sendStatus: (code) => (status = code) }, () => {});

            assert.strictEqual(status, 401);
            assert.strictEqual(warnings.length, 1);
            assert.strictEqual(warnings[0].module, "screenshots");
            assert.match(warnings[0].msg, /settings boom/);
        } finally {
            Settings.get = originals.get;
            log.warn = originals.warn;
            if (originals.tz === undefined) {
                delete process.env.TZ;
            } else {
                process.env.TZ = originals.tz;
            }
        }
    });
});
