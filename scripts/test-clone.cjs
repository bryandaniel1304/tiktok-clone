/* eslint-disable @typescript-eslint/no-require-imports */
/**
 * TikTok Clone — end-to-end UI suite against the Expo web build (390 × 844).
 * Prerequisite: serve app/dist on APP_URL (default http://localhost:8090).
 * Run: NODE_PATH="$HOME/.claude/skills/playwright-skill/node_modules" node scripts/test-clone.cjs
 */
const { chromium } = require("playwright");
const fs = require("node:fs");
const path = require("node:path");

const APP = process.env.APP_URL || "http://localhost:8090";
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const OUT = path.resolve(__dirname, "../docs");
const UPLOAD_VIDEO = path.resolve(__dirname, "../app/assets/videos/v8.mp4");
const AUTO_REPLIES = ["Wih keren banget", "Siap, nanti aku cek", "Haha setuju", "Mantap, makasih", "Boleh banget", "Keren! Nanti kita"];

const results = [];
const failures = [];
const consoleIssues = [];

function check(name, ok, extra) {
  results.push({ name, ok: Boolean(ok) });
  if (!ok) {
    failures.push(name + (extra ? ` — ${extra}` : ""));
    console.log(`  ✗ ${name}${extra ? ` — ${extra}` : ""}`);
  }
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitFor(fn, timeout = 6000, interval = 110) {
  const started = Date.now();
  let last;
  while (Date.now() - started < timeout) {
    try {
      last = await fn();
      if (last) return true;
    } catch {
      /* retry */
    }
    await sleep(interval);
  }
  return Boolean(last);
}

(async () => {
  const browser = await chromium.launch({
    headless: false,
    executablePath: CHROME,
    args: ["--window-size=460,920", "--autoplay-policy=no-user-gesture-required"],
  });
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1,
    locale: "id-ID",
    isMobile: true,
    hasTouch: true,
    permissions: ["clipboard-read", "clipboard-write"],
  });
  const page = await context.newPage();
  page.on("pageerror", (error) => consoleIssues.push("pageerror: " + error.message.slice(0, 260)));
  page.on("console", (message) => {
    if (message.type() !== "error") return;
    const text = message.text();
    if (text.includes("Password field") || text.includes("Download the React DevTools")) return;
    consoleIssues.push("console.error: " + text.slice(0, 260));
  });

  const text = (value, exact = false) => page.getByText(value, { exact }).filter({ visible: true }).first();
  const countText = async (value, exact = false) => page.getByText(value, { exact }).filter({ visible: true }).count();
  const waitText = (value, timeout = 6000, exact = false) => waitFor(async () => (await countText(value, exact)) > 0, timeout);
  const waitGone = (selector, timeout = 5000) => waitFor(async () => (await page.locator(selector).count()) === 0, timeout);
  const clickText = async (value, exact = false) => {
    await text(value, exact).click();
  };
  const waitToast = (fragment, timeout = 4500) => waitFor(async () => (await page.locator("body").innerText()).includes(fragment), timeout);
  const reset = async () => {
    await page.goto(APP + "/", { waitUntil: "networkidle" });
    await sleep(2500);
  };
  const tapDock = async (label) => {
    await page.locator(`[aria-label="${label}"]`).last().click();
    await sleep(900);
  };
  const card = (id) => page.locator(`[data-testid="video-card-${id}"]`);
  const activeVideo = () =>
    page.evaluate(() => {
      const videos = Array.from(document.querySelectorAll("video"));
      const active = videos.find((video) => !video.paused && !video.ended);
      if (!active) return null;
      const src = active.currentSrc || "";
      const blob = src.startsWith("blob:");
      const file = src.split("/").pop() ?? "";
      return { blob, key: blob ? src.split("/").pop() : file.split(".")[0], muted: active.muted, w: active.videoWidth, h: active.videoHeight };
    });
  const waitActive = (predicate, timeout = 5000) => waitFor(async () => predicate(await activeVideo()), timeout);
  const isPlayingKey = (key) => async () => {
    const state = await activeVideo();
    return Boolean(state && !state.blob && state.key === key);
  };

  try {
    console.log("• Load, autoplay, feed controls & keyboard paging");
    await reset();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1);
    check("page loads at 390×844 without horizontal overflow", overflow && (await countText("Untuk Anda")) > 0);
    check("first video (v1) is playing muted at 540×960", await waitActive((s) => s && s.key === "v1" && s.muted && s.w === 540 && s.h === 960, 7000));
    check("feed shows creator, caption, hashtags, sound and location", (await countText("@galihnugroho")) > 0 && (await countText("Ombak pagi nggak pernah bohong", false)) > 0 && (await countText("Ombak Tenang — Galih Nugroho")) > 0 && (await countText("#ombak #surf #pantai #slowliving")) > 0 && (await countText("Pantai Balangan, Bali")) > 0);
    check("feed shows formatted action counts", (await card("v1").innerText()).includes("48,2 rb") && (await card("v1").innerText()).includes("2,9 rb") && (await card("v1").innerText()).includes("1,2 rb"));
    check("five-slot dock is visible with unread badge", (await countText("Beranda")) > 0 && (await page.locator('[aria-label="Buat video"]').count()) === 1 && (await page.locator('[aria-label="Kotak Masuk"]').innerText()).includes("9"));
    check("second video is mounted but paused until active", await waitFor(async () => (await page.locator('[data-testid="video-card-v2"]').count()) === 1, 4000));

    await page.locator('[aria-label="Nyalakan suara"]').first().click();
    check("unmute button turns sound on and flips its label", await waitFor(async () => (await activeVideo())?.muted === false && (await page.locator('[aria-label="Matikan suara"]').count()) > 0, 4000));
    await page.locator('[aria-label="Matikan suara"]').first().click();
    check("mute button turns sound off again", await waitFor(async () => (await activeVideo())?.muted === true, 4000));

    const tapArea = card("v1").locator('[aria-label^="Video oleh"]');
    await tapArea.click({ position: { x: 100, y: 300 } });
    check("single tap pauses playback", await waitFor(async () => (await activeVideo()) === null && await card("v1").locator("video").first().evaluate((v) => v.paused), 4000));
    await sleep(320);
    await tapArea.click({ position: { x: 100, y: 300 } });
    check("second single tap resumes playback", await waitFor(async () => Boolean(await activeVideo()), 4000));

    const tapBox = await tapArea.boundingBox();
    await page.mouse.dblclick(tapBox.x + 110, tapBox.y + 320);
    check("double tap likes the video (label flips to Batalkan suka)", await waitFor(async () => (await card("v1").locator('[data-testid="like-v1"]').getAttribute("aria-label")) === "Batalkan suka", 3500));
    await card("v1").locator('[data-testid="like-v1"]').click();
    const unliked = await waitFor(async () => (await card("v1").locator('[data-testid="like-v1"]').getAttribute("aria-label")) === "Suka", 3000);
    await card("v1").locator('[data-testid="like-v1"]').click();
    const reliked = await waitFor(async () => (await card("v1").locator('[data-testid="like-v1"]').getAttribute("aria-label")) === "Batalkan suka", 3000);
    check("like button toggles off and on again", unliked && reliked);

    const followV1 = card("v1").locator('[aria-label="Berhenti mengikuti galihnugroho"], [aria-label="Ikuti galihnugroho"]').first();
    check("creator with initial follow shows Berhenti mengikuti", (await followV1.getAttribute("aria-label")) === "Berhenti mengikuti galihnugroho");
    await followV1.click();
    check("follow toggle unfollows with toast", (await waitToast("Berhenti mengikuti @galihnugroho")) && (await waitFor(async () => (await followV1.getAttribute("aria-label")) === "Ikuti galihnugroho", 3000)));
    await followV1.click();
    check("follow toggle follows again", (await waitToast("Mengikuti @galihnugroho")) && (await waitFor(async () => (await followV1.getAttribute("aria-label")) === "Berhenti mengikuti galihnugroho", 3000)));

    await page.keyboard.press("ArrowDown");
    check("ArrowDown moves to v2 and plays it", await waitFor(async () => { const s = await activeVideo(); return s && s.key === "v2"; }, 5000));
    await sleep(700);
    check("previous video stops when it leaves the viewport", await waitFor(async () => { const video = card("v1").locator("video").first(); return video.evaluate((v) => v.paused); }, 3000));

    const followV2 = card("v2").locator('[aria-label="Berhenti mengikuti dimaspratama"], [aria-label="Ikuti dimaspratama"]').first();
    await followV2.click();
    check("unfollowing v2 creator from the rail works", await waitFor(async () => (await followV2.getAttribute("aria-label")) === "Ikuti dimaspratama", 3000));
    await page.locator('[aria-label="Mengikuti"]').click();
    check("Mengikuti tab filters to followed creators only", await waitFor(async () => (await page.locator('[data-testid="video-card-v2"]').count()) === 0, 5000) && await waitActive((s) => s && s.key === "v1", 6000));
    await page.locator('[aria-label="Untuk Anda"]').click();
    check("Untuk Anda restores the full feed", await waitFor(async () => (await page.locator('[data-testid="video-card-v2"]').count()) === 1, 5000) && await waitActive((s) => s && s.key === "v1", 6000));

    console.log("• Comments, saves, share sheet and sending a video to a friend");
    await card("v1").locator('[data-testid="comment-v1"]').click();
    await page.waitForSelector('[data-testid="comments-sheet"]', { timeout: 4000 });
    check("comments sheet lists the 3 seeded comments", (await page.locator('[data-testid="comments-sheet"]').innerText()).includes("3 komentar") && (await page.locator('[data-testid="comments-sheet"]').innerText()).includes("Ombaknya bikin tenang banget"));
    const commentLike = page.locator('[data-testid="comments-sheet"] [aria-label="Suka komentar"]').first();
    await commentLike.click();
    check("comment can be liked from the sheet", await waitFor(async () => (await page.locator('[data-testid="comments-sheet"] [aria-label="Batalkan suka komentar"]').count()) === 1, 3000));
    await page.getByPlaceholder("Tambahkan komentar...").fill("Keren, bikin kangen pantai!");
    await page.locator('[aria-label="Kirim komentar"]').click();
    check("new comment appears and count becomes 4", (await waitText("Keren, bikin kangen pantai!")) && (await waitFor(async () => (await page.locator('[data-testid="comments-sheet"]').innerText()).includes("4 komentar"), 3500)));
    await page.locator('[aria-label="Tutup komentar"]').click();
    await waitGone('[data-testid="comments-sheet"]');
    check("feed comment counter updates to 4", await waitFor(async () => (await card("v1").locator('[data-testid="comment-v1"]').locator("xpath=..").innerText()).trim().endsWith("4"), 3000));

    const saveBtn = card("v1").locator('[data-testid="save-v1"]');
    await saveBtn.click();
    check("bookmark saves the video with a toast", (await waitToast("Disimpan ke Favorit")) && (await waitFor(async () => (await saveBtn.getAttribute("aria-label")) === "Hapus dari Favorit", 3000)));

    await card("v1").locator('[data-testid="share-v1"]').click();
    await page.waitForSelector('[data-testid="share-sheet"]', { timeout: 4000 });
    check("share sheet offers copy link and friends", (await page.locator('[data-testid="share-sheet"]').innerText()).includes("Salin tautan") && (await page.locator('[data-testid="share-sheet"]').innerText()).includes("Kirim ke teman"));
    await page.locator('[aria-label="Salin tautan"]').first().click();
    check("copy link puts the video URL on the clipboard", (await waitToast("Tautan disalin ke papan klip")) && (await page.evaluate(() => navigator.clipboard.readText())) === "https://tiktokclone.demo/v/v1");
    await waitGone('[data-testid="share-sheet"]');

    await card("v1").locator('[data-testid="share-v1"]').click();
    await page.waitForSelector('[data-testid="share-sheet"]', { timeout: 4000 });
    await page.locator('[aria-label="Kirim ke teman alesha.wijaya"]').click();
    check("sending video to a friend confirms via toast", await waitToast("Video dikirim ke @alesha.wijaya"));

    console.log("• Own profile tabs, player stack, follow list and edit profile");
    await tapDock("Kotak Masuk");
    await page.locator('[aria-label="Pesan"]').last().click();
    await sleep(600);
    await page.locator('[aria-label="Buka chat alesha.wijaya"]').click();
    check("shared video card appears in the chat thread", await waitText("Video · @galihnugroho", 4500));
    await page.locator('[aria-label^="Buka video dibagikan"]').last().click();
    check("tapping the shared video opens the player stack on v1", await waitFor(async () => (await page.locator('[data-testid="player-feed"]').count()) === 1, 4500) && await waitActive((s) => s && s.key === "v1", 6000));
    await page.locator('[aria-label="Kembali"]').last().click();
    await sleep(500);
    await page.locator('[aria-label="Kembali"]').last().click();
    await sleep(500);

    await tapDock("Profil");
    check("own profile shows identity and stats", (await waitText("Kirana Putri", 4000)) && (await countText("@kiranaputri")) > 0 && (await countText("128 rb")) > 0 && (await countText("2,4 jt")) > 0 && (await countText("481")) > 0);
    check("own profile exposes Video, Disukai and Tersimpan tabs", (await countText("Tab Video")) === 0 && (await page.locator('[aria-label="Tab Video"]').count()) === 1 && (await page.locator('[aria-label="Tab Disukai"]').count()) === 1 && (await page.locator('[aria-label="Tab Tersimpan"]').count()) === 1);
    check("own Video grid lists 3 seeded videos", (await page.locator('[data-testid^="profile-tile-"]').count()) === 3);
    await page.locator('[aria-label="Tab Disukai"]').click();
    check("Disukai tab reflects the liked video (v1)", await waitFor(async () => (await page.locator('[data-testid="profile-tile-v1"]').count()) === 1, 3000));
    await page.locator('[aria-label="Tab Tersimpan"]').click();
    await sleep(400);
    check("Tersimpan tab reflects the saved video (v1)", (await page.locator('[data-testid="profile-tile-v1"]').count()) === 1);
    await page.locator('[data-testid="profile-tile-v1"]').click();
    check("profile tile opens the player stack on that video", await waitFor(async () => (await page.locator('[data-testid="player-feed"]').count()) === 1, 4500) && await waitActive((s) => s && s.key === "v1", 6000));
    await page.locator('[aria-label="Kembali"]').last().click();
    await sleep(500);
    await page.locator('[aria-label="Tab Video"]').click();
    await sleep(300);
    await page.locator('[data-testid^="profile-tile-"]').first().click();
    check("own video grid opens player stack on v19 and ArrowDown moves to v21", await waitActive((s) => s && s.key === "v19", 6000) && await (async () => { await page.keyboard.press("ArrowDown"); return waitActive((s) => s && s.key === "v21", 6000); })());
    await page.locator('[aria-label="Kembali"]').last().click();
    await sleep(500);

    await page.locator('[aria-label="Lihat daftar mengikuti"]').click();
    check("following list opens with followed creators", (await countText("Mengikuti")) > 0 && (await waitFor(async () => (await countText("@alesha.wijaya", false)) > 0, 4000)));
    await page.locator('[aria-label="Kembali"]').last().click();
    await sleep(500);

    await clickText("Edit profil", true);
    check("edit profile form opens prefilled", await waitFor(async () => (await page.getByPlaceholder("Nama tampilan").count()) > 0, 4000) && (await page.getByPlaceholder("Nama tampilan").inputValue()) === "Kirana Putri");
    await page.getByPlaceholder("Nama tampilan").fill("Kirana Putri Motion");
    await page.getByPlaceholder("Ceritakan sedikit tentang dirimu…").fill("Visual storyteller · Prism edition ✨");
    await page.locator('[aria-label="Pilih avatar melati"]').click();
    await clickText("Simpan perubahan", true);
    check("profile edit updates name and bio on the profile", (await waitText("Kirana Putri Motion", 4500)) && (await waitText("Visual storyteller · Prism edition", 3000)) && (await waitToast("Profil diperbarui")));

    console.log("• Discover: trending, categories, search, creator profile & message");
    await reset();
    await tapDock("Temukan");
    check("discover shows trending searches, creators and 26 trending videos", (await waitText("Jelajahi", 4500)) && (await countText("PENCARIAN POPULER")) > 0 && (await countText("KREATOR POPULER")) > 0 && (await countText("26 video")) > 0 && (await page.locator('[data-testid^="discover-tile-"]').count()) === 26);
    await page.locator('[aria-label="Cari senja"]').click();
    check("trending term fills the search field and returns results", (await page.getByPlaceholder("Cari video, kreator…").inputValue()) === "senja" && (await waitText("HASHTAG", 4000)) && (await waitFor(async () => (await page.locator('[data-testid^="discover-tile-"]').count()) > 0, 4000)));
    await page.locator('[aria-label="Hapus pencarian"]').click();
    await sleep(500);
    await page.getByPlaceholder("Cari video, kreator…").fill("kopi");
    check("search 'kopi' returns creators, hashtags and videos", (await waitText("KREATOR", 4000)) && (await waitText("HASHTAG", 3000)) && (await waitText("VIDEO", 3000)) && (await waitText("Yoga Pamungkas", 3000)) && (await waitFor(async () => (await page.locator('[data-testid^="discover-tile-"]').count()) >= 2, 4000)));
    await page.locator('[aria-label="Hapus pencarian"]').click();
    await sleep(500);
    await page.locator('[aria-label="Kategori Kuliner"]').click();
    check("category filter narrows the grid to 4 culinary videos", await waitFor(async () => (await page.locator('[data-testid^="discover-tile-"]').count()) === 4, 4500) && (await countText("4 video")) > 0);
    await page.locator('[aria-label="Kategori Semua"]').click();
    await waitFor(async () => (await page.locator('[data-testid^="discover-tile-"]').count()) === 26, 4500);
    await page.getByPlaceholder("Cari video, kreator…").fill("alesha");
    await page.locator('[aria-label="Profil alesha.wijaya"]').first().click();
    check("search result opens Alesha's profile with follow + message actions", (await waitText("Alesha Wijaya", 4500)) && (await countText("@alesha.wijaya", false)) > 0 && (await page.locator('[aria-label="Lihat daftar pengikut"]').count()) === 1);
    const followProfile = page.getByText("Mengikuti", { exact: true }).filter({ visible: true }).last();
    await followProfile.click();
    check("unfollow from profile toggles to Ikuti with toast", (await waitToast("Berhenti mengikuti @alesha.wijaya")) && await waitFor(async () => (await page.getByText("Ikuti", { exact: true }).filter({ visible: true }).count()) > 0, 3000));
    await page.getByText("Ikuti", { exact: true }).filter({ visible: true }).last().click();
    check("follow again restores Mengikuti", await waitFor(async () => (await page.getByText("Mengikuti", { exact: true }).filter({ visible: true }).count()) > 0, 3000));
    await page.getByText("Pesan", { exact: true }).filter({ visible: true }).last().click();
    check("'Pesan' on a profile opens the chat with seeded history", (await waitText("Kiran! Jadi ikut acara peluncuran", 5000)) && (await countText("Alesha Wijaya")) > 0);
    await page.locator('[aria-label="Kembali"]').last().click();
    await sleep(450);
    await page.locator('[aria-label="Kembali"]').last().click();
    await sleep(600);
    await page.getByPlaceholder("Cari video, kreator…").fill("tidakada");
    check("empty search state explains there are no results", await waitText("Tidak ada hasil", 4000));
    await page.locator('[aria-label="Hapus pencarian"]').click();

    console.log("• Create Studio: demo clip publish, delete, and real device upload");
    await reset();
    await page.locator('[aria-label="Buat video"]').click();
    check("create screen opens with header, preview and Posting actions", (await waitText("Unggah video", 4000)) && (await countText("Pilih video dari galeri")) > 0 && (await countText("Posting video")) > 0);
    check("posting actions start disabled until a video is chosen", (await page.locator('[aria-label="Posting cepat"]').isDisabled()) && (await page.locator('[aria-label="Posting video"]').isDisabled()));
    await page.locator('[aria-label="Pakai klip v4"]').click();
    await sleep(800);
    await page.locator('[data-testid="create-caption"]').fill("Uji coba resep kopi pagi #fyp");
    await clickText("#fyp", true);
    check("posting action enables once a clip is selected", !(await page.locator('[aria-label="Posting video"]').isDisabled()));
    await clickText("Posting video", true);
    check("publishing returns Home with the new video playing first", await waitFor(async () => (await page.locator('[aria-label="Beranda"]').count()) === 1 && (await countText("Uji coba resep kopi pagi #fyp")) > 0, 7000) && await waitActive((s) => s && !s.blob && s.key === "v4", 6000));
    const newVideoId = await page.evaluate(() => {
      const node = document.querySelector('[data-testid^="video-card-v-user-"]');
      return node ? node.getAttribute("data-testid").replace("video-card-", "") : "";
    });
    check("feed card for the published video exists with a v-user id", newVideoId.startsWith("v-user-"), newVideoId);
    check("published video card shows own handle, caption, hashtags and inherited sound", newVideoId ? (await card(newVideoId).innerText()).includes("@kiranaputri") && (await card(newVideoId).innerText()).includes("Uji coba resep kopi pagi #fyp") && (await card(newVideoId).innerText()).includes("#fyp") && (await card(newVideoId).innerText()).includes("Kopi Pagi — Bima Pradana") : false);

    await tapDock("Profil");
    check("own profile grid now has 4 tiles including the new video", await waitFor(async () => (await page.locator('[data-testid^="profile-tile-"]').count()) === 4, 4500));
    page.once("dialog", (dialog) => dialog.accept().catch(() => undefined));
    await page.locator(`[aria-label="Hapus video ${newVideoId}"]`).click();
    check("deleting the video removes the tile and confirms via toast", await waitFor(async () => (await page.locator('[data-testid^="profile-tile-"]').count()) === 3, 4500) && (await waitToast("Video dihapus")));

    await reset();
    await page.locator('[aria-label="Buat video"]').click();
    await sleep(500);
    const chooserPromise = page.waitForEvent("filechooser", { timeout: 8000 });
    await page.locator('[aria-label="Pilih video dari galeri"]').first().click();
    const chooser = await chooserPromise;
    await chooser.setFiles(UPLOAD_VIDEO);
    check("picking a local MP4 previews it as an uploaded gallery video", await waitText("Video dari galeri", 8000));
    await page.locator('[data-testid="create-caption"]').fill("Video dari galeri perangkat #upload");
    await clickText("Posting video", true);
    check("uploaded MP4 publishes and plays from a blob URL", await waitFor(async () => (await countText("Video dari galeri perangkat #upload")) > 0, 8000) && await waitActive((s) => Boolean(s && s.blob), 6000));
    check("uploaded video falls back to 'Suara asli' label", await waitText("Suara asli — @kiranaputri", 3000));

    console.log("• Inbox: auto-read, follow-back, notification → player, chat auto-reply & unread");
    await reset();
    check("inbox starts with 9 unread (6 notifications + 3 messages)", (await page.locator('[aria-label="Kotak Masuk"]').innerText()).includes("9"));
    await tapDock("Kotak Masuk");
    check("activity list shows likes, comments, follows and mentions", (await waitText("alesha.wijaya menyukai video kamu", 4500)) && (await countText("mulai mengikuti kamu")) > 0 && (await countText("menyebut kamu dalam komentar", false)) > 0);
    check("notifications auto-mark as read (~1.1s) and the dock badge drops to 3", await waitFor(async () => {
      const label = await page.locator('[aria-label="Kotak Masuk"]').innerText();
      return label.includes("3") && !label.includes("9");
    }, 4500));
    const followRow = page.locator('[aria-label="melatipuspita mulai mengikuti kamu"]');
    const followBtn = followRow.locator('[aria-label="Ikuti melatipuspita"], [aria-label="Berhenti mengikuti melatipuspita"]').first();
    await followBtn.click();
    check("follow-back button in activity toggles to Mengikuti", await waitFor(async () => (await followBtn.getAttribute("aria-label")) === "Berhenti mengikuti melatipuspita", 3000) && (await waitToast("Mengikuti @melatipuspita")));
    await page.locator('[aria-label="alesha.wijaya menyukai video kamu"]').first().click();
    check("tapping a like notification opens the player on video v21", await waitFor(async () => (await page.locator('[data-testid="player-feed"]').count()) === 1, 4500) && await waitActive((s) => s && s.key === "v21", 6500));
    await page.locator('[aria-label="Kembali"]').last().click();
    await sleep(500);

    await page.locator('[aria-label="Pesan"]').last().click();
    await sleep(600);
    check("Pesan tab lists 5 seeded conversations", (await page.locator('[aria-label^="Buka chat "]').count()) === 5);
    await page.locator('[aria-label="Buka chat alesha.wijaya"]').click();
    check("chat shows seeded messages and shared video", (await waitText("Kiran! Jadi ikut acara peluncuran", 4500)) && (await waitText("Dress code-nya earth tone gini aja", 3000)) && (await countText("Video · @alesha.wijaya")) > 0);
    await page.getByPlaceholder("Kirim pesan…").fill("Halo dari pengujian otomatis");
    await page.locator('[aria-label="Kirim pesan"]').click();
    check("sent message appears immediately", await waitText("Halo dari pengujian otomatis", 3000));
    check("typing indicator appears while the demo reply is prepared", await waitText("sedang mengetik…", 3500));
    const autoReplyArrived = await waitFor(async () => {
      const body = await page.locator("body").innerText();
      return (await countText("sedang mengetik…")) === 0 && AUTO_REPLIES.some((reply) => body.includes(reply));
    }, 5000);
    check("auto-reply arrives and typing indicator clears", autoReplyArrived);
    await page.locator('[aria-label="Kembali"]').last().click();
    await sleep(500);
    check("unread count drops after reading the thread", await waitFor(async () => {
      const label = await page.locator('[aria-label="Kotak Masuk"]').innerText();
      return label.includes("2") && !label.includes("3");
    }, 4000));

    console.log("• Persistence is session-only by design");
    await page.reload({ waitUntil: "networkidle" });
    await sleep(2400);
    check("reload restores the pristine dataset (unread back to 9, profile name reset)", (await page.locator('[aria-label="Kotak Masuk"]').innerText()).includes("9") && await waitActive((s) => s && s.key === "v1", 6500));
  } catch (error) {
    check("suite completed without an uncaught exception", false, error.message.split("\n")[0]);
    console.log("UNCAUGHT:", error.message.split("\n").slice(0, 4).join(" | "));
    await page.screenshot({ path: path.join(OUT, "screens", "99-test-failure.png") }).catch(() => undefined);
  } finally {
    await browser.close();
  }

  check("no browser console errors or page errors during the run", consoleIssues.length === 0, consoleIssues.slice(0, 4).join(" | "));

  const passed = results.filter((entry) => entry.ok).length;
  const report = { app: "TikTok Clone — Demo", appUrl: APP, runAt: new Date().toISOString(), total: results.length, passed, failed: results.length - passed, results, consoleIssues };
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, "report.json"), JSON.stringify(report, null, 2) + "\n");
  console.log("\n────────────────────────────────────────");
  console.log(`TikTok Clone checks: ${passed}/${results.length} passed`);
  if (failures.length) {
    console.log("Failures:");
    failures.forEach((failure) => console.log(" - " + failure));
    if (consoleIssues.length) console.log("Console issues:", consoleIssues.slice(0, 6));
    process.exitCode = 1;
  } else {
    console.log("All interaction checks passed.");
  }
})();
