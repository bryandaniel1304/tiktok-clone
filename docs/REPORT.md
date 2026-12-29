# QA Report — TikTok Clone (Demo)

**Date:** 29 December 2026 · **Project:** `Project/tiktok clone`
**Stack:** Expo SDK 58 · React Native 0.88.2 · React 19.3 · expo-video 58 · TypeScript 6 strict ·
Node 22.23.5 · Google Chrome (headed, via Playwright) · macOS.
**Preview:** http://localhost:8090 (static web build in `app/dist`, served from port 8090).

## 1. Verification summary

| Gate | Command | Result |
| --- | --- | --- |
| Typecheck | `cd app && npm run typecheck` | clean |
| Web export | `npm run export:web` | success — 26 MB dist incl. 26 MP4s, 26 posters, JS bundle |
| iOS JS bundle | `npx expo export --platform ios --output-dir dist-ios` | success (Hermes bundle; output removed after check) |
| Android JS bundle | `npx expo export --platform android --output-dir dist-android` | success (output removed after check) |
| UI interaction suite | `node scripts/test-clone.cjs` | **73 / 73 checks pass** at 390 × 844 |
| Visual capture | `node scripts/capture-clone.cjs` | **19 PNGs** (17 mobile @2x + 2 desktop), zero console/page errors |
| Browser console & page errors | suite + capture | none (`consoleIssues: []`) |
| CI workflow | `.github/workflows/ci.yml` | typecheck + web/iOS/Android exports |

Run artifact: [`report.json`](report.json). Captures: [`screens/`](screens).

## 2. What the UI suite proved (73 checks)

| Stage | Verified behaviour |
| --- | --- |
| Load, autoplay, playback controls, keyboard paging | first card v1 plays muted in a real `<video>` at 540×960; metadata/caption/hashtags/sound/location visible; counts formatted (`48,2 rb`, `2,9 rb`, `1,2 rb`); 5-slot dock with badge 9; v2 mounted but paused; unmute → `video.muted === false` + label flips; mute again; single tap pauses; second tap resumes; **double-tap likes** (label flips) and like button toggles off/on; follow badge unfollows/follows with toasts; `ArrowDown` moves playback to v2 and pauses v1; unfollowing v2's creator removes dimaspratama videos from **Mengikuti** while the feed keeps playing; **Untuk Anda** restores v2 |
| Comments, bookmarks, share sheet & friend send | sheet shows 3 seeded comments; comment like toggles; adding "Keren, bikin kangen pantai!" appends comment + title becomes “4 komentar”; feed rail counter updates to 4; save toggles with toast + label; share sheet lists actions and 6 friends; **Salin tautan** yields `https://tiktokclone.demo/v/v1` on clipboard + toast; **Kirim ke teman alesha.wijaya** produces a video message card in the chat; opening that card launches the player stack on v1 |
| Own profile, tabs, player stack, follow list, edit | stats (128 rb / 2,4 jt / 481 after one unfollow); tabs Video/Disukai/Tersimpan; 3 seeded own videos; Disukai + Tersimpan each show the liked/saved v1; tile opens the player stack on that video; own grid player starts on v19 and `ArrowDown` plays v21; following list shows followed creators (Alesha present); Edit profile prefilled, change name/bio/avatar, save → profile updates + toast |
| Discover & search | trending list, popular creators, 26-video grid; trending chip “senja” fills the search; search “kopi” returns KREATOR/HASHTAG/VIDEO sections incl. Yoga Pamungkas & 2+ matching tiles; category **Kuliner** narrows to 4 tiles, **Semua** restores 26; searching “alesha” → profile with follow + Pesan; unfollow/follow from profile toggles with toasts; Pesan opens the seeded Alesha thread; no-result query shows the empty state |
| Create Studio | header + preview + Posting actions; Posting actions disabled until a clip is selected; selecting demo clip **v4** enables posting; caption + `#fyp` chip → publish lands Home with a new `v-user-…` card playing first, showing `@kiranaputri`, caption, hashtags, inherited sound “Kopi Pagi — Bima Pradana”; own profile now has 4 tiles; delete (confirm dialog) restores 3 tiles + “Video dihapus” toast; **device upload**: file chooser MP4 (`v8.mp4`) shows “Video dari galeri”, publishes, plays from a `blob:` URL, and shows “Suara asli — @kiranaputri” |
| Inbox — Aktivitas | badge starts at 9 (6 notifications + 3 messages); activity rows include like/comment/follow/mention; notifications auto-mark read after ~1.1 s → dock badge 9 → 3; follow-back on melatipuspita's follow toggles to Mengikuti with toast; tapping Alesha's like notification opens the player on v21 |
| Inbox — Pesan & Chat | Pesan tab lists 5 conversations; Alesha thread shows seeded messages and shared video card; sending “Halo dari pengujian otomatis” appends instantly; `sedang mengetik…` appears; it clears when an auto-reply from the curated pool arrives; reading the thread drops unread from 3 to 2 |
| Session-only behaviour | reload restores the pristine dataset: unread back to 9 and v1 playing first again |

