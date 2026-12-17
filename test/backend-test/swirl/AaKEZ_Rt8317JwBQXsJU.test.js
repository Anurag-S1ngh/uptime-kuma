const { describe, test, afterEach } = require("node:test");
const assert = require("node:assert");
const { log } = require("../../../src/util");
const { UptimeKumaServer } = require("../../../server/uptime-kuma-server");

const originals = {
    warn: log.warn,
    path: process.env.PATH,
    container: process.env.UPTIME_KUMA_IS_CONTAINER,
};

afterEach(() => {
    log.warn = originals.warn;
    process.env.PATH = originals.path;
    if (originals.container === undefined) {
        delete process.env.UPTIME_KUMA_IS_CONTAINER;
    } else {
        process.env.UPTIME_KUMA_IS_CONTAINER = originals.container;
    }
});

describe("UptimeKumaServer.startNSCDServices", () => {
    test("logs a warning with the error when nscd fails to start, without throwing", async () => {
        const warnings = [];
        log.warn = (module, msg) => warnings.push({ module, msg });
        process.env.UPTIME_KUMA_IS_CONTAINER = "1";
        // Make `sudo` unresolvable so the command fails offline and fast
        process.env.PATH = "/nonexistent-swirl-path";

        const server = Object.create(UptimeKumaServer.prototype);
        await server.startNSCDServices();

        assert.strictEqual(warnings.length, 1);
        assert.strictEqual(warnings[0].module, "services");
        assert.match(warnings[0].msg, /^Failed to start nscd: .+/);
    });
});
