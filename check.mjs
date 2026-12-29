import chrome from "@sparticuz/chromium";
import { chromium } from "playwright-core";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || (await chrome.executablePath()),
  args: chrome.args.filter((x) => x !== "--single-process"),
});
async function signup(handle) {
  const p = await browser.newPage();
  p.setDefaultTimeout(12000);
  await p.goto("http://127.0.0.1:18188");
  await p.getByText("Sign in", { exact: true }).click();
  await p.getByText("New here? Create account").click();
  await p.locator("[name=handle]").fill(handle);
  await p.locator("[name=password]").fill("localdemo");
  await p.locator("form .primary").click();
  await p.locator("dialog").waitFor({ state: "hidden" });
  return p;
}
const [s, b] = await Promise.all([signup("sam"), signup("jane")]);
await s.getByText("List item").click();
for (let [field, value] of Object.entries({
  title: "Keyboard",
  details: "Test",
  pickup: "Library",
  price: "1000",
}))
  await s.locator("[name=" + field + "]").fill(value);
await s.locator("[name=photo]").setInputFiles("docs/mobile.png");
await s.getByText("Start auction").click();
for (let p of [s, b]) await p.getByText("Keyboard", { exact: true }).click();
await b.getByText("Place bid").click();
await b.getByText("You're leading").waitFor();
await b.locator('dialog [aria-label="Save item"]').click();
await b.locator('dialog [aria-pressed="true"]').waitFor();
await b.locator("[name=body]").fill("When can I collect?");
await b.getByText("Send", { exact: true }).click();
await s.getByText(/When can I collect/).waitFor();
await s.locator("[name=body]").fill("At 4pm");
await s.getByText("Send", { exact: true }).click();
await b.getByText(/At 4pm/).waitFor();
await b.getByRole("button", { name: "Close", exact: true }).click();
await b.getByRole("button", { name: "@jane", exact: true }).click();
await b.getByText("Sign out").click();
await b.getByText("Sign in", { exact: true }).click();
await b.locator("[name=handle]").fill("jane");
await b.locator("[name=password]").fill("localdemo");
await b.locator("form .primary").click();
await b.locator("dialog").waitFor({ state: "hidden" });
for (const tab of ["Saved", "My bids"]) {
  await b.getByRole("button", { name: tab, exact: true }).click();
  await b.getByText("Keyboard", { exact: true }).waitFor();
  await b.getByText("Leading", { exact: true }).waitFor();
}
await b.getByText("Keyboard", { exact: true }).click();
await b.getByText(/At 4pm/).waitFor();
console.log(
  "PASS photo listing, live bid, saved item and chat after signing back in",
);
await browser.close();
