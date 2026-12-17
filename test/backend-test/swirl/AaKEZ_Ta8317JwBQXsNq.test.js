const { describe, test } = require("node:test");
const assert = require("node:assert");
const { MonitorStats } = require("../../../server/monitor-stats");

describe("MonitorStats.refresh single flight", () => {
    test("concurrent callers share one failing scan and see its error", async () => {
        const originalCollect = MonitorStats.collect;
        let calls = 0;
        MonitorStats.collect = async () => {
            calls++;
            await new Promise((resolve) => setImmediate(resolve));
            throw new Error("scan failed");
        };

        try {
            const first = MonitorStats.refresh([1]);
            const second = MonitorStats.refresh([1]);
            const results = await Promise.allSettled([first, second]);

            assert.strictEqual(calls, 1);
            for (const result of results) {
                assert.strictEqual(result.status, "rejected");
                assert.match(result.reason.message, /scan failed/);
            }
            assert.strictEqual(MonitorStats.refreshPromise, null);
        } finally {
            MonitorStats.collect = originalCollect;
            MonitorStats.refreshPromise = null;
        }
    });
});
