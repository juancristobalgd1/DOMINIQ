import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { resolve, extname, sep } from "node:path";
import { spawn } from "node:child_process";

const root = process.cwd();
const build = new Promise((resolveBuild, rejectBuild) => {
  const child = spawn(process.execPath, [resolve(root, "node_modules/typescript/bin/tsc")], { cwd: root, stdio: "inherit" });
  child.on("error", rejectBuild);
  child.on("exit", code => code === 0 ? resolveBuild() : rejectBuild(new Error("TypeScript build failed with code " + code)));
});
build.catch(error => console.error(error.message));
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" };
createServer(async (req, res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
    if (pathname === "/") { res.writeHead(302, { Location: "/web/" }); return res.end(); }
    const file = resolve(root, "." + (pathname === "/web/" ? "/web/index.html" : pathname));
    if (![resolve(root,"web"),resolve(root,"dist","src")].some(dir => file.startsWith(dir + sep))) {
      res.writeHead(403); return res.end();
    }
    if (file.startsWith(resolve(root, "dist", "src") + sep)) await build;
    const content = await readFile(file);
    res.writeHead(200, { "Content-Type": (types[extname(file)] ?? "application/octet-stream") + "; charset=utf-8", "X-Content-Type-Options": "nosniff" });
    res.end(content);
  } catch { res.writeHead(404); res.end("Not found"); }
}).listen(Number(process.env.PORT ?? 4173), "127.0.0.1", () => console.log("DOMINIQ: http://127.0.0.1:" + (process.env.PORT ?? 4173)));
