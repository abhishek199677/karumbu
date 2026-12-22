# Step 2 — Google Flow / Veo prompts (60 min)

Open Google Flow and select **Frames to Video** mode with these settings:

- **Aspect ratio:** `16:9` (Landscape)
- **Model:** `Veo 3.1 Fast`
- **Duration:** `8 seconds` per clip
- **Resolution:** `1080p`
- **Output files:** Save in order as `clips/clip1.mp4` … `clips/clip7.mp4`

Every prompt below is **complete and copy-paste ready**: the shared clip block
plus exactly **ONE ACTION** — what happens between the start and end picture.
One continuous move, no cuts.

## Master template (what every prompt is built from)

> One continuous camera move from the first frame to the last frame.
> No cuts, no transitions. Same light and colours. Liquid moves in slow motion.
> No music, no dialogue.
> Action: WHAT HAPPENS, e.g. the juice pours into the glass of ice

---

## The 7 prompts

### `clip1.mp4` — `k1.jpg` → `k2.jpg` (roots → field)

> One continuous camera move from the first frame to the last frame.
> No cuts, no transitions. Same light and colours. Liquid moves in slow motion.
> No music, no dialogue.
> Action: the camera rises smoothly out of the soil past the glistening roots
> and lifts into the sunrise-lit sugarcane field with a golden lens flare.

### `clip2.mp4` — `k2.jpg` → `k3.jpg` (field → harvest)

> One continuous camera move from the first frame to the last frame.
> No cuts, no transitions. Same light and colours. Liquid moves in slow motion.
> No music, no dialogue.
> Action: the camera glides forward through the sunlit cane rows toward a
> farmer's hand as a wide curved blade slices cleanly through a thick green
> stalk in slow motion.

### `clip3.mp4` — `k3.jpg` → `k4.jpg` (harvest → flight)

> One continuous camera move from the first frame to the last frame.
> No cuts, no transitions. Same light and colours. Liquid moves in slow motion.
> No music, no dialogue.
> Action: the freshly cut stalk launches forward and the camera tracks beside
> it mid-air as it glides toward gleaming stainless-steel press rollers.

### `clip4.mp4` — `k4.jpg` → `k5.jpg` (flight → press)

> One continuous camera move from the first frame to the last frame.
> No cuts, no transitions. Same light and colours. Liquid moves in slow motion.
> No music, no dialogue.
> Action: the camera stays locked with the cane stalk as it enters the ribbed
> steel rollers and bright golden-green juice bursts outward in crisp slow
> motion.

### `clip5.mp4` — `k5.jpg` → `k6.jpg` (press → pour)

> One continuous camera move from the first frame to the last frame.
> No cuts, no transitions. Same light and colours. Liquid moves in slow motion.
> No music, no dialogue.
> Action: the camera tilts down following the stream of golden-green juice as
> it pours cleanly into a tall clear glass packed with melting ice cubes.

### `clip6.mp4` — `k6.jpg` → `k7.jpg` (pour → twist)

> One continuous camera move from the first frame to the last frame.
> No cuts, no transitions. Same light and colours. Liquid moves in slow motion.
> No music, no dialogue.
> Action: two hands enter from above and squeeze a fresh lemon and grated
> ginger over the iced sugarcane glass, splashing slowly over the ice.

### `clip7.mp4` — `k7.jpg` → `k8.jpg` (twist → pack shot)

> One continuous camera move from the first frame to the last frame.
> No cuts, no transitions. Same light and colours. Liquid moves in slow motion.
> No music, no dialogue.
> Action: the camera smoothly pulls back and settles into a calm locked-off
> hero frame revealing the Karumbu Co. can, tall iced glass, and frosted glass
> bottle.

---

## Troubleshooting

- Make 2 takes per clip and keep the cleaner one.
- If a clip cuts halfway through, append:
  **"Keep the first and last frame exactly. No cut."**
- Once all 7 clips are saved in `clips/`, run `bash assets/merge-film.sh`.
