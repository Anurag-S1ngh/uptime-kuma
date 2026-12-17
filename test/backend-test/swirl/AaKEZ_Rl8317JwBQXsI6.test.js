const { describe, test } = require("node:test");
const assert = require("node:assert");
const { log } = require("../../../src/util");
const ExpressMiddleware = require("../../../server/modules/prometheus-api-metrics/express-middleware");

describe("ExpressMiddleware._getConnections", () => {
    test("logs the error when getConnections fails and does not update the gauge", () => {
        const failure = new Error("getConnections failed");
        const calls = [];
        const originalWarn = log.warn;
        log.warn = (...args) => calls.push(args);

        try {
            let gaugeValue = null;
            const middleware = new ExpressMiddleware({
                server: {
                    getConnections: (cb) => cb(failure),
                },
                numberOfConnectionsGauge: {
                    set: (value) => {
                        gaugeValue = value;
                    },
                },
            });

            middleware._getConnections();

            assert.strictEqual(gaugeValue, null);
            assert.strictEqual(calls.length, 1);
            assert.strictEqual(calls[0][0], "prometheus");
            assert.ok(calls[0].includes(failure));
        } finally {
            log.warn = originalWarn;
        }
    });

    test("sets the gauge when getConnections succeeds", () => {
        let gaugeValue = null;
        const middleware = new ExpressMiddleware({
            server: {
                getConnections: (cb) => cb(null, 7),
            },
            numberOfConnectionsGauge: {
                set: (value) => {
                    gaugeValue = value;
                },
            },
        });

        middleware._getConnections();

        assert.strictEqual(gaugeValue, 7);
    });
});
