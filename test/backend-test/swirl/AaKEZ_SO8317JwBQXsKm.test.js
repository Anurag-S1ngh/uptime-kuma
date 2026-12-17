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
});
