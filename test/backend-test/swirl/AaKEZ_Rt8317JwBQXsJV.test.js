const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const { UptimeKumaServer } = require("../../../server/uptime-kuma-server");
const { log } = require("../../../src/util");

test("stopNSCDServices logs the failure instead of swallowing it", async () => {
    const emptyBin = fs.mkdtempSync(path.join(os.tmpdir(), "swirl-nscd-"));
    const originalWarn = log.warn;
    const originalPath = process.env.PATH;
    const originalContainer = process.env.UPTIME_KUMA_IS_CONTAINER;
    const warnings = [];

    log.warn = (module, ...msg) => warnings.push({ module, msg: msg.join(" ") });
    // sudo cannot be found, so execAsync rejects without touching the system
    process.env.PATH = emptyBin;
    process.env.UPTIME_KUMA_IS_CONTAINER = "1";

    try {
        await assert.doesNotReject(UptimeKumaServer.prototype.stopNSCDServices.call({}));
    } finally {
        log.warn = originalWarn;
        process.env.PATH = originalPath;
        if (originalContainer === undefined) {
            delete process.env.UPTIME_KUMA_IS_CONTAINER;
        } else {
            process.env.UPTIME_KUMA_IS_CONTAINER = originalContainer;
        }
        fs.rmSync(emptyBin, { recursive: true, force: true });
    }

    assert.strictEqual(warnings.length, 1);
    assert.strictEqual(warnings[0].module, "services");
    assert.match(warnings[0].msg, /Failed to stop nscd: .+/);
});
