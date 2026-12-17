const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const net = require("node:net");
const path = require("node:path");
const { spawn } = require("node:child_process");
const { io } = require("socket.io-client");

const rootDir = path.join(__dirname, "../../..");
const dataDir = path.join(rootDir, "data/test-swirl-AaKEZ_Sy8317JwBQXsMf");

/**
 * Get a free TCP port from the OS.
 * @returns {Promise<number>} A free port
 */
function getFreePort() {
    return new Promise((resolve, reject) => {
        const server = net.createServer();
        server.on("error", reject);
        server.listen(0, "127.0.0.1", () => {
            const { port } = server.address();
            server.close(() => resolve(port));
        });
    });
}

/**
 * Wait until the server answers HTTP requests.
 * @param {string} url URL to poll
 * @param {number} timeoutMs Maximum time to wait
 * @returns {Promise<void>}
 */
async function waitForServer(url, timeoutMs = 60000) {
    const start = Date.now();
    while (Date.now() - start < timeoutMs) {
        try {
            if ((await fetch(url)).ok) {
                return;
            }
        } catch (e) {
            // Not up yet
        }
        await new Promise((resolve) => setTimeout(resolve, 500));
    }
    throw new Error(`Server did not become ready within ${timeoutMs}ms`);
}

test("checkApprise logs the failure and still answers false", { timeout: 180000 }, async () => {
    fs.rmSync(dataDir, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
    const port = await getFreePort();
    let serverOutput = "";
    const child = spawn(process.execPath, [ "--import=tsx", "server/server.js" ], {
        cwd: rootDir,
        env: {
            ...process.env,
            DATA_DIR: dataDir,
            UPTIME_KUMA_PORT: String(port),
            UPTIME_KUMA_DB_TYPE: "sqlite",
            UPTIME_KUMA_DISABLE_LEAK_PWD_CHECK: "1",
        },
        stdio: [ "ignore", "pipe", "pipe" ],
    });
    child.stdout.on("data", (data) => (serverOutput += data.toString()));
    child.stderr.on("data", (data) => (serverOutput += data.toString()));

    const baseUrl = `http://127.0.0.1:${port}`;
    let socket = null;
    try {
        await waitForServer(`${baseUrl}/api/entry-page`);

        socket = io(baseUrl, { transports: [ "websocket" ] });
        await new Promise((resolve, reject) => {
            socket.once("connect", resolve);
            socket.once("connect_error", reject);
        });

        // Not logged in, so checkLogin() throws inside the handler and the catch block runs.
        const answer = await new Promise((resolve) => socket.emit("checkApprise", resolve));
        assert.strictEqual(answer, false);

        // Give the server a moment to flush its log output.
        for (let i = 0; i < 20 && !serverOutput.includes("Failed to check Apprise"); i++) {
            await new Promise((resolve) => setTimeout(resolve, 100));
        }
        assert.match(serverOutput, /Failed to check Apprise/);
    } finally {
        if (socket) {
            socket.close();
        }
        if (child.exitCode === null) {
            child.kill();
            await new Promise((resolve) => {
                const timer = setTimeout(resolve, 5000);
                child.once("exit", () => {
                    clearTimeout(timer);
                    resolve();
                });
            });
        }
        fs.rmSync(dataDir, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
    }
});
