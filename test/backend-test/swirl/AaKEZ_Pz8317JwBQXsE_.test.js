const { describe, test } = require("node:test");
const assert = require("node:assert");
const axios = require("axios");
const Splunk = require("../../../server/notification-providers/splunk");
const { Settings } = require("../../../server/settings");
const { DOWN, UP } = require("../../../src/util");

describe("Splunk notification provider error handling", () => {
    test("send() routes a rejected request through throwGeneralAxiosError", async () => {
        const originalRequest = axios.request;
        const originalGet = Settings.get;
        axios.request = async () => {
            const error = new Error("boom");
            error.code = "ECONNREFUSED";
            throw error;
        };
        Settings.get = async () => null;

        try {
            const provider = new Splunk();
            const notification = { splunkRestURL: "http://127.0.0.1:1/", splunkSeverity: "ACKNOWLEDGEMENT" };
            const monitor = { id: 1, name: "test", type: "http", url: "http://example.com" };
            const heartbeat = { status: DOWN, msg: "down" };

            await assert.rejects(
                provider.send(notification, "msg", monitor, heartbeat),
                /boom \(code=ECONNREFUSED\)/
            );
            await assert.rejects(
                provider.send(notification, "msg", monitor, { status: UP, msg: "up" }),
                /boom \(code=ECONNREFUSED\)/
            );
            await assert.rejects(
                provider.send(notification, "msg"),
                /boom \(code=ECONNREFUSED\)/
            );
        } finally {
            axios.request = originalRequest;
            Settings.get = originalGet;
        }
    });
});
