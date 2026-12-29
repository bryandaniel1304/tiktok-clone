/* eslint-disable @typescript-eslint/no-require-imports */
/**
 * TikTok Clone — fresh visual capture (mobile 390×844 @2x + desktop 1280×800).
 * Prerequisite: serve app/dist at APP_URL (default http://localhost:8090).
 */
const { chromium } = require("playwright");
const path = require("node:path");

const APP = process.env.APP_URL || "http://localhost:8090";
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const OUT = path.resolve(__dirname, "../docs/screens");
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

(async () => {
  const browser = await chromium.launch({ headless: false, executablePath: CHROME, args: ["--window-size=1340,920", "--autoplay-policy=no-user-gesture-required"] });
  const issues = [];

  // ---------- Mobile 390×844 @2x ----------
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: "id-ID", isMobile: true, hasTouch: true, permissions: ["clipboard-read", "clipboard-write"] });
    const page = await ctx.newPage();
    page.on("pageerror", (e) => issues.push("mobile pageerror: " + e.message.slice(0, 200)));
    page.on("console", (m) => { if (m.type() === "error") issues.push("mobile console: " + m.text().slice(0, 200)); });
    const shot = (name) => page.screenshot({ path: path.join(OUT, name) });
    const text = (value, exact = false) => page.getByText(value, { exact }).filter({ visible: true }).first();
    const dock = async (label) => { await page.locator(`[aria-label="${label}"]`).last().click(); await sleep(1000); };
    const load = async () => { await page.goto(APP + "/", { waitUntil: "networkidle" }); await sleep(2600); };

    await load();
    await shot("00-home.png");
    await page.keyboard.press("ArrowDown");
    await sleep(1300);
    await shot("01-home-second.png");

    await load();
    await page.locator('[data-testid="comment-v1"]').click();
    await sleep(800);
    await page.getByPlaceholder("Tambahkan komentar...").fill("Keren, bikin kangen pantai! 🌊");
    await page.locator('[aria-label="Kirim komentar"]').click();
    await sleep(500);
    await shot("02-comments.png");
    await page.locator('[aria-label="Tutup komentar"]').click();
    await sleep(500);
    await page.locator('[data-testid="share-v1"]').click();
    await sleep(700);
    await shot("03-share.png");
    await page.locator('[aria-label="Tutup bagikan"]').click();
    await sleep(400);
    await page.locator('[aria-label="Mengikuti"]').click();
    await sleep(1300);
    await shot("04-following.png");

    await dock("Temukan");
    await shot("05-discover.png");
    await page.getByPlaceholder("Cari video, kreator…").fill("kopi");
    await sleep(600);
    await shot("06-discover-search.png");
    await page.locator('[aria-label="Hapus pencarian"]').click();
    await sleep(500);
    await page.getByPlaceholder("Cari video, kreator…").fill("alesha");
    await sleep(700);
    await page.locator('[aria-label="Profil alesha.wijaya"]').first().click();
    await sleep(1200);
    await shot("07-user-profile.png");
    await page.locator('[aria-label="Kembali"]').last().click();
    await sleep(500);

    await dock("Kotak Masuk");
    await sleep(900);
    await shot("08-inbox.png");
    await page.locator('[aria-label="Pesan"]').last().click();
    await sleep(800);
    await shot("09-messages.png");
    await page.locator('[aria-label="Buka chat alesha.wijaya"]').click();
    await sleep(1300);
    await shot("10-chat.png");
    await page.locator('[aria-label="Kembali"]').last().click();
    await sleep(500);

    await dock("Profil");
    await shot("11-profile.png");
    await page.locator('[aria-label="Tab Disukai"]').click();
    await sleep(600);
    await shot("12-profile-liked-empty.png");
    await page.locator('[aria-label="Tab Video"]').click();
    await sleep(400);
    await page.locator('[data-testid="profile-tile-v21"]').click();
    await sleep(1500);
    await shot("13-player-from-profile.png");
    await page.locator('[aria-label="Kembali"]').last().click();
    await sleep(600);
    await text("Edit profil", true).click();
    await sleep(800);
    await shot("14-edit-profile.png");
    await page.locator('[aria-label="Kembali"]').last().click();
    await sleep(500);

    await page.locator('[aria-label="Buat video"]').click();
    await sleep(900);
    await shot("15-create-empty.png");
    await page.locator('[aria-label="Pakai klip v6"]').click();
    await sleep(900);
    await page.locator('[data-testid="create-caption"]').fill("Dress code senja, lokasi gratis. Mood: mahal ✨ #senja #ootd");
    await text("#fyp", true).click();
    await sleep(600);
    await shot("16-create-selected.png");
    await ctx.close();
  }

  // ---------- Desktop 1280×800 (centered 480px app frame) ----------
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1, locale: "id-ID" });
    const page = await ctx.newPage();
    page.on("pageerror", (e) => issues.push("desktop pageerror: " + e.message.slice(0, 200)));
    page.on("console", (m) => { if (m.type() === "error") issues.push("desktop console: " + m.text().slice(0, 200)); });
    await page.goto(APP + "/", { waitUntil: "networkidle" });
    await sleep(2800);
    await page.screenshot({ path: path.join(OUT, "17-desktop-home.png") });
    await page.locator('[aria-label="Temukan"]').last().click();
    await sleep(1500);
    await page.screenshot({ path: path.join(OUT, "18-desktop-discover.png") });
    await ctx.close();
  }

  console.log("Captured into", OUT);
  console.log(issues.length ? "ISSUES:\n" + issues.join("\n") : "No console errors or page errors during capture.");
  await browser.close();
})().catch((error) => {
  console.error("Capture failed:", error.message.split("\n").slice(0, 3).join(" | "));
  process.exit(1);
});
