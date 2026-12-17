const { describe, test } = require("node:test");
const assert = require("node:assert");
const axios = require("axios");
const { log } = require("../../../src/util");
const Fluxer = require("../../../server/notification-providers/fluxer");

describe("Fluxer avatar check failure", () => {
    test("logs a warning and still sends the notification", async () => {
        const originalGet = axios.get;
        const originalPost = axios.post;
        const originalWarn = log.warn;
        const warnings = [];
        const posts = [];

        axios.get = async () => {
            throw new Error("avatar lookup failed");
        };
        axios.post = async (url, data) => {
            posts.push(data);
            return { data: {} };
        };
        log.warn = (module, message) => {
            warnings.push({ module, message });
        };

        try {
            const provider = new Fluxer();
            const result = await provider.send(
                { fluxerWebhookUrl: "https://example.invalid/webhook" },
                "hello"
            );

            assert.strictEqual(result, "Sent Successfully.");
            assert.strictEqual(posts.length, 1);
            // Behaviour unchanged: assumes the webhook has an avatar, so no avatar_url is forced
            assert.strictEqual(posts[0].avatar_url, undefined);
            assert.strictEqual(warnings.length, 1);
            assert.strictEqual(warnings[0].module, "fluxer");
            assert.match(warnings[0].message, /avatar lookup failed/);
        } finally {
            axios.get = originalGet;
            axios.post = originalPost;
            log.warn = originalWarn;
        }
    });
});
