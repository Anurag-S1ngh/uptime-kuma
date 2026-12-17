const { describe, test } = require("node:test");
const assert = require("node:assert");
const { axiosAbortSignal } = require("../../../server/util");
const { log } = require("../../../src/util");

describe("axiosAbortSignal()", () => {
    test("logs the error and falls back to AbortController when AbortSignal.timeout throws", () => {
        const originalTimeout = AbortSignal.timeout;
        const originalDebug = log.debug;
        const calls = [];

        AbortSignal.timeout = () => {
            throw new Error("timeout unsupported");
        };
        log.debug = (module, ...msg) => calls.push([module, ...msg]);

        try {
            const signal = axiosAbortSignal(1000);
            assert.ok(signal instanceof AbortSignal);
            assert.ok(
                calls.some(([module, msg]) => module === "util" && String(msg).includes("timeout unsupported")),
                "the swallowed error should be logged"
            );
        } finally {
            AbortSignal.timeout = originalTimeout;
            log.debug = originalDebug;
        }
    });
});