## 3. Build pipeline highlights

- **Video pipeline:** 17 Mixkit 720p vertical clips + 9 generated photo-motion clips → trimmed to 10–12 s
  and encoded to 540×960 @ 24 fps H.264 CRF 27–32 with AAC 64 kbps music beds → **17.7 MB total** (26 files).
  Each has a 540×960 JPEG poster (1.5 MB total). 8 original synthesiser beds (Python/numpy) are muxed in
  as audio, so mute/unmute has real sound.
- **Static media:** `app/src/assets.ts` (auto-generated) maps `/videos/vN.mp4`, `/images/posters/vN.jpg` and
  `/images/avatars/*.jpg` to `require()`s; posters are reused both as video posters and sound covers.
  Uploaded videos bypass the map via a `{ uri }` source; their grids fall back to a styled placeholder.
- **Data:** 12 users, 26 videos, 65 comments, 14 notifications (6 unread), 5 conversations / 18 messages,
  8 sounds, 8 trending searches, 9 categories, 8 hashtag chips — all in `app/src/data/mock-data.json`.

## 4. Defects found during self-QA and fixed

| # | Finding | Fix |
| --- | --- | --- |
| 1 | Metro refused to bundle `shared/mock-data.json` outside the Expo project root | Moved the canonical dataset to `app/src/data/mock-data.json` and imported it relatively |
| 2 | Home top bar overlapped at 390 px (“TikTok CLONE DEMO” collided with the center tabs) | Dropped the Demo pill on Home, smaller wordmark, tabs absolutely centered, left/right groups `box-none` |
| 3 | Own profile logo was clipped in a 40 px slot | Widened the left header slot (70 px) with left alignment |
| 4 | “Pin” badge sat on top of the like count on the first profile tile | Removed the overlapping pin; play-count text is clean |
| 5 | Discover search placeholder truncated mid-word on 390 px | Shortened to “Cari video, kreator…” |
| 6 | Single “Video” tab on other creators’ profiles drew a full-width underline | Centered a fixed-width tab when viewing someone else |
| 7 | Two buttons shared the accessible name “Posting video” in Create Studio | Header action renamed “Posting cepat”; bottom submit keeps “Posting video”; disabled states now verified |
| 8 | **expo-video on web** surfaced unhandled `AbortError: play() request was interrupted…` when a preview unmounted or paused mid-start (reported as page errors) | Added `useLayoutEffect` pause-on-unmount for both card and preview players plus a narrow `unhandledrejection` filter for that exact expo-video message only |
| 9 | Newly uploaded 0-like video showed a bookmark count of 1 | `saveCount` baseline is now 0 when likes are 0 |
| 10 | Feed keyboard listener in Home could scroll both Home and an overlaid Player stack | `FeedList` receives `listenKeys={stack.length === 0}` from Home |
| 11 | Double-tap conflicted with single-tap pause (first tap paused immediately) | Single tap waits 270 ms; a second tap within 320 ms cancels it and likes with a heart burst |
| 12 | Test selector pitfalls (not product bugs): two Alesha like notifications (use first), two shared video cards in chat (use last to open the newly sent v1), following count is 481 after an unfollow, avatar option labels omit the `.jpg` | Suite assertions corrected accordingly |

