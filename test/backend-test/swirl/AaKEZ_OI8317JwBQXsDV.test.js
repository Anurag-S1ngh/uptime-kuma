const { describe, test, mock } = require("node:test");
const assert = require("node:assert");
const axios = require("axios");
const { log } = require("../../../src/util");
const { Settings } = require("../../../server/settings");
const checkVersion = require("../../../server/check-version");

describe("update checker", () => {
    test("logs a warning with the error when the version check fails", async () => {
        const failure = new Error("network down");

        mock.method(Settings, "get", async (key) => (key === "checkUpdate" ? true : false));
        mock.method(axios, "get", async () => {
            throw failure;
        });
        // Avoid leaving a real 48h interval running
        mock.method(global, "setInterval", () => 0);
        mock.method(global, "clearInterval", () => {});

        const warned = new Promise((resolve) => {
            mock.method(log, "warn", (module, ...msg) => resolve({ module, msg }));
        });

        try {
            checkVersion.startInterval();
            const { module, msg } = await warned;

            assert.strictEqual(module, "update-checker");
            assert.ok(msg.join(" ").includes("network down"), "warning should include the error message");
            assert.strictEqual(checkVersion.latestVersion, null);
        } finally {
            mock.restoreAll();
        }
    });
});
