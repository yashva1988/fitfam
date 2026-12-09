// End-to-end walkthrough in demo mode on an iPhone-sized viewport.
// Usage: node scripts/e2e.mjs [baseUrl]
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
let pw;
try { pw = require("playwright"); } catch { pw = require("/opt/npm-tools/node_modules/playwright"); }
const BASE = process.argv[2] ?? "http://localhost:3000";
const shots = "screenshots";
const errors = [];
const browser = await pw.chromium.launch({ executablePath: process.env.CHROME ?? "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, timezoneId: "Asia/Kolkata", locale: "en-IN" });
const page = await ctx.newPage();
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
page.on("pageerror", (e) => errors.push(String(e)));
page.on("dialog", (d) => d.accept());
const step = async (name, fn) => { process.stdout.write(`• ${name} … `); await fn(); console.log("ok"); };
const shot = (n, full = true) => page.screenshot({ path: `${shots}/${n}.png`, fullPage: full });

await step("login (demo)", async () => {
  await page.goto(BASE);
  await page.waitForURL("**/login");
  await page.getByText("Create account").click();
  await page.getByPlaceholder("Yashvanth").fill("Yashvanth");
  await page.getByPlaceholder("you@example.com").fill("yash@example.com");
  await page.getByPlaceholder("••••••••").fill("password123");
  await shot("01-login", false);
  await page.getByRole("button", { name: "Create my account" }).click();
  await page.waitForURL("**/onboarding");
});

await step("onboarding", async () => {
  await page.getByRole("button", { name: "I'm Yashvanth" }).click();
  await page.getByPlaceholder("years").fill("35");
  await page.getByRole("button", { name: /Use 117 kg/ }).click();
  await shot("02-onboarding-basics");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByText("Your daily rhythm").waitFor();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Non-veg" }).click();
  await page.getByRole("button", { name: "Diabetes / pre-diabetes" }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByText("Your plan, Yashvanth").waitFor();
  const text = await page.textContent("body");
  if (!text.includes("43.4")) throw new Error("BMI 43.4 not shown");
  if (!text.includes("doctor's support")) throw new Error("medical supervision advice missing");
  await shot("03-onboarding-plan");
  await page.getByRole("button", { name: "Start my journey" }).click();
  await page.waitForURL("**/home");
});

await step("home dashboard + water", async () => {
  await page.getByText("Vanakkam, Yashvanth").waitFor();
  await page.getByRole("button", { name: "+250" }).click();
  await page.getByRole("button", { name: "+500" }).click();
  await page.waitForTimeout(1200);
  if (!(await page.textContent("body")).includes("0.75 L")) throw new Error("water not added");
  await shot("04-home");
});

await step("manual food logging", async () => {
  await page.goto(BASE + "/snap?tab=search&meal=breakfast");
  await page.getByLabel("Search foods").fill("idli");
  await page.getByRole("button", { name: /^🍥 Idli/ }).first().click();
  await page.getByLabel("Search foods").fill("sambar");
  await page.getByRole("button", { name: /^🥘 Sambar/ }).first().click();
  await page.getByLabel("Search foods").fill("தேங்காய்");
  await page.getByRole("button", { name: /^🥥 Coconut chutney/ }).first().click();
  await page.getByRole("button", { name: "More" }).first().click();
  await page.getByRole("button", { name: "More" }).first().click();
  const plate = await page.getByLabel("Your plate").textContent();
  if (!plate.includes("344")) throw new Error("expected 344 kcal for 3 idli + sambar + chutney, got: " + plate.slice(0, 200));
  await shot("05-snap-search");
  await page.getByRole("button", { name: /Confirm & save to Breakfast/ }).click();
  await page.waitForURL("**/home");
});

await step("snap photo flow (AI mocked)", async () => {
  await page.route("**/api/status", (r) => r.fulfill({ json: { ai: true, push: false, cloud: false } }));
  await page.route("**/api/analyze-meal", async (r) => {
    const body = JSON.parse(r.request().postData());
    if (!body.image?.startsWith("data:image/jpeg;base64,")) return r.fulfill({ status: 400, json: { error: "no image" } });
    r.fulfill({ json: {
      is_food: true, confidence: "medium", kcal_low: 520, kcal_high: 760, notes: "Looks like a home-style lunch.", provider: "mock",
      totals: { kcal: 640, protein: 31, carbs: 70, fat: 23, fibre: 7 },
      items: [
        { name: "Cooked white rice", food_id: "rice", qty: 1.5, unit: "cup", grams: 225, kcal: 293, protein: 5.4, carbs: 63, fat: 0.6, fibre: 0.9, confidence: 0.8, detected_as: "rice", kcal_low: 230, kcal_high: 350 },
        { name: "Fish curry (meen kuzhambu)", food_id: "fish_curry", qty: 1, unit: "cup", grams: 150, kcal: 200, protein: 20, carbs: 7, fat: 10, fibre: 1.5, confidence: 0.7, detected_as: "fish curry", kcal_low: 150, kcal_high: 250 },
        { name: "Unknown pickle", food_id: null, qty: 1, unit: "1 tsp", grams: 10, kcal: 30, protein: 0, carbs: 1, fat: 3, fibre: 0, confidence: 0.3, detected_as: "pickle", kcal_low: 15, kcal_high: 45 },
      ] } });
  });
  await page.goto(BASE + "/snap?meal=lunch");
  // generate a tiny jpeg in-page and feed it to the upload input
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAAEklEQVR4nGP4z8CAFWEXHbQSACj/P8Fu7N9hAAAAAElFTkSuQmCC", "base64");
  await page.locator('input[type=file]:not([capture])').setInputFiles({ name: "meal.png", mimeType: "image/png", buffer: png });
  await page.getByText("medium confidence").waitFor();
  await page.getByText("Not sure about this one").waitFor();
  await shot("06-snap-photo");
  await page.getByRole("button", { name: "Remove Unknown pickle" }).click();
  await page.getByRole("button", { name: /Confirm & save to Lunch/ }).click();
  await page.waitForURL("**/home");
  const t = await page.textContent("body");
  if (!t.includes("📸")) throw new Error("photo meal not on dashboard");
});

await step("diet plan + swap + log", async () => {
  await page.goto(BASE + "/plan");
  await page.getByText("planned").waitFor();
  const t = await page.textContent("body");
  for (const s of ["Breakfast", "Lunch", "Dinner", "Alternatives"]) if (!t.includes(s)) throw new Error("plan missing " + s);
  await shot("07-plan");
  await page.getByRole("button", { name: /Alternatives/ }).last().click();
  await page.getByRole("button", { name: "Use in plan" }).first().click();
  await page.getByRole("button", { name: "I ate this" }).last().click();
  await page.getByText(/Dinner logged/).waitFor();
});

await step("what can I eat", async () => {
  await page.getByRole("button", { name: /What can I eat/ }).click();
  await page.getByText(/kcal left/).first().waitFor();
  await shot("08-suggest");
});

await step("progress: weights + badges", async () => {
  await page.goto(BASE + "/progress");
  const d = new Date(Date.now() - 7 * 86400000);
  const iso = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  await page.getByLabel("Date").fill(iso);
  await page.getByLabel("Weight in kg").fill("131");
  await page.getByRole("button", { name: "Save" }).click();
  await page.waitForTimeout(500);
  await page.getByText("Weight trend").waitFor();
  await page.getByRole("button", { name: "Create" }).click();
  await page.getByText(/invite code/).waitFor();
  await page.waitForTimeout(800);
  await shot("09-progress");
  const t = await page.textContent("body");
  if (!t.includes("First Bite")) throw new Error("badges missing");
});

await step("water page", async () => {
  await page.goto(BASE + "/water");
  await page.getByLabel("Custom amount in ml").fill("300");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await page.waitForTimeout(900);
  await shot("10-water", false);
});

await step("profile + reminders + export", async () => {
  await page.goto(BASE + "/profile");
  await page.getByText("Reminders").first().waitFor();
  const t = await page.textContent("body");
  const labels = await page.locator('input[aria-label="Reminder label"]').evaluateAll((els) => els.map((e) => e.value));
  for (const s of ["Breakfast time", "Sip some water", "Weekly weigh-in (before breakfast)", "30-minute walk"]) if (!labels.includes(s)) throw new Error("reminder missing " + s + " in " + labels);
  if (!t.includes("Install on iPhone")) throw new Error("install guide missing");
  const dl = page.waitForEvent("download");
  await page.getByRole("button", { name: /Export all my data/ }).click();
  const file = await dl;
  const path = await file.path();
  const json = JSON.parse((await import("node:fs")).readFileSync(path, "utf8"));
  if (!json.meals?.length || !json.weights?.length) throw new Error("export incomplete");
  await shot("11-profile");
});

await step("in-app reminder banner", async () => {
  await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem("fitfam-demo:v1"));
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, "0"), mm = String(now.getMinutes()).padStart(2, "0");
    s.reminders.push({ id: "test-now", kind: "water", label: "Test water", time: `${hh}:${mm}`, days: [0,1,2,3,4,5,6], enabled: true });
    localStorage.setItem("fitfam-demo:v1", JSON.stringify(s));
  });
  await page.goto(BASE + "/home");
  await page.getByText("💧 Test water").waitFor({ timeout: 5000 });
  await shot("12-reminder-banner", false);
});

await step("sign out + guard", async () => {
  await page.goto(BASE + "/profile");
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.waitForURL("**/login");
  await page.goto(BASE + "/home");
  await page.waitForURL("**/login");
});

await browser.close();
const real = errors.filter((e) => !/favicon|Failed to load resource.*(404|503)/.test(e));
if (real.length) { console.log("\nConsole errors:\n" + real.join("\n")); process.exit(1); }
console.log("\nAll e2e steps passed, no console errors.");
