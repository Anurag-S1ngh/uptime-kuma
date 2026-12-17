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
        const debugCalls = [];
        let emitted = false;

        R.findOne = async () => ({ id: 1, type: "http", url: "https://example.com" });
        DomainExpiry.checkSupport = async () => {
            throw new Error("rdap lookup failed");
        };
        log.debug = (module, msg) => {
            debugCalls.push({ module, msg });
        };

        const io = {
            to: () => ({
                emit: () => {
                    emitted = true;
                },
            }),
        };

        try {
            await assert.doesNotReject(Monitor.sendDomainInfo(io, 1));
        } finally {
            R.findOne = originalFindOne;
            DomainExpiry.checkSupport = originalCheckSupport;
            log.debug = originalDebug;
        }

        assert.strictEqual(emitted, false);
        const entry = debugCalls.find((c) => c.module === "monitor" && c.msg.includes("rdap lookup failed"));
        assert.ok(entry, "expected the swallowed error to be logged");
    });
});
