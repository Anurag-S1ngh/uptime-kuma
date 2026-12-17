process.env.UPTIME_KUMA_HIDE_LOG = ["info_db", "info_server"].join(",");

const { describe, test, mock } = require("node:test");
const assert = require("node:assert");
const DomainExpiry = require("../../../server/model/domain_expiry");
const { Settings } = require("../../../server/settings");
const { log } = require("../../../src/util");

describe("Domain Expiry offline RDAP data fallback", () => {
    test("logs the error when stored RDAP data cannot be loaded and falls back to bundled data", async () => {
        const warn = mock.method(log, "warn", () => {});
        const info = mock.method(log, "info", () => {});
        const settingsGet = mock.method(Settings, "get", async () => {
            throw new Error("stored data unavailable");
        });
        const originalFetch = globalThis.fetch;
        globalThis.fetch = async () => {
            throw new Error("offline");
        };

        try {
            // Behaviour is unchanged: the fallback still resolves without throwing
            const result = await DomainExpiry.prototype.getExpiryDate.call({ domain: "example.com" });
            assert.strictEqual(result, null);

            const logged = warn.mock.calls.some(
                (call) =>
                    call.arguments[0] === "rdap" &&
                    String(call.arguments[1]).includes("stored data unavailable")
            );
            assert.ok(logged, "the swallowed error should be logged");
        } finally {
            globalThis.fetch = originalFetch;
            settingsGet.mock.restore();
            info.mock.restore();
            warn.mock.restore();
        }
    });
});
