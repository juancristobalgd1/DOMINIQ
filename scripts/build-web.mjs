import { cp, mkdir, writeFile, rm } from "node:fs/promises";
await rm("public-build", { recursive: true, force: true });
await mkdir("public-build/dist", { recursive: true });
await cp("web", "public-build/web", { recursive: true });
await cp("dist/src", "public-build/dist/src", { recursive: true, filter: path => !path.endsWith(".d.ts") });
await writeFile("public-build/index.html", '<!doctype html><html lang="es"><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=./web/"><title>DOMINIQ</title><a href="./web/">Jugar a DOMINIQ</a></html>');

import { readdir, readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { deflateSync } from "node:zlib";
// Generate PNG icons without runtime or build dependencies.
function chunk(type,data){
  const name=Buffer.from(type), body=Buffer.concat([name,data]);
  let crc=0xffffffff;
  for(const b of body){crc^=b;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}
  const len=Buffer.alloc(4),sum=Buffer.alloc(4);len.writeUInt32BE(data.length);sum.writeUInt32BE((crc^0xffffffff)>>>0);
  return Buffer.concat([len,body,sum]);
}
for(const size of [192,512]){
  const raw=Buffer.alloc((size*4+1)*size), header=Buffer.alloc(13);
  header.writeUInt32BE(size,0);header.writeUInt32BE(size,4);header[8]=8;header[9]=6;
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=x/size,v=y/size,i=y*(size*4+1)+1+x*4;
    const piece=u>.33&&u<.67&&v>.2&&v<.8;
    const pip=[[.41,.29],[.59,.41],[.41,.59],[.5,.7],[.59,.75]].some(([a,b])=>Math.hypot(u-a,v-b)<.028);
    raw.set(piece&&!pip&&Math.abs(v-.5)>.005?[235,214,160,255]:[16,39,30,255],i);
  }
  await writeFile("public-build/web/icon-"+size+".png",Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk("IHDR",header),chunk("IDAT",deflateSync(raw)),chunk("IEND",Buffer.alloc(0))]));
}
async function files(dir){const entries=await readdir(dir,{withFileTypes:true});return (await Promise.all(entries.map(e=>e.isDirectory()?files(dir+"/"+e.name):[dir+"/"+e.name]))).flat();}
const assets=(await files("public-build")).sort();
const hash=createHash("sha256");for(const file of assets)hash.update(await readFile(file));
const version="dominiq-"+hash.digest("hex").slice(0,16);
await writeFile("public-build/sw.js",`const CACHE=${JSON.stringify(version)}, ASSETS=${JSON.stringify(assets.map(f=>"./"+f.slice(13)))};
self.addEventListener("install",e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS.map(url=>new Request(url,{cache:"reload"})))).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith("dominiq-")&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>{if(e.request.method!=="GET"||!e.request.url.startsWith(self.registration.scope))return;e.respondWith(fetch(e.request,{cache:"no-cache"}).catch(async()=>{const cache=await caches.open(CACHE);return await cache.match(e.request,{ignoreSearch:true})||(e.request.mode==="navigate"?await cache.match(new URL("web/index.html",self.registration.scope)):Response.error());}));});
`);
