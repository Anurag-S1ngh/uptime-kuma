const { describe, test } = require("node:test");
const assert = require("node:assert");
const { log } = require("../../../src/util");
const ExpressMiddleware = require("../../../server/modules/prometheus-api-metrics/express-middleware");

describe("prometheus express middleware _getConnections", () => {
    test("logs a warning and continues when getConnections fails", () => {
        const originalWarn = log.warn;
        const calls = [];
        log.warn = (...args) => calls.push(args);

        try {
            let gaugeSet = false;
            const middleware = new ExpressMiddleware({
                server: {
                    getConnections: (cb) => cb(new Error("boom"), 0),
                },
                numberOfConnectionsGauge: {
                    set: () => {
                        gaugeSet = true;
                    },
                },
            });

            assert.doesNotThrow(() => middleware._getConnections());
            assert.strictEqual(gaugeSet, false);
            assert.strictEqual(calls.length, 1);
            assert.strictEqual(calls[0][0], "prometheus-api-metrics");
            assert.match(calls[0][1], /boom/);
        } finally {
            log.warn = originalWarn;
        }
    });

    test("sets the gauge and does not log when getConnections succeeds", () => {
        const originalWarn = log.warn;
        const calls = [];
        log.warn = (...args) => calls.push(args);

        try {
            let value = null;
            const middleware = new ExpressMiddleware({
                server: {
                    getConnections: (cb) => cb(null, 3),
                },
                numberOfConnectionsGauge: {
                    set: (v) => {
                        value = v;
                    },
                },
            });

            middleware._getConnections();
            assert.strictEqual(value, 3);
            assert.strictEqual(calls.length, 0);
        } finally {
            log.warn = originalWarn;
        }
    });
});
