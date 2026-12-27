import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { resolve, extname, sep } from "node:path";
import { spawn } from "node:child_process";
import { openStore } from "./db.mjs";

const root = process.cwd();
const build = new Promise((resolveBuild, rejectBuild) => {
  const child = spawn(process.execPath, [resolve(root, "node_modules/typescript/bin/tsc")], { cwd: root, stdio: "inherit" });
  child.on("error", rejectBuild);
  child.on("exit", code => code === 0 ? resolveBuild() : rejectBuild(new Error("TypeScript build failed with code " + code)));
});
build.catch(error => console.error(error.message));
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".webmanifest": "application/manifest+json", ".png": "image/png" };
const store = openStore(process.env.DOMINIQ_DB ?? resolve(root, "data", "dominiq.sqlite"));

async function readJson(req, limit = 256 * 1024) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) {
      const error = new Error("Payload too large");
      error.status = 413;
      throw error;
    }
    chunks.push(chunk);
  }
  if (!size) return {};
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

const routes = {
  "GET /api/settings": () => store.readSettings(),
  "PUT /api/settings": async req => store.writeSettings(await readJson(req)),
  "GET /api/game": () => store.readSavedGame(),
  "PUT /api/game": async req => store.writeSavedGame(await readJson(req)),
  "DELETE /api/game": () => store.clearSavedGame(),
  "GET /api/stats": () => store.readStats(),
  "POST /api/matches": async req => store.recordMatch(await readJson(req))
};

function sendJson(res, status, body) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" });
  res.end(JSON.stringify(body));
}

async function handleApi(req, res, pathname) {
  const handler = routes[`${req.method} ${pathname}`];
  if (!handler) {
    const known = Object.keys(routes).some(route => route.endsWith(` ${pathname}`));
    sendJson(res, known ? 405 : 404, { error: known ? "Method not allowed" : "Not found" });
    return;
  }
  sendJson(res, 200, await handler(req));
}

createServer(async (req, res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
    if (pathname === "/api" || pathname.startsWith("/api/")) return await handleApi(req, res, pathname);
    if (req.method !== "GET" && req.method !== "HEAD") return sendJson(res, 405, { error: "Method not allowed" });
    if (pathname === "/") { res.writeHead(302, { Location: "/web/" }); return res.end(); }
    if (pathname === "/sw.js") { res.writeHead(200, { "Content-Type": "text/javascript; charset=utf-8" }); return res.end("self.addEventListener('install',()=>self.skipWaiting());"); }
    const file = resolve(root, "." + (pathname === "/web/" ? "/web/index.html" : pathname));
    if (![resolve(root,"web"),resolve(root,"dist","src")].some(dir => file.startsWith(dir + sep))) {
      res.writeHead(403); return res.end();
    }
    if (file.startsWith(resolve(root, "dist", "src") + sep)) await build;
    const content = await readFile(file);
    res.writeHead(200, { "Content-Type": (types[extname(file)] ?? "application/octet-stream") + "; charset=utf-8", "X-Content-Type-Options": "nosniff" });
    res.end(content);
  } catch (error) {
    const badRequest = [SyntaxError, TypeError, RangeError].some(type => error instanceof type);
    const status = Number(error?.status) || (badRequest ? 400 : 500);
    if (status >= 500) console.error(error);
    sendJson(res, status, { error: status >= 500 ? "Internal server error" : error.message });
  }
}).listen(Number(process.env.PORT ?? 4173), "127.0.0.1", () => console.log("DOMINIQ: http://127.0.0.1:" + (process.env.PORT ?? 4173)));
