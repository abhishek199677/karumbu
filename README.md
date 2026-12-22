# Cinematic Product Scroll — Karumbu Co.

Turn AI-generated product images into a seamless scrolling film on a website, no
coding required. The Karumbu Co. story opens in a sunrise-lit sugarcane field
and follows the harvest, pressing and pour to the finished drink. Scroll down
and the film plays forward; scroll up and it rewinds.

**Total time: ~1 h 50 m** — Step 1: 20 min · Step 2: 60 min · Step 3: 30 min

```
karumbu/
├── README.md                          ← you are here
├── assets/
│   ├── 01-image-prompts.md            ← Step 1: 8 image prompts (k1–k8)
│   ├── 02-video-prompts.md            ← Step 2: 7 Google Flow / Veo prompts
│   ├── build-film-from-frames.sh      ← builds site/film.mp4 from k1…k8 stills
│   ├── merge-film.sh                  ← merges clip1.mp4…clip7.mp4 (PDF spec)
│   ├── make-placeholder-film.sh       ← fallback gradient film generator
│   └── dev-server.py                  ← local Range-capable preview server
├── frames/                            ← k1.jpg … k8.jpg (8 photoreal stills)
├── clips/                             ← clip1.mp4 … clip7.mp4 (from Google Flow)
└── site/                              ← drag this folder onto Netlify Drop
    ├── index.html
    ├── styles.css
    ├── script.js
    ├── film.mp4                       ← 1280px, no audio, dense keyframes (GOP 4)
    └── poster.jpg
```

---

## Step 1 — Image AI (20 min)

All 8 photorealistic 16:9 images are already saved in `frames/k1.jpg` …
`frames/k8.jpg` following the story sequence:
**Roots → Field → Harvest → Flight → Press → Pour → Twist → Pack Shot**. The
website opens on the field shot and scrolls through the remaining seven
chapters, matching the reference recording.

To regenerate or adapt for another product, see `assets/01-image-prompts.md`.

## Step 2 — Google Flow / Veo (60 min)

Create **7 continuous clips** connecting each image to the next:

1. Open `assets/02-video-prompts.md`
2. In Google Flow choose **Frames to Video · Veo 3.1 Fast · 1080p · 16:9 · 8s**
3. Upload `frames/k1.jpg` + `frames/k2.jpg` for `clip1.mp4`, up to `k7` + `k8`
   for `clip7.mp4`
4. Keep one continuous camera move with no cuts or transitions
5. Save as `clips/clip1.mp4` … `clips/clip7.mp4`

*(Until you add Veo clips, `site/film.mp4` is already built from your 8 real
photorealistic frames with smooth Ken Burns camera moves and 0.5 s crossfades.)*

## Step 3 — Merge & preview

Once your 7 real Flow clips are inside `clips/`:

```bash
bash assets/merge-film.sh
```

This joins `clips/clip1.mp4` … `clips/clip7.mp4` with **0.5 s crossfades**,
crops out the bottom-right Veo sparkle watermark, strips audio, resizes to
**1280 px**, and encodes a **keyframe every 8 frames (`-g 8`)** into
`site/film.mp4` (+ `site/poster.jpg`).

To rebuild from the 8 still images instead:

```bash
bash assets/build-film-from-frames.sh
```

Preview locally (Range requests are required for smooth video seeking):

```bash
python3 assets/dev-server.py 8080
# open http://localhost:8080
```

On Windows PowerShell, run `python assets\dev-server.py 8080` from the project
root, then open `http://localhost:8080`. Use this server instead of opening
`site\index.html` directly so the film can seek smoothly while you scroll.

## Quick fixes

**FIX PROMPT — use for any problem** (paste into your AI agent, attach a screenshot if needed):

> On the **[SECTION]**, I see **[WHAT IS WRONG]**. I want **[WHAT IT SHOULD BE]**.
> Change only this.

Common fixes:

- **Text over the wrong shot:** *"Move the [STAGE] text to where that shot really
  is in the film."* (the timing windows live in `STAGES` inside `site/script.js`)
- **Nav hard to read:** *"Make the nav transparent with a soft text shadow."*
  (`.topbar` in `site/styles.css`)
- **Remove a section:** *"Remove the [SECTION] completely, with its links."*
- **Scrolling is jumpy:** *"Re-encode film.mp4 with a keyframe every 8 frames."*
  ```bash
  ffmpeg -i site/film.mp4 -c:v libx264 -pix_fmt yuv420p -crf 21 -g 8 -keyint_min 8 -sc_threshold 0 -movflags +faststart -an site/film-fixed.mp4 && mv site/film-fixed.mp4 site/film.mp4
  ```
- **Adjust scroll length:** change `height: 900vh` on `.track` in
  `site/styles.css` (taller = slower, more deliberate scrubbing).

## Go live, free — Netlify Drop

1. Open **https://app.netlify.com/drop**
2. Drag and drop the **`site/` folder** onto the page
3. You get a live HTTPS link in seconds

### Before you share
- [ ] Film plays smoothly both forward and backward
- [ ] No sparkle watermark in any corner
- [ ] `ORDER NOW` button opens your order link — both buttons are marked with
      `<!-- ORDER LINK -->` comments in `site/index.html` (they open a mailto:
      placeholder until you swap in your real URL)
- [ ] Checked on a real phone