Final typecheck, UI suite and screenshot capture were run after these fixes (and the capture was re-run after
the cosmetic profile-tab tweak).

## 5. Screenshot index (`docs/screens/`, 19 files)

| File | Screen |
| --- | --- |
| `00-home.png` | For You feed: ocean clip, top tabs, rail actions, caption block, dock |
| `01-home-second.png` | Second video (waterfall) after `ArrowDown` |
| `02-comments.png` | Comments sheet with a freshly added comment |
| `03-share.png` | Share sheet: copy link / share / send to friends |
| `04-following.png` | Mengikuti feed (followed creators only) |
| `05-discover.png` | Jelajahi: trending searches, creator cards, category chips, grid |
| `06-discover-search.png` | Search results for “kopi” (creators, hashtags, videos) |
| `07-user-profile.png` | Another creator’s profile (Alesha) with follow + Pesan |
| `08-inbox.png` | Aktivitas list (auto-read state) |
| `09-messages.png` | Pesan conversation list |
| `10-chat.png` | Chat thread with seeded shared video card |
| `11-profile.png` | Own profile: stats, tabs, 3-video grid |
| `12-profile-liked-empty.png` | Disukai empty state |
| `13-player-from-profile.png` | Player stack opened from the profile grid |
| `14-edit-profile.png` | Edit profile form + avatar picker |
| `15-create-empty.png` | Unggah video: empty preview + demo clip strip |
| `16-create-selected.png` | Create Studio with demo clip v6 selected, caption + hashtags |
| `17-desktop-home.png` | Desktop 1280×800: centered 480 px app frame, For You feed |
| `18-desktop-discover.png` | Desktop 1280×800: Discover |

## 6. Honest gaps & residual risks

1. **Clone ≠ product.** No backend/auth; all state is in-memory and resets on reload; uploaded videos are
   blob URLs that disappear at reload. The separate `prism-mobile` project is the real-backend sibling.
2. **Native runtime not exercised on hardware.** iOS/Android bundles compile & export; the full interaction
   suite and all visual captures ran on the web target in Chromium (390×844 + desktop). Autoplay, audio and
   file-picker behaviour on real iOS/Android may differ.
3. **Media licensing.** 17 videos are Mixkit free-licence stock clips embedded in the repo (fine for a demo,
   review before commercial redistribution); 9 clips derive from Unsplash photos used in the earlier clone;
   audio beds are original. Avatars come from the earlier clone dataset. See `docs/SOURCES.md`.
4. **Demo interactions.** Chat replies are scripted; notifications are seeded and do not receive new ones
   from your actions; follower lists for seeded accounts are deterministic samples, not a real social graph;
   counts are static seeds plus local +1 deltas.
5. **Feature gaps vs real TikTok:** no account system, camera recorder, editing/filters/covers, multi-clip
   uploads, comment replies, gifts/live, duet/stitch, push notifications, settings, dark/light switch, or
   personalised ranking.
6. **Web media quirks.** Browsers block unmuted autoplay, so clips start muted and require a tap to unmute.
   The app installs a narrow global handler for one benign expo-video AbortError on web; native builds are
   unaffected by that handler.
7. **Test tooling external.** The UI suite resolves Playwright from the local skill install via `NODE_PATH`
   and expects the static build served at `http://localhost:8090`; it is not wired into CI (CI covers
   typecheck + all three bundle exports).
8. **Repo media weight.** `app/assets` is ~20 MB (videos dominate); `app/dist` (26 MB) is generated and
   gitignored.
