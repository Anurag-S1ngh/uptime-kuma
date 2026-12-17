const { describe, test } = require("node:test");
const assert = require("node:assert");
const dayjs = require("dayjs");

const { UptimeKumaServer } = require("../../../server/uptime-kuma-server");
const { Settings } = require("../../../server/settings");
const { log } = require("../../../src/util");

describe("UptimeKumaServer.getTimezone", () => {
    test("logs a warning when guessing the timezone fails and falls back to UTC", async () => {
        const originalTZ = process.env.TZ;
        const originalGet = Settings.get;
        const originalGuess = dayjs.tz.guess;
        const originalWarn = log.warn;
        const warnings = [];

        delete process.env.TZ;
        Settings.get = async () => null;
        dayjs.tz.guess = () => {
            throw new Error("guess exploded");
        };
        log.warn = (module, ...msg) => warnings.push([module, ...msg].join(" "));

        try {
            const timezone = await UptimeKumaServer.prototype.getTimezone.call({});
            assert.strictEqual(timezone, "UTC");
            assert.ok(
                warnings.some((w) => w.includes("timezone") && w.includes("guess exploded")),
                "expected the guess error to be logged, got: " + JSON.stringify(warnings)
            );
        } finally {
            if (originalTZ === undefined) {
                delete process.env.TZ;
            } else {
                process.env.TZ = originalTZ;
            }
            Settings.get = originalGet;
            dayjs.tz.guess = originalGuess;
            log.warn = originalWarn;
        }
    });
});
