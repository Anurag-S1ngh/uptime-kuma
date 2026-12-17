const { describe, test } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const { log } = require("../../../src/util");

/**
 * server.js boots the whole server on require, so extract the checkApprise
 * socket handler from its source and run it with stubbed dependencies.
 * @returns {Function} The handler, taking (checkLogin, Notification, log, socket, callback)
 */
function loadCheckAppriseHandler() {
    const source = fs.readFileSync(path.join(__dirname, "../../../server/server.js"), "utf8");
    const match = source.match(/socket\.on\("checkApprise", (async \(callback\) => \{[\s\S]*?\n        \})\);/);
    assert.ok(match, "checkApprise handler not found in server.js");
    const factory = new Function(
        "checkLogin",
        "Notification",
        "log",
        "socket",
        `return ${match[1]};`
    );
    return factory;
}

describe("checkApprise socket handler", () => {
    test("logs the error and still answers false when the check fails", async () => {
        const factory = loadCheckAppriseHandler();
        const warnings = [];
        const fakeLog = {
            warn: (module, msg) => warnings.push({ module, msg }),
        };
        const Notification = {
            checkApprise: async () => {
                throw new Error("apprise exploded");
            },
        };
        const handler = factory(() => {}, Notification, fakeLog, {});

        const answers = [];
        await handler((value) => answers.push(value));

        assert.deepStrictEqual(answers, [ false ]);
        assert.strictEqual(warnings.length, 1);
        assert.strictEqual(warnings[0].module, "server");
        assert.match(warnings[0].msg, /apprise exploded/);
    });

    test("does not log when the check succeeds", async () => {
        const factory = loadCheckAppriseHandler();
        const warnings = [];
        const handler = factory(() => {}, { checkApprise: async () => true }, { warn: () => warnings.push(1) }, {});

        const answers = [];
        await handler((value) => answers.push(value));

        assert.deepStrictEqual(answers, [ true ]);
        assert.strictEqual(warnings.length, 0);
        assert.strictEqual(typeof log.warn, "function");
    });
});
