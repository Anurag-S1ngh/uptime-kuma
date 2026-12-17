const { describe, test } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const { UptimeKumaServer } = require("../../../server/uptime-kuma-server");
const { log } = require("../../../src/util");

describe("UptimeKumaServer.startNSCDServices", () => {
    test("logs the exec failure instead of swallowing it, and does not throw", async () => {
        const originalWarn = log.warn;
        const originalInfo = log.info;
        const originalEnv = process.env.UPTIME_KUMA_IS_CONTAINER;
        const originalPath = process.env.PATH;
        const emptyDir = fs.mkdtempSync(path.join(os.tmpdir(), "swirl-empty-path-"));
        const warnings = [];

        log.warn = (...args) => warnings.push(args);
        log.info = () => {};
        process.env.UPTIME_KUMA_IS_CONTAINER = "1";
        // With an empty PATH, `sudo` cannot be found, so exec fails without touching any real service
        process.env.PATH = emptyDir;

        try {
            await UptimeKumaServer.prototype.startNSCDServices.call({});
        } finally {
            log.warn = originalWarn;
            log.info = originalInfo;
            process.env.PATH = originalPath;
            if (originalEnv === undefined) {
                delete process.env.UPTIME_KUMA_IS_CONTAINER;
            } else {
                process.env.UPTIME_KUMA_IS_CONTAINER = originalEnv;
            }
            fs.rmSync(emptyDir, { recursive: true, force: true });
        }

        assert.strictEqual(warnings.length, 1);
        assert.strictEqual(warnings[0][0], "services");
        assert.ok(warnings[0][2] instanceof Error, "the original error should be logged");
        assert.match(warnings[0][2].message, /sudo/);
    });
});
