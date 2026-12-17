const { describe, test, mock } = require("node:test");
const assert = require("node:assert");
const { log } = require("../../../src/util");
const Whatsapp360messenger = require("../../../server/notification-providers/360messenger");

describe("360messenger applyTemplate", () => {
    test("logs a warning and falls back to the original message when template parsing fails", () => {
        const warn = mock.method(log, "warn", () => {});
        try {
            const provider = new Whatsapp360messenger();
            // A non-string template makes template.replace() throw
            const result = provider.applyTemplate(12345, "original message", null, null);

            assert.strictEqual(result, "original message");
            assert.strictEqual(warn.mock.callCount(), 1);
            const args = warn.mock.calls[0].arguments;
            assert.strictEqual(args[0], "notification");
            assert.match(args[1], /360messenger template parsing failed/);
        } finally {
            warn.mock.restore();
        }
    });

    test("does not log when the template is valid", () => {
        const warn = mock.method(log, "warn", () => {});
        try {
            const provider = new Whatsapp360messenger();
            const result = provider.applyTemplate("Hello {{ msg }}", "world", null, null);

            assert.strictEqual(result, "Hello world");
            assert.strictEqual(warn.mock.callCount(), 0);
        } finally {
            warn.mock.restore();
        }
    });
});
