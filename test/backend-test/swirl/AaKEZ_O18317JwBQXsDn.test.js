const { describe, test, afterEach } = require("node:test");
const assert = require("node:assert");
const axios = require("axios");
const PagerTree = require("../../../server/notification-providers/pagertree");
const { Settings } = require("../../../server/settings");
const { UP, DOWN } = require("../../../src/util");

describe("PagerTree send() error handling", () => {
    const originalRequest = axios.request;
    const originalGet = Settings.get;

    afterEach(() => {
        axios.request = originalRequest;
        Settings.get = originalGet;
    });

    const notification = {
        pagertreeIntegrationUrl: "http://127.0.0.1:1/integration",
        pagertreeUrgency: "high",
        pagertreeAutoResolve: "resolve",
    };

    /**
     * Make the HTTP request fail
     * @returns {void}
     */
    function stubFailure() {
        Settings.get = async () => null;
        axios.request = async () => {
            const error = new Error("connect ECONNREFUSED");
            error.code = "ECONNREFUSED";
            throw error;
        };
    }

    test("general message failure is routed through the error handler", async () => {
        stubFailure();
        await assert.rejects(
            new PagerTree().send(notification, "hello"),
            /connect ECONNREFUSED \(code=ECONNREFUSED\)/
        );
    });

    test("DOWN heartbeat failure is routed through the error handler", async () => {
        stubFailure();
        await assert.rejects(
            new PagerTree().send(notification, "msg", { name: "m", id: 1 }, { status: DOWN, monitorID: 1 }),
            /connect ECONNREFUSED \(code=ECONNREFUSED\)/
        );
    });

    test("UP resolve failure is routed through the error handler", async () => {
        stubFailure();
        await assert.rejects(
            new PagerTree().send(notification, "msg", { name: "m", id: 1 }, { status: UP, monitorID: 1 }),
            /connect ECONNREFUSED \(code=ECONNREFUSED\)/
        );
    });
});
