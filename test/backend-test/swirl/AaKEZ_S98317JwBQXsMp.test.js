const { describe, test } = require("node:test");
const assert = require("node:assert");
const childProcess = require("child_process");
const { log } = require("../../../src/util");
const Database = require("../../../server/database");

describe("Database.getCurrentGitBranch()", () => {
    test("logs a warning and returns an empty string when git fails", () => {
        const originalExecSync = childProcess.execSync;
        const originalWarn = log.warn;
        const warnings = [];

        childProcess.execSync = () => {
            throw new Error("git not available");
        };
        log.warn = (...args) => {
            warnings.push(args);
        };

        try {
            assert.strictEqual(Database.getCurrentGitBranch(), "");
        } finally {
            childProcess.execSync = originalExecSync;
            log.warn = originalWarn;
        }

        assert.strictEqual(warnings.length, 1);
        assert.strictEqual(warnings[0][0], "db");
        assert.match(warnings[0][1], /git not available/);
    });
});
