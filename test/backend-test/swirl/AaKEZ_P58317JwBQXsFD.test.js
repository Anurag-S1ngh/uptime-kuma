const { describe, test } = require("node:test");
const assert = require("node:assert");
const axios = require("axios");
const PagerDuty = require("../../../server/notification-providers/pagerduty");
const { Settings } = require("../../../server/settings");
const { UP, DOWN } = require("../../../src/util");

/**
 * Run fn with axios.request and Settings.get stubbed, restoring them afterwards
 * @param {Function} fn Test body
 * @returns {Promise<void>}
 */
async function withStubs(fn) {
    const originalRequest = axios.request;
    const originalGet = Settings.get;
    Settings.get = async () => null;
    axios.request = async () => {
        const error = new Error("Request failed");
        error.response = { status: 500, statusText: "Server Error", data: "boom" };
        throw error;
    };
    try {
        await fn();
    } finally {
        axios.request = originalRequest;
        Settings.get = originalGet;
    }
}

const notification = {
    pagerdutyIntegrationUrl: "http://127.0.0.1/unused",
    pagerdutyIntegrationKey: "key",
    pagerdutyAutoResolve: "resolve",
};
const monitor = { id: 1, name: "m", type: "http", url: "http://example.test" };
const formatted = /Request failed \(HTTP 500 Server Error\) boom/;

describe("PagerDuty send() error handling", () => {
    // Only the catch block (throwGeneralAxiosError) produces the formatted message
    test("test button failure is formatted by throwGeneralAxiosError", async () => {
        await withStubs(async () => {
            await assert.rejects(new PagerDuty().send(notification, "msg"), formatted);
        });
    });

    test("down notification failure is formatted by throwGeneralAxiosError", async () => {
        await withStubs(async () => {
            await assert.rejects(
                new PagerDuty().send(notification, "msg", monitor, { status: DOWN, msg: "down" }),
                formatted
            );
        });
    });

    test("up notification failure is formatted by throwGeneralAxiosError", async () => {
        await withStubs(async () => {
            await assert.rejects(
                new PagerDuty().send(notification, "msg", monitor, { status: UP, msg: "up" }),
                formatted
            );
        });
    });
});
