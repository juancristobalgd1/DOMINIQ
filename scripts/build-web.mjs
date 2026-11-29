import { cp, mkdir, writeFile, rm } from "node:fs/promises";
await rm("public-build", { recursive: true, force: true });
await mkdir("public-build/dist", { recursive: true });
await cp("web", "public-build/web", { recursive: true });
await cp("dist/src", "public-build/dist/src", { recursive: true, filter: path => !path.endsWith(".d.ts") });
await writeFile("public-build/index.html", '<!doctype html><html lang="es"><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=./web/"><title>DOMINIQ</title><a href="./web/">Jugar a DOMINIQ</a></html>');
