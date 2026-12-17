const { describe, test, mock } = require("node:test");
const assert = require("node:assert");
const { log } = require("../../../src/util");
const { generalSocketHandler } = require("../../../server/socket-handlers/general-socket-handler");

describe("generalSocketHandler getPushExample", () => {
    test("logs the error and still replies 'Not found' when the push example cannot be read", async () => {
        const handlers = {};
        const socket = {
            session: { user: {} },
            on: (event, handler) => {
                handlers[event] = handler;
            },
        };
        generalSocketHandler(socket, {});

        const warn = mock.method(log, "warn", () => {});
        try {
            const replies = [];
            // Valid language name, but no such directory exists -> readdir fails
            await handlers.getPushExample("swirl-no-such-language", (res) => replies.push(res));

            assert.deepStrictEqual(replies, [{ ok: false, msg: "Not found" }]);
            assert.strictEqual(warn.mock.callCount(), 1);
            const [module, message] = warn.mock.calls[0].arguments;
            assert.strictEqual(module, "getPushExample");
            assert.match(message, /swirl-no-such-language/);
            assert.match(message, /ENOENT/);
        } finally {
            warn.mock.restore();
        }
    });
});
