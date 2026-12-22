#!/usr/bin/env bash
# ============================================================
# Merge 7 Google Flow clips into site/film.mp4 (PDF spec)
#
#   clips/clip1.mp4 … clip7.mp4   (also accepts clip-01.mp4 … clip-07.mp4)
#
# Output:
#   site/film.mp4   1280x720, 0.5 s crossfades, bottom-right sparkle
#                   cropped out, no audio, keyframe every 8 frames (-g 8)
#   site/poster.jpg first frame poster
#
# Usage:  bash assets/merge-film.sh
# ============================================================
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
CLIPS="$ROOT/clips"
OUT="$ROOT/site/film.mp4"
POSTER="$ROOT/site/poster.jpg"

FADE=0.5     # crossfade duration in seconds
W=1280
H=720
FPS=30
GOP=8        # keyframe every 8 frames per PDF guide (use 1 if scrubbing feels jumpy)

fail() { echo "error: $1" >&2; exit 1; }

[ -d "$CLIPS" ] || fail "create clips/ and place clip1.mp4 … clip7.mp4 inside"

# Locate clip1..clip7 (or clip-01..clip-07)
SOURCES=()
for i in $(seq 1 7); do
  p1="$CLIPS/clip${i}.mp4"
  p2="$CLIPS/clip-$(printf '%02d' "$i").mp4"
  if [ -f "$p1" ]; then
    SOURCES+=("$p1")
  elif [ -f "$p2" ]; then
    SOURCES+=("$p2")
  else
    fail "missing clips/clip${i}.mp4 (or clip-$(printf '%02d' "$i").mp4)"
  fi
done

TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

# Crop out ~6% from the bottom-right corner (removes Veo sparkle watermark)
# while preserving exact 16:9 aspect ratio, then scale to 1280x720.
CROP_VF="crop=iw*0.94:ih*0.94:0:0,scale=${W}:${H}:flags=lanczos:out_range=tv,setsar=1,fps=${FPS},format=yuv420p"

DURS=()
for i in "${!SOURCES[@]}"; do
  src="${SOURCES[$i]}"
  dst="$TMP/norm-$i.mp4"
  ffmpeg -y -v error -i "$src" \
    -vf "$CROP_VF" \
    -c:v libx264 -crf 18 -preset medium -g "$GOP" -keyint_min "$GOP" -sc_threshold 0 \
    -an "$dst"
  dur="$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$dst")"
  DURS+=("$dur")
  echo "  prepared $(basename "$src") (${dur}s)"
done

# Chain 0.5 s crossfades across all 7 clips
inputs=()
for i in $(seq 0 6); do
  inputs+=("-i" "$TMP/norm-$i.mp4")
done

fc=""
prev="[0:v]"
acc="${DURS[0]}"
for m in $(seq 1 6); do
  offset="$(awk -v s="$acc" -v f="$FADE" 'BEGIN { printf "%.3f", s - f }')"
  fc+="${prev}[$m:v]xfade=transition=fade:duration=${FADE}:offset=${offset}[x${m}];"
  prev="[x${m}]"
  acc="$(awk -v s="$acc" -v d="${DURS[$m]}" -v f="$FADE" 'BEGIN { printf "%.3f", s + d - f }')"
done
# Remove trailing semicolon
fc="${fc%;}"

ffmpeg -y -v error "${inputs[@]}" \
  -filter_complex "$fc" -map "$prev" \
  -c:v libx264 -pix_fmt yuv420p -color_range tv -crf 25 -preset medium \
  -g "$GOP" -keyint_min "$GOP" -sc_threshold 0 \
  -r "$FPS" -movflags +faststart -an "$OUT"

ffmpeg -y -v error -i "$OUT" -frames:v 1 -q:v 3 "$POSTER"

echo "done → site/film.mp4 ($(du -h "$OUT" | cut -f1), ~${acc}s) + site/poster.jpg"
