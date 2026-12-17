const { describe, test } = require("node:test");
const assert = require("node:assert");
const axios = require("axios");
const Splunk = require("../../../server/notification-providers/splunk");
const { Settings } = require("../../../server/settings");
const { UP, DOWN } = require("../../../src/util");

describe("Splunk notification provider", () => {
    const notification = {
        splunkRestURL: "http://127.0.0.1:1/",
        splunkSeverity: "CRITICAL",
        splunkAutoResolve: "resolve",
    };
    const monitor = { id: 1, name: "test", type: "http", url: "http://example.com" };

    const cases = [
        { label: "test button (no heartbeat)", monitorJSON: null, heartbeat: null },
        { label: "UP heartbeat", monitorJSON: monitor, heartbeat: { status: UP, msg: "up" } },
        { label: "DOWN heartbeat", monitorJSON: monitor, heartbeat: { status: DOWN, msg: "down" } },
    ];

    for (const { label, monitorJSON, heartbeat } of cases) {
        test(`send() routes a rejected request through throwGeneralAxiosError: ${label}`, async () => {
            const originalRequest = axios.request;
            const originalGet = Settings.get;
            axios.request = async () => {
                const error = new Error("connect ECONNREFUSED");
                error.code = "ECONNREFUSED";
                throw error;
            };
            Settings.get = async () => null;

            try {
                const provider = new Splunk();
                await assert.rejects(provider.send(notification, "msg", monitorJSON, heartbeat), (error) => {
                    // throwGeneralAxiosError appends the code to the message and drops the raw code property
                    assert.match(error.message, /ECONNREFUSED \(code=ECONNREFUSED\)/);
                    assert.notStrictEqual(error.code, "ECONNREFUSED");
                    return true;
                });
            } finally {
                axios.request = originalRequest;
                Settings.get = originalGet;
            }
        });
    }
});
