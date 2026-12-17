const { describe, test } = require("node:test");
const assert = require("node:assert");
const axios = require("axios");
const PagerTree = require("../../../server/notification-providers/pagertree");
const { Settings } = require("../../../server/settings");
const { DOWN, UP } = require("../../../src/util");

describe("PagerTree send() error handling", () => {
    test("request failures are routed through throwGeneralAxiosError", async () => {
        const originalRequest = axios.request;
        const originalGet = Settings.get;

        axios.request = async () => {
            const error = new Error("connect failed");
            error.code = "ECONNREFUSED";
            throw error;
        };
        Settings.get = async () => null;

        try {
            const provider = new PagerTree();
            const notification = { pagertreeIntegrationUrl: "http://127.0.0.1:1/hook" };
            const monitorJSON = { id: 1, name: "Test" };

            // general message path
            await assert.rejects(provider.send(notification, "hello"), /connect failed \(code=ECONNREFUSED\)/);

            // DOWN heartbeat path
            await assert.rejects(
                provider.send(notification, "down", monitorJSON, { status: DOWN, monitorID: 1 }),
                /connect failed \(code=ECONNREFUSED\)/
            );

            // UP heartbeat with auto-resolve path
            await assert.rejects(
                provider.send({ ...notification, pagertreeAutoResolve: "resolve" }, "up", monitorJSON, {
                    status: UP,
                    monitorID: 1,
                }),
                /connect failed \(code=ECONNREFUSED\)/
            );
        } finally {
            axios.request = originalRequest;
            Settings.get = originalGet;
        }
    });
});
