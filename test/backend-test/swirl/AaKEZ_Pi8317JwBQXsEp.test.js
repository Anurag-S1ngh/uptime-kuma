const { describe, test, afterEach, mock } = require("node:test");
const assert = require("node:assert");
const axios = require("axios");

const Discord = require("../../../server/notification-providers/discord");
const { log } = require("../../../src/util");

describe("Discord notification provider avatar check", () => {
    afterEach(() => mock.restoreAll());

    test("logs a warning when the webhook avatar lookup fails and still sends", async () => {
        const warnings = [];
        mock.method(log, "warn", (...args) => warnings.push(args));
        mock.method(axios, "get", async () => {
            throw new Error("avatar lookup failed");
        });
        const posts = [];
        mock.method(axios, "post", async (url, data) => {
            posts.push(data);
            return { status: 204, data: "" };
        });

        const result = await new Discord().send(
            { discordWebhookUrl: "https://discord.com/api/webhooks/1/token" },
            "hello"
        );

        assert.strictEqual(result, "Sent Successfully.");
        assert.strictEqual(posts.length, 1);
        // Assumed to have an avatar, so no default avatar is forced
        assert.strictEqual(posts[0].avatar_url, undefined);
        assert.strictEqual(warnings.length, 1);
        assert.ok(warnings[0].join(" ").includes("avatar lookup failed"));
    });
});
