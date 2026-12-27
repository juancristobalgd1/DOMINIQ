import { createHash } from "node:crypto";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { resolve, extname, sep } from "node:path";

const root = process.cwd();
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" };
createServer(async (req, res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
    if (pathname === "/") { res.writeHead(302, { Location: "/web/" }); return res.end(); }
    const file = resolve(root, "." + (pathname === "/web/" ? "/web/index.html" : pathname));
    if (![resolve(root,"web"),resolve(root,"dist","src")].some(dir => file.startsWith(dir + sep))) {
      res.writeHead(403); return res.end();
    }
    const content = await readFile(file);
    const etag = '"' + createHash("sha1").update(content).digest("hex") + '"';
    if (req.headers["if-none-match"] === etag) { res.writeHead(304, { ETag: etag, "Cache-Control": "no-cache" }); return res.end(); }
    res.writeHead(200, { "Content-Type": (types[extname(file)] ?? "application/octet-stream") + "; charset=utf-8", "X-Content-Type-Options": "nosniff", ETag: etag, "Cache-Control": "no-cache" });
    res.end(content);
  } catch { res.writeHead(404); res.end("Not found"); }
}).listen(Number(process.env.PORT ?? 4173), "127.0.0.1", () => console.log("DOMINIQ: http://127.0.0.1:" + (process.env.PORT ?? 4173)));
