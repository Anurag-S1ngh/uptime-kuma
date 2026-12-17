const { describe, test, mock, afterEach } = require("node:test");
const assert = require("node:assert");
const { R } = require("redbean-node");
const { log } = require("../../../src/util");
const { Settings } = require("../../../server/settings");

describe("Settings.get with a non-JSON stored value", () => {
    afterEach(() => {
        mock.restoreAll();
        if (Settings.cacheCleaner) {
            clearInterval(Settings.cacheCleaner);
            Settings.cacheCleaner = null;
        }
        Settings.cacheList = {};
    });

    test("returns the raw value and logs the parse error", async () => {
        mock.method(R, "getCell", async () => "not-json{");
        const debugMock = mock.method(log, "debug", () => {});

        const value = await Settings.get("swirlTestKey");

        assert.strictEqual(value, "not-json{");
        assert.strictEqual(debugMock.mock.callCount(), 1);
        const args = debugMock.mock.calls[0].arguments;
        assert.strictEqual(args[0], "settings");
        assert.match(args[1], /swirlTestKey/);
    });
});
