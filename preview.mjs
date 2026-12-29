import chrome from "@sparticuz/chromium";
import { chromium } from "playwright-core";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || (await chrome.executablePath()),
  args: chrome.args.filter((x) => x !== "--single-process"),
});
for (let width of [1366, 390]) {
  const p = await browser.newPage({ viewport: { width, height: 900 } });
  p.on("pageerror", console.error);
  await p.goto("http://127.0.0.1:18188");
  await p.waitForSelector("article", { timeout: 12000 });
  await p.evaluate(() => document.fonts.ready);
  if (process.env.UPDATE_SCREENSHOTS === "1")
    await p.screenshot({
      path: width === 1366 ? "docs/desktop.png" : "docs/mobile.png",
    });
  await p.getByText("Studio headphones").click();
  await p.getByText("Sign in to bid").click();
  await p.getByText("New here? Create account").click();
  await p.locator("[name=handle]").fill("user" + Date.now());
  await p.locator("[name=password]").fill("testlocal");
  await p.locator("form .primary").click();
  await p.locator("dialog").waitFor({ state: "hidden", timeout: 12000 });
  await p.getByText("Studio headphones").click();
  await p.getByText("Place bid").click();
  await p.getByText("You're leading").waitFor({ timeout: 12000 });
  console.log(width, "passed");
}
await browser.close();
