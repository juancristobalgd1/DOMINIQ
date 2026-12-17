import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { resolve, extname, sep } from "node:path";

const root = process.cwd();
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".webmanifest": "application/manifest+json", ".png": "image/png" };
createServer(async (req, res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
    if (pathname === "/") { res.writeHead(302, { Location: "/web/" }); return res.end(); }
    if (pathname === "/sw.js") { res.writeHead(200, { "Content-Type": "text/javascript; charset=utf-8" }); return res.end("self.addEventListener('install',()=>self.skipWaiting());"); }
    const file = resolve(root, "." + (pathname === "/web/" ? "/web/index.html" : pathname));
    if (![resolve(root,"web"),resolve(root,"dist","src")].some(dir => file.startsWith(dir + sep))) {
      res.writeHead(403); return res.end();
    }
    const content = await readFile(file);
    res.writeHead(200, { "Content-Type": (types[extname(file)] ?? "application/octet-stream") + "; charset=utf-8", "X-Content-Type-Options": "nosniff" });
    res.end(content);
  } catch { res.writeHead(404); res.end("Not found"); }
}).listen(Number(process.env.PORT ?? 4173), "127.0.0.1", () => console.log("DOMINIQ: http://127.0.0.1:" + (process.env.PORT ?? 4173)));
