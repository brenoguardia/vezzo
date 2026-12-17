#!/bin/zsh
# Extrai quadros de um vídeo para conferência: frames.sh <video> <saida-prefixo> <t1> <t2> ...
v=$1; p=$2; shift 2
cd "$(dirname "$0")/.."
for t in "$@"; do bunx remotion ffmpeg -y -loglevel error -ss $t -i "$v" -frames:v 1 -vf scale=360:-1 "${p}-${t}.png"; done
