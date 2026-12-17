const { describe, test } = require("node:test");
const assert = require("node:assert");

const { axiosAbortSignal } = require("../../../server/util");
const { log } = require("../../../src/util");

describe("axiosAbortSignal fallback logging", () => {
    test("logs the error when AbortSignal.timeout throws and falls back to AbortController", () => {
        const originalTimeout = AbortSignal.timeout;
        const originalDebug = log.debug;
        const calls = [];

        AbortSignal.timeout = () => {
            throw new Error("timeout unsupported");
        };
        log.debug = (...args) => {
            calls.push(args);
        };

        try {
            const signal = axiosAbortSignal(1000);
            assert.ok(signal instanceof AbortSignal);
            assert.strictEqual(signal.aborted, false);
        } finally {
            AbortSignal.timeout = originalTimeout;
            log.debug = originalDebug;
        }

        assert.strictEqual(calls.length, 1);
        assert.strictEqual(calls[0][0], "axios");
        assert.match(calls[0][1], /timeout unsupported/);
    });

    test("logs a non-Error value thrown by AbortSignal.timeout", () => {
        const originalTimeout = AbortSignal.timeout;
        const originalDebug = log.debug;
        const calls = [];

        AbortSignal.timeout = () => {
            throw "plain string failure";
        };
        log.debug = (...args) => {
            calls.push(args);
        };

        try {
            const signal = axiosAbortSignal(0);
            assert.ok(signal instanceof AbortSignal);
        } finally {
            AbortSignal.timeout = originalTimeout;
            log.debug = originalDebug;
        }

        assert.strictEqual(calls.length, 1);
        assert.match(calls[0][1], /plain string failure/);
    });

    test("returns null when both AbortSignal.timeout and AbortController are unavailable", () => {
        const originalTimeout = AbortSignal.timeout;
        const originalDebug = log.debug;
        const originalController = globalThis.AbortController;
        const calls = [];

        AbortSignal.timeout = () => {
            throw new Error("timeout unsupported");
        };
        globalThis.AbortController = function () {
            throw new Error("controller unsupported");
        };
        log.debug = (...args) => {
            calls.push(args);
        };

        try {
            assert.strictEqual(axiosAbortSignal(1000), null);
        } finally {
            AbortSignal.timeout = originalTimeout;
            globalThis.AbortController = originalController;
            log.debug = originalDebug;
        }

        assert.strictEqual(calls.length, 1);
    });
});
