#!/bin/zsh
# Converte as gravações (WebM 24 fps) para MP4 de 30 fps, sem áudio: raw/<nome>.webm -> public/clips/<nome>.cfr.mp4
cd "$(dirname "$0")/.."
mkdir -p public/clips
for f in raw/*.webm; do
  out="public/clips/$(basename "${f%.webm}").cfr.mp4"
  [ "$out" -nt "$f" ] && continue
  bunx remotion ffmpeg -y -loglevel error -i "$f" -map 0:v:0 -r 30 -c:v libx264 -preset fast -crf 17 -pix_fmt yuv420p -an "$out" && echo "ok $out"
done
