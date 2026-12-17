process.env.UPTIME_KUMA_HIDE_LOG = ["info_db", "info_server", "info_monitor", "warn_monitor", "debug"].join(",");

const { describe, test } = require("node:test");
const assert = require("node:assert");
const { R } = require("redbean-node");
const Monitor = require("../../../server/model/monitor");
const { log } = require("../../../src/util");

describe("Monitor.updateTlsInfo", () => {
    test("logs a warning instead of silently swallowing a failed sent_history reset", async () => {
        const originalFindOne = R.findOne;
        const originalStore = R.store;
        const originalWarn = log.warn;

        const warnings = [];
        let stored = null;

        // Existing bean with unparsable info_json forces the catch block
        R.findOne = async () => ({ monitor_id: 1, info_json: "{not valid json" });
        R.store = async (bean) => {
            stored = bean;
        };
        log.warn = (module, ...msg) => {
            warnings.push({ module, msg: msg.join(" ") });
        };

        try {
            const result = { valid: true, certInfo: { fingerprint256: "abc" } };
            const returned = await Monitor.prototype.updateTlsInfo.call({ id: 1 }, result);

            // Behaviour is unchanged: the certificate info is still stored and returned
            assert.strictEqual(returned, result);
            assert.strictEqual(stored.info_json, JSON.stringify(result));

            // The swallowed error is now logged
            assert.strictEqual(warnings.length, 1);
            assert.strictEqual(warnings[0].module, "monitor");
            assert.match(warnings[0].msg, /sent_history/);
            assert.match(warnings[0].msg, /monitor 1/);
        } finally {
            R.findOne = originalFindOne;
            R.store = originalStore;
            log.warn = originalWarn;
        }
    });
});
