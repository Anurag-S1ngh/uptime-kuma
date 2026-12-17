const { describe, test, beforeEach, afterEach, mock } = require("node:test");
const assert = require("node:assert");
const axios = require("axios");

const PagerDuty = require("../../../server/notification-providers/pagerduty");
const { Settings } = require("../../../server/settings");

describe("PagerDuty send() error handling", () => {
    const notification = {
        pagerdutyIntegrationUrl: "https://events.pagerduty.invalid/v2/enqueue",
        pagerdutyIntegrationKey: "test-key",
        pagerdutyAutoResolve: "resolve",
    };

    beforeEach(() => {
        mock.method(Settings, "get", async () => null);
        mock.method(axios, "request", async () => {
            const error = new Error("Request failed with status code 500");
            error.code = "ERR_BAD_RESPONSE";
            error.response = { status: 500, statusText: "Server Error", data: "boom" };
            throw error;
        });
    });

    afterEach(() => mock.restoreAll());

    const cases = [
        ["test button", null, null],
        ["down heartbeat", { status: 0, msg: "down" }, { id: 1, name: "Mon", url: "https://example.com" }],
        ["up heartbeat", { status: 1, msg: "up" }, { id: 1, name: "Mon", url: "https://example.com" }],
    ];

    for (const [name, heartbeat, monitor] of cases) {
        test(`${name}: request failure is rethrown with axios context`, async () => {
            await assert.rejects(
                new PagerDuty().send(notification, "msg", monitor, heartbeat),
                (error) => {
                    assert.match(error.message, /\(code=ERR_BAD_RESPONSE\)/);
                    assert.match(error.message, /HTTP 500 Server Error/);
                    assert.match(error.message, /boom/);
                    return true;
                }
            );
        });
    }
});
