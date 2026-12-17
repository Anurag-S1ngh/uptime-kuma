const { describe, test, mock } = require("node:test");
const assert = require("node:assert");
const { axiosAbortSignal } = require("../../../server/util");
const { log } = require("../../../src/util");

describe("axiosAbortSignal", () => {
    test("logs a warning and returns null when no abort signal can be created", () => {
        const warn = mock.method(log, "warn", () => {});
        const originalController = globalThis.AbortController;
        mock.method(AbortSignal, "timeout", () => {
            throw new Error("timeout not supported");
        });
        globalThis.AbortController = function () {
            throw new Error("AbortController not supported");
        };

        try {
            assert.strictEqual(axiosAbortSignal(1000), null);
        } finally {
            globalThis.AbortController = originalController;
            mock.restoreAll();
        }

        assert.strictEqual(warn.mock.callCount(), 1);
        const args = warn.mock.calls[0].arguments;
        assert.strictEqual(args[0], "util");
        assert.match(args[1], /no timeout/);
        assert.match(args[2].message, /AbortController not supported/);
    });

    test("returns a signal and does not log when AbortSignal.timeout works", () => {
        const warn = mock.method(log, "warn", () => {});
        try {
            assert.ok(axiosAbortSignal(0) instanceof AbortSignal);
        } finally {
            mock.restoreAll();
        }
        assert.strictEqual(warn.mock.callCount(), 0);
    });

    test("falls back to AbortController without logging when AbortSignal.timeout throws", () => {
        const warn = mock.method(log, "warn", () => {});
        mock.method(AbortSignal, "timeout", () => {
            throw new Error("timeout not supported");
        });
        try {
            assert.ok(axiosAbortSignal(1000) instanceof AbortSignal);
        } finally {
            mock.restoreAll();
        }
        assert.strictEqual(warn.mock.callCount(), 0);
    });
});
