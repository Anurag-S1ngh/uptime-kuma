const { describe, test, mock } = require("node:test");
const assert = require("node:assert");
const { commandExists } = require("../../../server/util");
const { log } = require("../../../src/util");

describe("commandExists()", () => {
    test("logs the failure and returns false when the command does not exist", async () => {
        const debugMock = mock.method(log, "debug", () => {});
        try {
            const result = await commandExists("swirl-definitely-not-a-real-command-xyz");

            assert.strictEqual(result, false);
            assert.strictEqual(debugMock.mock.callCount(), 1);
            const args = debugMock.mock.calls[0].arguments;
            assert.strictEqual(args[0], "util");
            assert.match(args[1], /swirl-definitely-not-a-real-command-xyz/);
        } finally {
            debugMock.mock.restore();
        }
    });

    test("returns true and does not log when the command exists", async () => {
        const debugMock = mock.method(log, "debug", () => {});
        try {
            assert.strictEqual(await commandExists("node"), true);
            assert.strictEqual(debugMock.mock.callCount(), 0);
        } finally {
            debugMock.mock.restore();
        }
    });
});
