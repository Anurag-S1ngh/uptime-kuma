const { describe, test, mock, afterEach } = require("node:test");
const assert = require("node:assert");
const childProcess = require("child_process");
const { log } = require("../../../src/util");

describe("getPM2ProcessList parse failure", () => {
    afterEach(() => {
        mock.restoreAll();
    });

    test("logs the JSON parse error and still rejects", async () => {
        // pm2.js destructures execFile at require time, so stub before loading it.
        mock.method(childProcess, "execFile", (cmd, args, options, callback) => {
            callback(null, "not valid json{", "");
        });
        const errorLog = mock.method(log, "error", () => {});

        const modulePath = require.resolve("../../../server/util/pm2");
        delete require.cache[modulePath];
        const { getPM2ProcessList } = require(modulePath);

        await assert.rejects(getPM2ProcessList(), /Unable to parse PM2 process list output/);

        assert.strictEqual(errorLog.mock.callCount(), 1);
        const [moduleName, message] = errorLog.mock.calls[0].arguments;
        assert.strictEqual(moduleName, "pm2");
        assert.match(message, /Unable to parse PM2 process list output: .*JSON/);

        delete require.cache[modulePath];
    });
});
