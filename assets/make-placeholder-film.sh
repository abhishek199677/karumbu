#!/usr/bin/env bash
# ============================================================
# Builds site/film.mp4 — a PLACEHOLDER film for Karumbu Co.
#
# Eight painted gradient scenes (one per chapter) joined with
# 0.5s crossfades, encoded with a keyframe every 8 frames per the
# PDF spec so scrubbing stays smooth. When your real Veo film is
# merged, just overwrite site/film.mp4 with the same name — nothing
# else needs to change.
#
# Usage:  bash assets/make-placeholder-film.sh
# ============================================================
set -euo pipefail

cd "$(dirname "$0")/../site"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

# one gradient per chapter: roots field harvest flight press pour twist pack
COLORS=(
  "0x3d3115 0x0b0d08"
  "0xb9c98a 0x2f3d18"
  "0xd9c78b 0x23240f"
  "0x8fa6b8 0x3a3a22"
  "0x5b5f4a 0x101309"
  "0xf0d68a 0x7a4318"
  "0x1e2417 0x12150d"
  "0x2a3120 0x0a0c07"
)

DUR=3.6    # seconds per scene
FADE=0.5   # crossfade length (PDF spec)
STEP=3.1   # seconds between scene centres (= DUR - FADE)
FPS=30

echo "painting 8 scenes…"
for i in "${!COLORS[@]}"; do
  read -r c0 c1 <<< "${COLORS[$i]}"
  ffmpeg -y -v error -f lavfi \
    -i "gradients=s=1280x720:r=$FPS:c0=$c0:c1=$c1:d=$DUR:speed=0.015:seed=$((i * 7 + 1))" \
    -vf "vignette=PI/5,noise=alls=5:allf=t" \
    -c:v libx264 -pix_fmt yuv420p -g 8 -crf 24 -preset medium \
    "$TMP/clip$i.mp4"
  echo "  scene $((i + 1))/8"
done

echo "joining with crossfades…"
inputs=""
for i in 0 1 2 3 4 5 6 7; do inputs+=" -i $TMP/clip$i.mp4"; done

fc=""
prev="[0:v]"
for i in 1 2 3 4 5 6 7; do
  offset=$(awk -v i="$i" -v s="$STEP" 'BEGIN { printf "%.1f", i * s }')
  fc+="${prev}[$i:v]xfade=transition=fade:duration=$FADE:offset=$offset[x$i];"
  prev="[x$i]"
done

# -g 8 = keyframe every 8 frames (PDF spec) — keeps scrubbing smooth
ffmpeg -y -v error $inputs \
  -filter_complex "$fc" -map "[x7]" \
  -c:v libx264 -pix_fmt yuv420p -crf 24 -g 8 -preset medium -r $FPS \
  -movflags +faststart -an film.mp4

ffmpeg -y -v error -i film.mp4 -frames:v 1 -q:v 3 poster.jpg

echo "done → site/film.mp4 + site/poster.jpg"
