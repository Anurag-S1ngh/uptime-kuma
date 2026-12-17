process.env.UPTIME_KUMA_HIDE_LOG = ["info_db", "info_server"].join(",");

const { describe, test, mock } = require("node:test");
const assert = require("node:assert");
const DomainExpiry = require("../../../server/model/domain_expiry");
const { Settings } = require("../../../server/settings");
const { log } = require("../../../src/util");

describe("Domain expiry RDAP offline data fallback", () => {
    test("logs the error and falls back to hardcoded data when stored data cannot be loaded", async () => {
        const originalFetch = globalThis.fetch;
        globalThis.fetch = async () => {
            throw new Error("network down");
        };
        const settingsGet = mock.method(Settings, "get", async () => {
            throw new Error("stored data unavailable");
        });
        const warn = mock.method(log, "warn", () => {});

        try {
            // Triggers getRdapDnsData -> fetch fails -> getOfflineRdapDnsData -> Settings.get fails
            const result = await DomainExpiry.checkSupport({
                type: "http",
                url: "https://example.com",
            });

            // Behaviour is unchanged: hardcoded data is still used
            assert.strictEqual(result.tld, "com");

            // The swallowed error is now logged
            const messages = warn.mock.calls.map((c) => c.arguments.join(" "));
            assert.ok(
                messages.some((m) => m.includes("rdap") && m.includes("stored data unavailable")),
                `expected a warning containing the error, got: ${JSON.stringify(messages)}`
            );
        } finally {
            warn.mock.restore();
            settingsGet.mock.restore();
            globalThis.fetch = originalFetch;
        }
    });
});
