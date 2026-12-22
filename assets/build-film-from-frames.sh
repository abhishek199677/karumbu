#!/usr/bin/env bash
# ============================================================
# Build a smooth, visibly animated scrolling film from the 8
# stills (frames/k1.jpg … frames/k8.jpg).
#
# Output:
#   site/film.mp4   1280x720, yuv420p, 0.5 s crossfades, no audio,
#                   keyframe every 4 frames (super smooth scrubbing),
#                   +faststart
#   site/poster.jpg first frame poster
#
# Usage:  bash assets/build-film-from-frames.sh
# ============================================================
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
FRAMES="$ROOT/frames"
OUT="$ROOT/site/film.mp4"
POSTER="$ROOT/site/poster.jpg"

W=1280
H=720
FPS=30
CLIP_SEC=4.2       # seconds per scene
FADE=0.5           # 0.5 s crossfade per PDF guide
GOP=4              # frequent keyframes = buttery forward & reverse scrubbing
N_FRAMES="$(awk -v s="$CLIP_SEC" -v r="$FPS" 'BEGIN { printf "%d", s * r + 0.5 }')"

fail() { echo "error: $1" >&2; exit 1; }

[ -d "$FRAMES" ] || fail "missing frames/ directory with k1.jpg … k8.jpg"

TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

# Noticeable, smooth continuous camera moves matching each story beat
# Using high-res oversampling (2560x1440) before zoompan prevents shimmer/jitter.
# on/N_FRAMES goes cleanly 0.0 -> 1.0 over each 4.2s clip.
ZOOMPANS=(
  # 1 Roots: low-to-high crane rise + gentle push-in
  "zoompan=z='1.04+0.16*(on/${N_FRAMES})':x='iw/2-(iw/zoom/2)':y='(ih-ih/zoom)*(1-on/${N_FRAMES})':d=${N_FRAMES}:s=${W}x${H}:fps=${FPS}"
  # 2 Field: sweeping sunrise pan left→right with slow zoom
  "zoompan=z='1.14+0.06*(on/${N_FRAMES})':x='(iw-iw/zoom)*(on/${N_FRAMES})':y='ih*0.46-(ih/zoom/2)':d=${N_FRAMES}:s=${W}x${H}:fps=${FPS}"
  # 3 Harvest: purposeful push-in onto the blade slicing cane
  "zoompan=z='1.02+0.20*(on/${N_FRAMES})':x='iw*0.62-(iw/zoom/2)':y='ih*0.48-(ih/zoom/2)':d=${N_FRAMES}:s=${W}x${H}:fps=${FPS}"
  # 4 Flight: fast tracking glide left→right toward the steel rollers
  "zoompan=z='1.18':x='(iw-iw/zoom)*(on/${N_FRAMES})':y='ih/2-(ih/zoom/2)':d=${N_FRAMES}:s=${W}x${H}:fps=${FPS}"
  # 5 Press: dramatic macro push-in on crushing rollers & splashing juice
  "zoompan=z='1.02+0.22*(on/${N_FRAMES})':x='iw*0.48-(iw/zoom/2)':y='ih*0.52-(ih/zoom/2)':d=${N_FRAMES}:s=${W}x${H}:fps=${FPS}"
  # 6 Pour: smooth tilt downward following juice into the iced glass
  "zoompan=z='1.16':x='iw*0.58-(iw/zoom/2)':y='(ih-ih/zoom)*(on/${N_FRAMES})':d=${N_FRAMES}:s=${W}x${H}:fps=${FPS}"
  # 7 Twist: dynamic zoom-in on lemon & ginger squeeze splash
  "zoompan=z='1.04+0.18*(on/${N_FRAMES})':x='iw*0.52-(iw/zoom/2)':y='ih*0.40-(ih/zoom/2)':d=${N_FRAMES}:s=${W}x${H}:fps=${FPS}"
  # 8 Pack Shot: calm cinematic dolly-out settling on full hero trio
  "zoompan=z='1.20-0.20*(on/${N_FRAMES})':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${N_FRAMES}:s=${W}x${H}:fps=${FPS}"
)

echo "rendering 8 animated scenes (smooth oversampled zoompan)…"
for i in $(seq 0 7); do
  n=$((i + 1))
  src="$FRAMES/k${n}.jpg"
  [ -f "$src" ] || fail "missing frames/k${n}.jpg"
  dst="$TMP/scene-$i.mp4"
  ffmpeg -y -v error -loop 1 -i "$src" \
    -vf "scale=2560:1440:force_original_aspect_ratio=increase,crop=2560:1440,${ZOOMPANS[$i]},scale=in_range=full:out_range=tv,format=yuv420p" \
    -t "$CLIP_SEC" -r "$FPS" \
    -c:v libx264 -crf 18 -preset medium -g "$GOP" -keyint_min "$GOP" -sc_threshold 0 \
    -an "$dst"
  echo "  scene $n/8 (k${n}.jpg)"
done

inputs=()
for i in $(seq 0 7); do
  inputs+=("-i" "$TMP/scene-$i.mp4")
done

fc=""
prev="[0:v]"
acc="$CLIP_SEC"
for m in $(seq 1 7); do
  offset="$(awk -v s="$acc" -v f="$FADE" 'BEGIN { printf "%.3f", s - f }')"
  fc+="${prev}[$m:v]xfade=transition=fade:duration=${FADE}:offset=${offset}[x${m}];"
  prev="[x${m}]"
  acc="$(awk -v s="$acc" -v d="$CLIP_SEC" -v f="$FADE" 'BEGIN { printf "%.3f", s + d - f }')"
done
fc="${fc%;}"

echo "joining with ${FADE}s crossfades…"
ffmpeg -y -v error "${inputs[@]}" \
  -filter_complex "$fc" -map "$prev" \
  -c:v libx264 -pix_fmt yuv420p -color_range tv -crf 25 -preset medium \
  -g "$GOP" -keyint_min "$GOP" -sc_threshold 0 \
  -r "$FPS" -movflags +faststart -an "$OUT"

ffmpeg -y -v error -i "$OUT" -frames:v 1 -q:v 3 "$POSTER"

echo "done → site/film.mp4 ($(du -h "$OUT" | cut -f1), ${acc}s) + site/poster.jpg"
