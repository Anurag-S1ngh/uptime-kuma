const { describe, test } = require("node:test");
const assert = require("node:assert");
const pingPromise = require("../../../server/modules/ping/lib/ping-promise");

describe("ping-promise probe error handling", () => {
    test("returns a promise that rejects when _probe throws synchronously", async () => {
        // A non-string address makes _probe throw before it creates its promise
        let result;
        assert.doesNotThrow(() => {
            result = pingPromise.probe(undefined);
        });
        assert.ok(result instanceof Promise);
        await assert.rejects(result, TypeError);
    });

    test("rejects when the ping program cannot be executed", async () => {
        const cp = require("child_process");
        const originalSpawn = cp.spawn;
        const spawnError = new Error("spawn failed");
        cp.spawn = () => {
            throw spawnError;
        };
        try {
            await assert.rejects(pingPromise.probe("127.0.0.1"), spawnError);
        } finally {
            cp.spawn = originalSpawn;
        }
    });
});
