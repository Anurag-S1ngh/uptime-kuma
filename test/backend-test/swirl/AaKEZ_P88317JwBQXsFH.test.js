const { describe, test } = require("node:test");
const assert = require("node:assert");
const { log } = require("../../../src/util");
const Whatsapp360messenger = require("../../../server/notification-providers/360messenger");

describe("360messenger applyTemplate", () => {
    test("logs a warning and falls back to the original message when template handling fails", (t) => {
        const warn = t.mock.method(log, "warn", () => {});
        const provider = new Whatsapp360messenger();

        // A non-string template makes template.replace() throw a TypeError
        const result = provider.applyTemplate(null, "original message", { name: "x" }, {});

        assert.strictEqual(result, "original message");
        assert.strictEqual(warn.mock.callCount(), 1);
        const args = warn.mock.calls[0].arguments;
        assert.strictEqual(args[0], "notification");
        assert.match(args[1], /template parsing failed/);
    });
});
