const { describe, test } = require("node:test");
const assert = require("node:assert");
const { R } = require("redbean-node");
const StatusPage = require("../../../server/model/status_page");
const { log } = require("../../../src/util");

describe("StatusPage.getMaintenanceList", () => {
    test("logs a warning and returns an empty list when the query fails", async () => {
        const originalGetCol = R.getCol;
        const originalWarn = log.warn;
        const warnings = [];

        R.getCol = async () => {
            throw new Error("db failure");
        };
        log.warn = (module, msg) => {
            warnings.push({ module, msg });
        };

        try {
            const result = await StatusPage.getMaintenanceList(42);
            assert.deepStrictEqual(result, []);
            assert.strictEqual(warnings.length, 1);
            assert.strictEqual(warnings[0].module, "status-page");
            assert.match(warnings[0].msg, /42/);
            assert.match(warnings[0].msg, /db failure/);
        } finally {
            R.getCol = originalGetCol;
            log.warn = originalWarn;
        }
    });
});
