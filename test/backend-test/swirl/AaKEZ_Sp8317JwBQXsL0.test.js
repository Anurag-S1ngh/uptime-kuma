const { describe, test, mock, afterEach } = require("node:test");
const assert = require("node:assert");
const { R } = require("redbean-node");
const { log } = require("../../../src/util");
const { Settings } = require("../../../server/settings");

describe("Settings.get with a non-JSON value", () => {
    afterEach(() => {
        mock.restoreAll();
        Settings.cacheList = {};
        clearInterval(Settings.cacheCleaner);
        Settings.cacheCleaner = null;
    });

    test("returns the raw value and logs the parse error", async () => {
        mock.method(R, "getCell", async () => "not-json{");
        const debug = mock.method(log, "debug", () => {});

        const value = await Settings.get("swirlTestKey");

        assert.strictEqual(value, "not-json{");
        assert.strictEqual(debug.mock.callCount(), 1);
        const [module, message] = debug.mock.calls[0].arguments;
        assert.strictEqual(module, "settings");
        assert.match(message, /swirlTestKey/);
        assert.match(message, /JSON/);
    });
});
