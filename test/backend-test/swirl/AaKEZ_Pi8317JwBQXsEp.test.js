const { describe, test, beforeEach, afterEach, mock } = require("node:test");
const assert = require("node:assert");
const axios = require("axios");

const Discord = require("../../../server/notification-providers/discord");
const { log } = require("../../../src/util");

describe("Discord notification provider avatar check", () => {
    let provider;
    let post;
    let warn;

    beforeEach(() => {
        mock.method(axios, "get", async () => {
            throw new Error("avatar lookup failed");
        });
        post = mock.method(axios, "post", async () => ({ status: 204 }));
        warn = mock.method(log, "warn", () => {});
        provider = new Discord();
        mock.method(provider, "getAxiosConfigWithProxy", (config) => ({ ...config, proxy: false }));
    });

    afterEach(() => mock.restoreAll());

    test("logs the failed avatar lookup and still sends the message", async () => {
        const result = await provider.send(
            { discordWebhookUrl: "https://discord.com/api/webhooks/1/token" },
            "Test message"
        );

        assert.strictEqual(result, "Sent Successfully.");
        assert.strictEqual(post.mock.callCount(), 1);
        // Webhook is assumed to have an avatar, so no default avatar is forced
        assert.strictEqual(post.mock.calls[0].arguments[1].avatar_url, undefined);
        assert.strictEqual(warn.mock.callCount(), 1);
        const [module, message] = warn.mock.calls[0].arguments;
        assert.strictEqual(module, "discord");
        assert.match(message, /avatar lookup failed/);
    });
});
