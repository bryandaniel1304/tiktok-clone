# TikTok Clone — Demo

[![CI](https://github.com/bryandaniel1304/tiktok-clone/actions/workflows/ci.yml/badge.svg)](https://github.com/bryandaniel1304/tiktok-clone/actions/workflows/ci.yml)

A **working short-video social app clone**: a full-screen vertical video feed with autoplay, double-tap to
like, comments, bookmarks, shares and sending videos to friends, creator profiles, search & discovery,
uploading a video (from the device gallery or a demo clip), an activity inbox with real follow-back, and
1:1 direct messages with an auto-reply demo partner.

Built as one **Expo SDK 58** codebase for **iOS, Android and web** (React Native 0.88 + React 19 + TypeScript
strict). The web build is verified end-to-end and is what the preview server serves at
**http://localhost:8090**.

> **Demo / education only.** This project is not affiliated with, sponsored by, or endorsed by TikTok or
> ByteDance. It uses no TikTok APIs, private data or accounts. The `TikTok` wordmark in the UI is an
> unofficial text-style homage for a learning clone; the bundled demo videos come from Mixkit free-license
> stock clips and clips generated from the earlier clone's Unsplash photos. Do not publish this as an
> official TikTok app or with third-party assets you do not have rights to use.

## Preview

```bash
cd app
npm install
npx expo start          # scan the QR with Expo Go (iOS/Android) or press w for web
# or build the static web preview that this repo's tests/captures use:
npm run export:web
python3 -m http.server 8090 -d dist    # http://localhost:8090
```

The preview from this session is already running at **http://localhost:8090** (static web build in
`app/dist`, 390 × 844 mobile viewport; desktop browsers show the app centered in a 480 px phone frame).
There is no login — the demo identity is **@kiranaputri**, and every creator profile can be visited.

## What works

| Area | Behaviour |
| --- | --- |
| **For You feed** | Full-screen 9:16 MP4 videos (26 local videos), muted autoplay of only the active card, tap to pause/resume, unmute/mute, loop, vertical snap scrolling, `ArrowUp / ArrowDown` keyboard paging on web, double-tap heart + like, like/save counts, creator follow badge |
| **Following feed** | Strictly videos from creators you follow; unfollowing in the rail removes their videos immediately; friendly empty state when nothing is followed |
| **Video metadata** | `@handle` + verified tick, caption with `selengkapnya` expand, hashtags, sound ticker (`title — artist`) with spinning disc, location chip, `REEL`-style count formatting in Indonesian (`48,2 rb`, `2,4 jt`) |
| **Comments sheet** | Seeded comments per video, likes on comments, live composer (300 char), instant list + counter update, empty state, keyboard-friendly `Enter` to send |
| **Save / Share** | Bookmark toggles Favorit with toast; share sheet copies `https://tiktokclone.demo/v/<id>` to the clipboard, opens native share (fallback copy), and **sends the video into a friend's chat** as a real video message card |
| **Discover** | Trending searches with view counts, popular creator cards with inline follow, category chips (Semua, Alam, Travel, Kuliner, Kota, Fesyen, Interior, Seni, Lifestyle), two-column trending grid (26 tiles), debounced live search across videos, creators and hashtags with clear empty state |
| **Creator profiles** | Own & other profiles, avatar, verified name, handle, stats (Mengikuti / Pengikut / Suka), bio, follow/unfollow, Pesan, share; 3-column video grid with play counts, own delete button with confirm; tabs **Video / Disukai / Tersimpan** for own profile; empty states |
| **Player stack** | Tapping any grid tile, shared video, notification or search result opens a full-screen pager at the right video with back button and keyboard paging |
| **Create Studio** | Choose a video from the device gallery (`expo-image-picker`, max 50 MB for the demo) or pick one of 8 demo clips; live looping preview; caption (300) with hashtag extraction; suggested hashtag chips; location; category; posting prepends the new video as `v-user-…`, plays it first in For You, lists it on your profile, and supports deleting it |
| **Inbox — Aktivitas** | 14 seeded notifications (like, comment, follow, mention), unread highlight, auto-mark-read after ~1.1 s (dock badge drops), manual “Tandai dibaca”, follow-back buttons, tap opens the related video in the player or the actor's profile |
| **Inbox — Pesan** | 5 conversations with unread badges, previews (text or `📹 Video`), thread view with blue own bubbles / dark peer bubbles, seeded shared video cards that open the player, typing indicator (`sedang mengetik…` + animated dots) then an auto-reply from a curated pool; video messages get context-aware replies |
| **Edit profile** | Change display name, bio (120 chars) and pick one of 12 preset avatars; saves to the in-memory session and updates every screen |
| **Follow lists** | Tappable stats open Mengikuti/Pengikut lists with live follow buttons; the following list reflects the real follow state; follower/following lists for seeded accounts are deterministic sample data and are labelled as such |
| **Notifications badges** | Dock “Kotak Masuk” badge = unread notifications + unread messages; updates as items are read |
| **Persistence** | Session-only by design: reloading restores the pristine demo dataset. No backend, no accounts, no uploads to a server |

Seeded dataset (`app/src/data/mock-data.json`): **12 creators**, **26 videos**, **65 comments**,
**14 notifications (6 unread)**, **5 conversations / 18 messages**, **8 sounds**, 8 trending searches,
8 hashtag suggestions and 5 categories.

## Media & dataset

- **Videos (26, 540×960 H.264 + AAC, 10–12 s, 17.7 MB total):** 17 vertical stock clips from
  [Mixkit](https://mixkit.co/free-stock-video/vertical/) (free licence – see `docs/SOURCES.md` for IDs
  and titles), trimmed/re-encoded to 540×960@24 fps, plus 9 “photo motion” clips generated from the earlier
  clone's Unsplash photos with a slow zoom/pan. Every clip has a generated music bed (8 original synthesized
  loops made with numpy, no third-party music).
