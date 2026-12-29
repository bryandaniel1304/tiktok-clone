# Media sources & licences

## Stock vertical videos — Mixkit (free licence)

Downloaded from Mixkit's *Free Vertical Stock Videos* page (720p preview source), then trimmed/re-encoded to
540×960 @ 24 fps H.264 + AAC 64 kbps with a generated music bed. Each clip was shortened to 10–12 s.
Mixkit licence: free for commercial and non-commercial use; not to be redistributed as standalone stock.
Replace these files if you need unencumbered assets for redistribution.

| App video | Mixkit clip ID | Mixkit title |
| --- | --- | --- |
| v1 | 1164 | Waves in the water |
| v2 | 100174 | Waterfall between green hills |
| v3 | 99841 | Colourful rain-soaked bokeh lights at night |
| v5 | 1168 | Pink flowers wave in the breeze |
| v6 | 1214 | Woman's silhouette walking on the beach at sunset |
| v7 | 1170 | Sun setting or rising over palm trees |
| v9 | 1191 | Palm tree in front of the sun |
| v11 | 1181 | Yellow and white flowers in a tree |
| v12 | 51500 | Aerial view of turquoise waves on a beach with umbrellas |
| v15 | 1183 | Sun over hills |
| v18 | 1185 | Leaves under a blue sky |
| v20 | 1178 | Weeds waving in the breeze |
| v22 | 1187 | White flowers in the breeze |
| v23 | 51501 | Flying over a green mangrove swamp |
| v24 | 1197 | Wooden pier over a body of water |
| v25 | 1186 | Small pink flowers |
| v26 | 1188 | Tree branches in the breeze |

## Generated “photo motion” clips

Made locally with `ffmpeg` zoompan from photos that were already part of the earlier Instagram clone
(Unsplash demo photos). Source files live in this repo's history only as final MP4s + posters; source photos
are not shipped here.

| App video | Source photo (instagram clone) | Motion |
| --- | --- | --- |
| v4 | `images/posts/coffee-table.jpg` | slow zoom in, centre |
| v8 | `images/posts/salad-bowl.jpg` | slow zoom, upper focus |
| v10 | `images/posts/fashion-street.jpg` | slow zoom, slight right bias |
| v13 | `images/posts/city-night.jpg` | slow zoom in, centre |
| v14 | `images/posts/interior-sofa.jpg` | slow zoom, upper focus |
| v16 | `images/posts/art-paint.jpg` | slow zoom, slight right bias |
| v17 | `images/posts/latte.jpg` | slow zoom, upper focus |
| v19 | `images/posts/cat.jpg` | slow zoom in, centre |
| v21 | `images/posts/cafe-interior.jpg` | slow zoom, slight right bias |

## Audio beds (original, synthesized)

Eight 16–23 s stereo loops generated with Python + numpy (sine/tri/saw plucks, pads, bass, kick/snare/hat
synthesis and a small delay/reverb pass): `senja`, `ombak`, `kopi`, `kota`, `mekar`, `rasa`, `sorot`, `gaya`.
They are muxed into each video as AAC 64 kbps and are not distributed separately. No third-party music.

## Avatars

12 JPG avatars (`app/assets/avatars/*.jpg`) copied from the earlier `instagram clone` demo dataset
(`web/public/images/avatars`, Unsplash demo photos). They are used only to illustrate fictional demo
creators.

## Posters

Each `app/assets/posters/<video-id>.jpg` is a 540×960 frame extracted from the corresponding final MP4 at
~1.2 s (or 1.0 s for generated clips) with `ffmpeg -q:v 4`.

## Fonts & icons

- DM Sans and Bricolage Grotesque via `@expo-google-fonts/*` (SIL Open Font License 1.1).
- Ionicons via `@expo/vector-icons`.
