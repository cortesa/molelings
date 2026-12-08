#!/usr/bin/env bash
# Requires FFmpeg with libflite. Synthesizes new speech; no game recordings are used.
set -euo pipefail
cd "$(dirname "$0")/.."
dest=src/game/samples
mkdir -p "$dest"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT

record() {
  local text="$1" speed="$2" start="$3" end="$4" fade="$5" name="$6"
  printf '%s' "$text" >"$work/words.txt"
  ffmpeg -y -hide_banner -loglevel error -f lavfi -i "flite=textfile=${work}/words.txt:voice=slt" -af \
    "atrim=start=${start}:end=${end},asetpts=PTS-STARTPTS,asetrate=${speed},aresample=16000,highpass=f=145,lowpass=f=4650,volume=1.18,afade=t=in:st=0:d=0.005,afade=t=out:st=${fade}:d=0.022,aresample=osf=u8:output_sample_bits=8" \
    -ac 1 -c:a pcm_s16le "${dest}/${name}.wav"
}
record "Let's go!" 20820 0.225 0.839 0.450 lets-go
record 'Oh no!' 21600 0.203 0.658 0.304 oh-no
