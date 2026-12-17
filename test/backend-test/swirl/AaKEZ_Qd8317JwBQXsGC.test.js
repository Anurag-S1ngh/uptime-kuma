const { describe, test } = require("node:test");
const assert = require("node:assert");
const { R } = require("redbean-node");
const { log } = require("../../../src/util");
const Monitor = require("../../../server/model/monitor");

describe("Monitor.updateTlsInfo", () => {
    test("logs a warning when resetting sent_history fails and still stores the new TLS info", async () => {
        const originals = {
            findOne: R.findOne,
            exec: R.exec,
            store: R.store,
            warn: log.warn,
        };

        const warnings = [];
        const stored = [];

        R.findOne = async () => ({
            info_json: JSON.stringify({ certInfo: { fingerprint256: "old" } }),
        });
        R.exec = async () => {
            throw new Error("db exploded");
        };
        R.store = async (bean) => {
            stored.push(bean);
        };
        log.warn = (module, msg) => {
            warnings.push({ module, msg });
        };

        try {
            // Bean construction needs a DB; updateTlsInfo only reads `this.id`
            const monitor = { id: 42 };
            const result = { certInfo: { fingerprint256: "new" } };

            const returned = await Monitor.prototype.updateTlsInfo.call(monitor, result);

            assert.strictEqual(returned, result);
            assert.strictEqual(stored.length, 1);
            assert.strictEqual(stored[0].info_json, JSON.stringify(result));
            assert.strictEqual(warnings.length, 1);
            assert.strictEqual(warnings[0].module, "monitor");
            assert.match(warnings[0].msg, /db exploded/);
            assert.match(warnings[0].msg, /42/);
        } finally {
            R.findOne = originals.findOne;
            R.exec = originals.exec;
            R.store = originals.store;
            log.warn = originals.warn;
        }
    });
});
