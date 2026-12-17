const { describe, test } = require("node:test");
const assert = require("node:assert");
const axios = require("axios");
const Fluxer = require("../../../server/notification-providers/fluxer");
const { log } = require("../../../src/util");

describe("Fluxer avatar check failure", () => {
    test("logs the swallowed error and still sends the message", async () => {
        const originalGet = axios.get;
        const originalPost = axios.post;
        const originalWarn = log.warn;
        const warnings = [];
        const posts = [];

        axios.get = async () => {
            throw new Error("avatar lookup boom");
        };
        axios.post = async (url, data) => {
            posts.push({ url, data });
            return { data: {} };
        };
        log.warn = (module, ...msg) => {
            warnings.push({ module, msg: msg.join(" ") });
        };

        try {
            const result = await new Fluxer().send(
                { fluxerWebhookUrl: "https://example.invalid/webhook" },
                "hello"
            );

            assert.strictEqual(result, "Sent Successfully.");
            assert.strictEqual(posts.length, 1);
            assert.strictEqual(posts[0].data.avatar_url, undefined);
            assert.strictEqual(warnings.length, 1);
            assert.strictEqual(warnings[0].module, "notification");
            assert.match(warnings[0].msg, /avatar lookup boom/);
        } finally {
            axios.get = originalGet;
            axios.post = originalPost;
            log.warn = originalWarn;
        }
    });
});
