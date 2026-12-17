const { describe, test, mock } = require("node:test");
const assert = require("node:assert");
const dayjs = require("dayjs");
const { UptimeKumaServer } = require("../../../server/uptime-kuma-server");
const { Settings } = require("../../../server/settings");
const { log } = require("../../../src/util");

describe("UptimeKumaServer.getTimezone guess failure", () => {
    test("logs the error and falls back to UTC when the guessed timezone is invalid", async () => {
        const originalTZ = process.env.TZ;
        delete process.env.TZ;

        const server = Object.create(UptimeKumaServer.prototype);
        const debugMock = mock.method(log, "debug", () => {});
        mock.method(log, "warn", () => {});
        mock.method(Settings, "get", async () => null);
        mock.method(dayjs.tz, "guess", () => "Not/AZone");
        mock.method(server, "checkTimezone", () => {
            throw new Error("Invalid timezone:Not/AZone");
        });

        try {
            const result = await server.getTimezone();
            assert.strictEqual(result, "UTC");

            const logged = debugMock.mock.calls
                .map((call) => call.arguments)
                .find((args) => args[0] === "timezone" && String(args[1]).includes("Use UTC as fallback"));
            assert.ok(logged, "fallback should be logged");
            assert.ok(String(logged[1]).includes("Invalid timezone:Not/AZone"), "log should include the error message");
        } finally {
            mock.restoreAll();
            if (originalTZ === undefined) {
                delete process.env.TZ;
            } else {
                process.env.TZ = originalTZ;
            }
        }
    });
});