- **Posters:** one 540×960 JPEG extracted from each video (1.5 MB total).
- **Avatars (12):** carried over from the `instagram clone` demo dataset (Unsplash demo photos).
- **Fonts:** DM Sans and Bricolage Grotesque via `@expo-google-fonts/*` (SIL Open Font License).
- **Icons:** Ionicons through `@expo/vector-icons`.

Detailed source list: [`docs/SOURCES.md`](docs/SOURCES.md).

## Verification snapshot

| Gate | Result |
| --- | --- |
| TypeScript strict (`npm run typecheck`) | clean |
| Web export (`npm run export:web`) | success — 26 videos + 26 posters + JS bundle in `app/dist` (26 MB) |
| iOS / Android JS bundles (`expo export --platform ios\|android`) | both succeed |
| UI interaction suite (`scripts/test-clone.cjs`) | **73 / 73 checks pass** in headed Chrome at 390 × 844 |
| Visual capture (`scripts/capture-clone.cjs`) | **19 screenshots** (17 mobile @2x + 2 desktop 1280×800), zero console/page errors |
| Browser console during the suite | 0 errors / 0 uncaught page errors (`consoleIssues: []`) |
| CI (`.github/workflows/ci.yml`) | typecheck + web/iOS/Android exports |

The suite drives the **real UI**, including real HTML5 video playback: it asserts that only the active
`<video>` is playing, that single-tap pauses and resumes, double-tap likes, `ArrowDown` switches playback
to the next video, audio mute/unmute actually changes `video.muted`, gallery upload publishes a `blob:`
video and plays it, comments/likes/saves/shares update, sharing to a friend produces a video message in
chat, notification badges auto-read, chat gets a typing indicator then an auto-reply, and the profile
edit/delete flows work. See [`docs/REPORT.md`](docs/REPORT.md) and [`docs/report.json`](docs/report.json).

Screenshots: [`docs/screens/`](docs/screens).

## Repository map

