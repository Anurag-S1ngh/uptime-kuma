const { describe, test, mock } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const Database = require("../../../server/database");
const { auth, getSessionFromHeaders } = require("../../../server/better-auth");
const { log } = require("../../../src/util");

describe("getSessionFromHeaders", () => {
    test("logs the reason when the API key lookup throws and still returns null", async (t) => {
        const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "swirl-better-auth-"));
        t.after(() => fs.rmSync(dataDir, { recursive: true, force: true }));

        Database.initDataDir({ "data-dir": dataDir });
        Database.dbConfig = { type: "sqlite" };

        const failure = new Error("invalid API key");
        mock.method(auth().api, "getSession", async () => {
            throw failure;
        });
        const debug = mock.method(log, "debug", () => {});
        t.after(() => mock.restoreAll());

        const session = await getSessionFromHeaders(undefined, "bad-key");

        assert.strictEqual(session, null);
        assert.strictEqual(debug.mock.callCount(), 1);
        assert.ok(debug.mock.calls[0].arguments.includes(failure));
    });
});
