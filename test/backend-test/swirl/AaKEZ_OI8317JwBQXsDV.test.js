const { describe, test, mock } = require("node:test");
const assert = require("node:assert");
const axios = require("axios");
const { log } = require("../../../src/util");
const { Settings } = require("../../../server/settings");
const checkVersion = require("../../../server/check-version");

describe("check-version update checker", () => {
    test("logs the error when retrieving the latest version fails", async () => {
        // Serve settings from the cache so no database is needed
        Settings.cacheCleaner = true;
        Settings.cacheList = {
            checkUpdate: { value: true, timestamp: Date.now() },
            checkBeta: { value: false, timestamp: Date.now() },
        };

        const warnMock = mock.method(log, "warn", () => {});
        mock.method(log, "debug", () => {});
        mock.method(axios, "get", async () => {
            throw new Error("network down");
        });
        // Avoid leaving a real 48h timer behind
        mock.method(global, "setInterval", () => 0);

        try {
            checkVersion.startInterval();

            for (let i = 0; i < 50 && warnMock.mock.callCount() === 0; i++) {
                await new Promise((resolve) => setImmediate(resolve));
            }

            assert.strictEqual(warnMock.mock.callCount(), 1);
            const args = warnMock.mock.calls[0].arguments;
            assert.strictEqual(args[0], "update-checker");
            assert.match(args[1], /Failed to check for new versions/);
            assert.match(args[1], /network down/);
            assert.strictEqual(checkVersion.latestVersion, null);
        } finally {
            mock.restoreAll();
            Settings.cacheList = {};
        }
    });
});
