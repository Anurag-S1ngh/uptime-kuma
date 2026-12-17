const { describe, test, mock } = require("node:test");
const assert = require("node:assert");
const { R } = require("redbean-node");
const { log } = require("../../../src/util");
const { GlobalpingMonitorType } = require("../../../server/monitor-types/globalping");

describe("GlobalpingMonitorType.handleTLSInfo swallowed error", () => {
    test("logs a warning when the previous TLS info cannot be parsed, and still stores the new info", async () => {
        const monitorType = new GlobalpingMonitorType("test-agent/1.0");
        const bean = { monitor_id: 42, info_json: "{not valid json" };

        const findOne = mock.method(R, "findOne", async () => bean);
        const store = mock.method(R, "store", async () => {});
        const warn = mock.method(log, "warn", () => {});

        try {
            const monitor = { id: 42, ignoreTls: true };
            const tlsInfo = {
                authorized: true,
                expiresAt: "2030-01-01T00:00:00.000Z",
                fingerprint256: "AA:BB",
                subject: {},
                issuer: {},
            };

            await monitorType.handleTLSInfo(monitor, "HTTPS", { city: "x" }, tlsInfo);

            assert.strictEqual(warn.mock.callCount(), 1);
            const [module, msg] = warn.mock.calls[0].arguments;
            assert.strictEqual(module, "monitor");
            assert.match(msg, /monitor 42/);
            assert.strictEqual(store.mock.callCount(), 1);
            assert.strictEqual(JSON.parse(bean.info_json).certInfo.fingerprint256, "AA:BB");
        } finally {
            findOne.mock.restore();
            store.mock.restore();
            warn.mock.restore();
        }
    });
});
