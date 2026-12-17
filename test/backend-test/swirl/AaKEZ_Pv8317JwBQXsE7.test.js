const { describe, test, afterEach, mock } = require("node:test");
const assert = require("node:assert");
const { Relay, generateSecretKey, getPublicKey } = require("nostr-tools");

const Nostr = require("../../../server/notification-providers/nostr");
const { log } = require("../../../src/util");

describe("Nostr notification provider: initial publish failure", () => {
    afterEach(() => mock.restoreAll());

    test("logs the swallowed error when the first publish fails and no auth challenge exists", async () => {
        const provider = new Nostr();
        const senderKey = generateSecretKey();
        const recipientPubKey = getPublicKey(generateSecretKey());
        mock.method(provider, "getPrivateKey", async () => senderKey);
        mock.method(provider, "getPublicKeys", async () => [recipientPubKey]);
        const warn = mock.method(log, "warn", () => {});

        let publishCalls = 0;
        const fakeRelay = {
            challenge: undefined,
            publish: async () => {
                publishCalls++;
                if (publishCalls === 1) {
                    throw new Error("boom-first-publish");
                }
            },
            close: () => {},
        };
        mock.method(Relay, "connect", async () => fakeRelay);

        const result = await provider.send({ sender: "s", recipients: "r", relays: "wss://relay.example" }, "hello");

        // Behaviour is unchanged: the event is retried and the send succeeds
        assert.strictEqual(result, "1/1 relays connected.");
        assert.strictEqual(publishCalls, 2);

        // The error is no longer silent
        assert.strictEqual(warn.mock.callCount(), 1);
        const [moduleName, message] = warn.mock.calls[0].arguments;
        assert.strictEqual(moduleName, "nostr");
        assert.match(message, /boom-first-publish/);
    });
});
