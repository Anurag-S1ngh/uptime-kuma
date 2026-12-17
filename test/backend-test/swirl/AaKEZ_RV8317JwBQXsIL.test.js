const { describe, test } = require("node:test");
const assert = require("node:assert");
const cp = require("child_process");
const { probe } = require("../../../server/modules/ping/lib/ping-promise");

describe("ping-promise probe error handling", () => {
    test("synchronous failure inside _probe surfaces as a rejection", async () => {
        let result;
        assert.doesNotThrow(() => {
            result = probe(undefined);
        });
        assert.ok(result instanceof Promise);
        await assert.rejects(result, TypeError);
    });

    test("spawn failure is rejected to the caller", async () => {
        const original = cp.spawn;
        cp.spawn = () => {
            throw new Error("spawn failed");
        };
        try {
            await assert.rejects(probe("127.0.0.1"), /spawn failed/);
        } finally {
            cp.spawn = original;
        }
    });
});
