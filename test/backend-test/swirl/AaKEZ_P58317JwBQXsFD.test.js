const { describe, test } = require("node:test");
const assert = require("node:assert");
const axios = require("axios");
const PagerDuty = require("../../../server/notification-providers/pagerduty");
const { Settings } = require("../../../server/settings");
const { DOWN } = require("../../../src/util");

describe("PagerDuty send() error handling", () => {
    test("async failures from postNotification go through throwGeneralAxiosError", async () => {
        const originalRequest = axios.request;
        const originalGet = Settings.get;
        Settings.get = async () => null;
        axios.request = async () => {
            const error = new Error("Request failed");
            error.response = { status: 500, statusText: "Server Error", data: "boom" };
            throw error;
        };

        try {
            const provider = new PagerDuty();
            const notification = { pagerdutyIntegrationUrl: "http://127.0.0.1/unused", pagerdutyIntegrationKey: "key" };
            const monitor = { id: 1, name: "m", type: "http", url: "http://example.test" };
            const heartbeat = { status: DOWN, msg: "down" };

            await assert.rejects(
                provider.send(notification, "msg", monitor, heartbeat),
                (error) => {
                    // Only the catch block (throwGeneralAxiosError) produces the formatted message
                    assert.match(error.message, /Request failed \(HTTP 500 Server Error\) boom/);
                    return true;
                }
            );
        } finally {
            axios.request = originalRequest;
            Settings.get = originalGet;
        }
    });
});
