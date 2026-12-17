const { describe, test } = require("node:test");
const assert = require("node:assert");

const { log } = require("../../../src/util");
const { generalSocketHandler } = require("../../../server/socket-handlers/general-socket-handler");

describe("generalSocketHandler getPushExample", () => {
    test("logs a warning when the push example cannot be read", async () => {
        const handlers = {};
        const socket = {
            session: {},
            on: (event, handler) => {
                handlers[event] = handler;
            },
        };
        generalSocketHandler(socket, {});

        const warnings = [];
        const originalWarn = log.warn;
        log.warn = (module, msg) => warnings.push({ module, msg });

        try {
            let result;
            // Valid language name, but no such directory exists -> readdir fails
            await handlers.getPushExample("no-such-language", (res) => {
                result = res;
            });

            // Behaviour is unchanged: caller still gets "Not found"
            assert.deepStrictEqual(result, { ok: false, msg: "Not found" });

            // But the error is no longer swallowed silently
            assert.strictEqual(warnings.length, 1);
            assert.strictEqual(warnings[0].module, "getPushExample");
            assert.match(warnings[0].msg, /no-such-language/);
            assert.match(warnings[0].msg, /ENOENT/);
        } finally {
            log.warn = originalWarn;
        }
    });
});
