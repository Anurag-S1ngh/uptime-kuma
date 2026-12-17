const { describe, test } = require("node:test");
const assert = require("node:assert");
const { R } = require("redbean-node");
const { log } = require("../../../src/util");
const Monitor = require("../../../server/model/monitor");
const DomainExpiry = require("../../../server/model/domain_expiry");

describe("Monitor.sendDomainInfo", () => {
    test("logs the error instead of swallowing it silently, and does not throw", async () => {
        const originalFindOne = R.findOne;
        const originalCheckSupport = DomainExpiry.checkSupport;
        const originalDebug = log.debug;
        const logged = [];

        R.findOne = async () => ({ id: 1 });
        DomainExpiry.checkSupport = async () => {
            throw new Error("unsupported TLD");
        };
        log.debug = (module, msg) => logged.push({ module, msg });

        try {
            let emitted = false;
            const io = {
                to: () => ({
                    emit: () => {
                        emitted = true;
                    },
                }),
            };
            await Monitor.sendDomainInfo(io, 1);

            assert.strictEqual(emitted, false);
            assert.strictEqual(logged.length, 1);
            assert.strictEqual(logged[0].module, "monitor");
            assert.match(logged[0].msg, /unsupported TLD/);
        } finally {
            R.findOne = originalFindOne;
            DomainExpiry.checkSupport = originalCheckSupport;
            log.debug = originalDebug;
        }
    });
});
