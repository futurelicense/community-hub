import assert from "node:assert/strict";
import { startScannerHarness } from "./hardware-scanner-harness.mjs";
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? "playwright");
const harness = await startScannerHarness();
const browser = await chromium.launch({
  headless: true,
  executablePath: process.env.CHROME_PATH ?? "/usr/bin/google-chrome",
  args: ["--no-sandbox"],
});
let passed = 0;
try {
  const context = await browser.newContext({ viewport: { width: 1280, height: 1000 } });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(harness.url);
  const input = page.getByLabel("Scanner input", { exact: true });
  const calls = () => page.evaluate(() => window.scannerReview.calls);
  const ready = async () => {
    await page.getByRole("button", { name: "Ready to scan", exact: true }).click();
    await page.waitForFunction(
      () => document.activeElement?.getAttribute("placeholder") === "Scan a visitor pass",
    );
  };
  const scan = async (text, suffix = "Enter") => {
    await input.pressSequentially(text, { delay: 1 });
    await input.press(suffix);
  };
  const result = async (text) =>
    page.waitForFunction(
      (expected) => document.querySelector('[data-testid="result"]').textContent === expected,
      text,
    );
  const pass = (message) => {
    passed++;
    console.log(`PASS: ${message}`);
  };
  await ready();
  await input.pressSequentially("MV2345", { delay: 1 });
  await page.waitForTimeout(200);
  assert.deepEqual(await calls(), []);
  await input.press("Enter");
  await result("ok: MV2345");
  await page.waitForFunction(
    () => document.activeElement?.getAttribute("placeholder") === "Scan a visitor pass",
  );
  assert.deepEqual(await calls(), ["MV2345"]);
  pass("complete Enter-terminated scan, auto focus, and no early verification");

  await scan("MV2345");
  await page.getByRole("alert").filter({ hasText: "already checked" }).waitFor();
  assert.deepEqual(await calls(), ["MV2345"]);
  await page.getByRole("button", { name: "Scan again", exact: true }).click();
  await scan("MV2345");
  await page.waitForFunction(() => window.scannerReview.calls.length === 2);
  await result("ok: MV2345");
  pass("duplicate suppression and explicit rescan");

  await scan("AB2345EXTRA");
  await page.getByRole("alert").filter({ hasText: "not a valid gate code" }).waitFor();
  await input.fill("MV2345" + "X".repeat(2048));
  await input.press("Enter");
  assert.equal((await calls()).length, 2);
  pass("long and oversized barcodes cannot verify a valid prefix");

  await page.evaluate(() => {
    window.scannerReview.delay = 600;
  });
  await scan("AB2345");
  await scan("CD2345");
  await result("ok: AB2345");
  assert.deepEqual(await calls(), ["MV2345", "MV2345", "AB2345"]);
  assert.equal(await input.inputValue(), "");
  pass("scans during verification are discarded without a queued or partial request");

  await page.evaluate(() => {
    window.scannerReview.delay = 150;
    window.scannerReview.throwNext = true;
  });
  await scan("EF2345");
  await page.getByRole("alert").filter({ hasText: "Could not verify" }).waitFor();
  await page.getByRole("button", { name: "Scan again", exact: true }).click();
  await scan("EF2345", "Tab");
  await result("ok: EF2345");
  pass("verification errors allow explicit retry and Tab-terminated scans");

  await page.evaluate(() => {
    window.scannerReview.deny = true;
  });
  await scan("GH2345");
  await result("denied: GH2345");
  await page.evaluate(() => {
    window.scannerReview.deny = false;
  });
  pass("denied results reach the guard without being treated as approval");

  await page.evaluate(() => {
    window.scannerReview.delay = 500;
  });
  await scan("JK2345");
  await page.getByLabel("Other field").fill("Keep this focus");
  await result("ok: JK2345");
  assert.equal(
    await page.getByLabel("Other field").evaluate((el) => el === document.activeElement),
    true,
  );
  await ready();
  await scan("LM2345");
  await page.getByRole("button", { name: "Open test dialog", exact: true }).click();
  await page.getByLabel("Dialog field").fill("Stay here");
  await result("ok: LM2345");
  assert.equal(
    await page.getByLabel("Dialog field").evaluate((el) => el === document.activeElement),
    true,
  );
  await page.getByRole("button", { name: "Close dialog", exact: true }).click();
  pass("result completion never steals focus from editable fields or dialogs");

  await ready();
  await page.getByRole("button", { name: "Pause scanner", exact: true }).click();
  assert.equal(await input.getAttribute("readonly"), "");
  await page.getByRole("button", { name: "Resume scanner", exact: true }).click();
  await page.getByRole("status").filter({ hasText: "Scanner input ready" }).waitFor();
  const before = (await calls()).length;
  await context.setOffline(true);
  await page.getByRole("status").filter({ hasText: "Offline" }).waitFor();
  await scan("NP2345");
  assert.equal((await calls()).length, before);
  await context.setOffline(false);
  await ready();
  await scan("NP2345");
  await result("ok: NP2345");
  pass("pause/resume and offline recovery do not approve or queue scans offline");

  await input.pressSequentially("QR", { delay: 1 });
  await page.getByLabel("Other field").focus();
  await ready();
  assert.equal(await input.inputValue(), "");
  assert.deepEqual(errors, []);
  pass("blur clears partial frames and the browser reports no application errors");
  console.log(`${passed} browser acceptance checks passed`);
} finally {
  await browser.close();
  await harness.close();
}
