const { describe, test } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const { UptimeKumaServer } = require("../../../server/uptime-kuma-server");
const { log } = require("../../../src/util");

describe("UptimeKumaServer.stopNSCDServices()", () => {
    test("logs a warning with the error message when stopping nscd fails", async () => {
        // A fake `sudo` that always fails keeps the test offline and side-effect free
        const binDir = fs.mkdtempSync(path.join(os.tmpdir(), "swirl-fake-sudo-"));
        const fakeSudo = path.join(binDir, "sudo");
        fs.writeFileSync(fakeSudo, "#!/bin/sh\necho 'nscd boom' >&2\nexit 1\n", { mode: 0o755 });

        const originalPath = process.env.PATH;
        const originalContainer = process.env.UPTIME_KUMA_IS_CONTAINER;
        const originalWarn = log.warn;
        const warnings = [];

        process.env.PATH = binDir + path.delimiter + originalPath;
        process.env.UPTIME_KUMA_IS_CONTAINER = "1";
        log.warn = (module, msg) => warnings.push({ module, msg });

        try {
            await UptimeKumaServer.prototype.stopNSCDServices.call({});
        } finally {
            log.warn = originalWarn;
            process.env.PATH = originalPath;
            if (originalContainer === undefined) {
                delete process.env.UPTIME_KUMA_IS_CONTAINER;
            } else {
                process.env.UPTIME_KUMA_IS_CONTAINER = originalContainer;
            }
            fs.rmSync(binDir, { recursive: true, force: true });
        }

        assert.strictEqual(warnings.length, 1);
        assert.strictEqual(warnings[0].module, "services");
        assert.match(warnings[0].msg, /Failed to stop nscd: /);
        assert.match(warnings[0].msg, /nscd boom/);
    });

    test("logs a warning when sudo cannot be found", async () => {
        const originalContainer = process.env.UPTIME_KUMA_IS_CONTAINER;
        const originalPath = process.env.PATH;
        const originalWarn = log.warn;
        const warnings = [];

        // Empty PATH makes the shell unable to find `sudo`, which also fails
        process.env.PATH = "";
        process.env.UPTIME_KUMA_IS_CONTAINER = "1";
        log.warn = (module, msg) => warnings.push({ module, msg });

        try {
            await UptimeKumaServer.prototype.stopNSCDServices.call({});
        } finally {
            log.warn = originalWarn;
            process.env.PATH = originalPath;
            if (originalContainer === undefined) {
                delete process.env.UPTIME_KUMA_IS_CONTAINER;
            } else {
                process.env.UPTIME_KUMA_IS_CONTAINER = originalContainer;
            }
        }

        assert.strictEqual(warnings.length, 1);
        assert.match(warnings[0].msg, /Failed to stop nscd: /);
    });

    test("does nothing outside of a container", async () => {
        const originalContainer = process.env.UPTIME_KUMA_IS_CONTAINER;
        const originalWarn = log.warn;
        const warnings = [];

        delete process.env.UPTIME_KUMA_IS_CONTAINER;
        log.warn = (module, msg) => warnings.push({ module, msg });

        try {
            await UptimeKumaServer.prototype.stopNSCDServices.call({});
        } finally {
            log.warn = originalWarn;
            if (originalContainer !== undefined) {
                process.env.UPTIME_KUMA_IS_CONTAINER = originalContainer;
            }
        }

        assert.strictEqual(warnings.length, 0);
    });
});
