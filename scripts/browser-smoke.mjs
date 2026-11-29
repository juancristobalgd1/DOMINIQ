import { chromium } from "playwright";
import { spawn } from "node:child_process";
import assert from "node:assert/strict";

const server = spawn(process.execPath, ["scripts/serve.mjs"], { stdio: "inherit" });
let browser;
try {
  const url = "http://127.0.0.1:4173/web/";
  for (let i = 0; i < 50; i++) {
    try { if ((await fetch(url)).ok) break; } catch {}
    await new Promise(r => setTimeout(r, 100));
  }
  browser = await chromium.launch({ headless: true });
  for (const viewport of [{ width: 1280, height: 800 }, { width: 390, height: 844 }, { width: 360, height: 640 }, { width: 844, height: 390 }]) {
    const page = await browser.newPage({ viewport });
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    await page.goto(url);
    await page.waitForFunction(() => document.querySelectorAll("#hand button").length === 7);
    assert.equal(await page.locator("#score-a").textContent(), "0");
    await page.locator("#hint").click();
    await page.locator("#analysis h2").waitFor();
    assert.ok(await page.locator("#analysis details p").count() > 0);
    await page.locator("#close-analysis").click();
    assert.equal(await page.locator("#pass").count(), 0);
    assert.ok(await page.locator(".arena #hand").count());
    await page.locator("#hand button:not(:disabled)").first().click();
    await page.waitForFunction(() => document.querySelector("#hand").children.length === 6);
    await page.waitForFunction(() => /Tu turno|Mano finalizada/.test(document.querySelector("#status").textContent));
    assert.ok(await page.locator("#board .tile").count() >= 1);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert.ok(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 2));
    await page.locator("#reset").click();
    await page.waitForFunction(() => document.querySelectorAll("#hand button").length === 7);
    assert.equal(await page.locator("#board .tile").count(), 0);
    assert.deepEqual(errors, []);
    await page.close();
    console.log("BROWSER_SMOKE_OK", viewport);
  }
} finally {
  await browser?.close();
  server.kill();
}