```
tiktok clone/
├─ app/                              # Expo app (iOS + Android + web)
│  ├─ App.tsx                        # providers, dock, stack navigation, toast, desktop phone-frame
│  ├─ app.json                       # Expo config (icons, splash, permissions, expo-video plugin)
│  ├─ assets/videos/*.mp4            # 26 local vertical videos (540×960, with audio)
│  ├─ assets/posters/*.jpg           # 26 poster frames
│  ├─ assets/avatars/*.jpg           # 12 creator avatars
│  └─ src/
│     ├─ assets.ts                   # static require() maps + videoSource()/posterSource()
│     ├─ data/mock-data.json         # canonical demo dataset
│     ├─ lib/store.tsx               # AppProvider: feed state, follows, comments, inbox, chat, nav
│     ├─ lib/format.ts               # Indonesian count/time/hashtag/search helpers
│     ├─ components/VideoCard.tsx    # player, overlays, comments sheet, share sheet
│     ├─ components/FeedList.tsx     # paged FlatList + keyboard paging + active-card playback
│     ├─ components/ui.tsx           # logo, avatar, buttons, chips, fields, empty states
│     └─ screens/                    # Home, Player, Discover, Create, Inbox, Chat,
│                                    # Profile, EditProfile, FollowList
├─ scripts/
│  ├─ test-clone.cjs                 # 73-check Playwright UI suite → docs/report.json
│  └─ capture-clone.cjs              # 19 fresh screenshots → docs/screens
├─ docs/                             # REPORT.md, SOURCES.md, report.json, screens/
└─ .github/workflows/ci.yml
```

### Reproduce the QA runs

```bash
# 1. build & serve the web bundle
cd app && npm run export:web
python3 -m http.server 8090 -d dist &

# 2. run the UI suite + capture
cd ..
NODE_PATH="$HOME/.claude/skills/playwright-skill/node_modules" node scripts/test-clone.cjs
NODE_PATH="$HOME/.claude/skills/playwright-skill/node_modules" node scripts/capture-clone.cjs
```

Playwright is resolved from the local skill install; it is not listed in `app/package.json`.

## Honest gaps

- **This is a clone, not a production network.** No backend, accounts, login, or persistence: all state
  (likes, saves, follows, comments, new posts, profile edits, read receipts) lives in memory and resets on
  reload. Uploaded device videos exist only for the session (blob URL) and are not stored anywhere.
- **No real camera recording or editing.** Create accepts an existing gallery video or a demo clip; there
  is no recorder, trimming, filters, effects, sounds library or cover picker.
- **Photos/carousels aren’t supported** — this clone is video-only, like the core TikTok feed.
- **Comments are single-level** — no replies, mentions, pinning, filtering or deletion; comment likes are
  session-local and seeded like counts are static.
- **Follower lists are partly synthetic.** The current user’s following list is real; followers of seeded
  accounts and the current user’s follower sample are deterministic demo data, labelled in the UI footer.
- **No algorithmic ranking.** `Untuk Anda` is the latest-first catalogue; `Mengikuti` is followed creators.
- **Take-it-or-leave-it demo identity** — @kiranaputri is always the logged-in user; there is no sign-up /
  login / switch-account flow.
- **No push notifications, live streaming, duets/stitches, DMs media picker, calls, or settings.**
- **Platform testing.** Verified deeply on the **web build** in Chromium at 390 × 844 (and visually on
  desktop 1280×800). iOS and Android Hermes bundles compile and export successfully, but the app was not
  opened on a physical device or simulator in this environment.
- **Native quirks to expect.** Autoplay/unmute behaviour follows each platform's media policies; native
  share sheets differ from web clipboard fallbacks; gallery permission strings are configured in
  `app.json`. Keyboard paging (`ArrowUp/Down`) is a web/desktop nicety.
- **Brand & media licensing.** Unofficial wordmark style; Mixkit clips are free-licence stock embedded for
  demo purposes — review `docs/SOURCES.md` and replace assets if you redistribute the repo commercially.

## Credits & licence

- Built with [Expo](https://expo.dev), [React Native](https://reactnative.dev), [expo-video](https://docs.expo.dev/versions/latest/sdk/video/),
  [expo-image](https://docs.expo.dev/versions/latest/sdk/image/), [expo-image-picker](https://docs.expo.dev/versions/latest/sdk/imagepicker/)
  and [Expo Google Fonts](https://github.com/expo/google-fonts).
- Demo stock footage: [Mixkit](https://mixkit.co) free-licence vertical clips (IDs in `docs/SOURCES.md`).
- Photo-motion clips & all sound beds were generated locally for this project.
- Avatars and seed photos originate from the earlier `instagram clone` repository (Unsplash demo images).
- Code released under the [MIT License](LICENSE).
