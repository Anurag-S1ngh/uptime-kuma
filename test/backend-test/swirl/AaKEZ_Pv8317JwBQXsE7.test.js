const { describe, test } = require("node:test");
const assert = require("node:assert");
const { Relay, nip19, generateSecretKey, getPublicKey } = require("nostr-tools");
const { log } = require("../../../src/util");
const Nostr = require("../../../server/notification-providers/nostr");

describe("Nostr notification provider", () => {
    test("logs the initial publish failure instead of swallowing it, then continues", async (t) => {
        const provider = new Nostr();
        const senderKey = generateSecretKey();
        const recipientKey = generateSecretKey();
        const sender = nip19.nsecEncode(senderKey);
        const recipient = nip19.npubEncode(getPublicKey(recipientKey));
        const debugMock = t.mock.method(log, "debug", () => {});

        let publishCalls = 0;
        let authCalls = 0;
        let closed = false;
        const fakeRelay = {
            challenge: "challenge",
            publish: async () => {
                publishCalls++;
                if (publishCalls === 1) {
                    throw new Error("auth-required");
                }
            },
            auth: async () => {
                authCalls++;
            },
            close: () => {
                closed = true;
            },
        };
        t.mock.method(Relay, "connect", async () => fakeRelay);

        const result = await provider.send(
            { sender, recipients: recipient, relays: "wss://relay.example" },
            "hello"
        );

        assert.strictEqual(result, "1/1 relays connected.");
        assert.strictEqual(authCalls, 1);
        assert.strictEqual(publishCalls, 2);
        assert.ok(closed);
        const call = debugMock.mock.calls.find((c) => c.arguments[0] === "notification");
        assert.ok(call, "expected log.debug to be called");
        assert.match(call.arguments[1], /auth-required/);
    });
});
