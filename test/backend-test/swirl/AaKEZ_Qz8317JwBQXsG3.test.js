const { describe, test } = require("node:test");
const assert = require("node:assert");
const { R } = require("redbean-node");
const { log } = require("../../../src/util");
const { GlobalpingMonitorType } = require("../../../server/monitor-types/globalping");

describe("Globalping handleTLSInfo", () => {
    test("logs a warning when the previous TLS info cannot be parsed", async () => {
        const originalFindOne = R.findOne;
        const originalStore = R.store;
        const originalWarn = log.warn;
        const warnings = [];
        let stored = null;

        R.findOne = async () => ({ monitor_id: 1, info_json: "{not valid json" });
        R.store = async (bean) => {
            stored = bean;
        };
        log.warn = (module, msg) => {
            warnings.push({ module, msg });
        };

        try {
            const monitorType = new GlobalpingMonitorType();
            const tlsInfo = {
                authorized: true,
                subject: {},
                issuer: {},
                expiresAt: "2030-01-01T00:00:00Z",
                fingerprint256: "AA:BB",
            };

            await monitorType.handleTLSInfo({ id: 1, ignoreTls: false }, "HTTPS", {}, tlsInfo);

            assert.strictEqual(warnings.length, 1);
            assert.strictEqual(warnings[0].module, "monitor");
            assert.match(warnings[0].msg, /Failed to compare previous TLS info for monitor 1/);
            // Behaviour is unchanged: the new TLS info is still stored
            assert.ok(stored);
            assert.strictEqual(JSON.parse(stored.info_json).certInfo.fingerprint256, "AA:BB");
        } finally {
            R.findOne = originalFindOne;
            R.store = originalStore;
            log.warn = originalWarn;
        }
    });
});
