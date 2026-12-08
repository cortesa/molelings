#!/usr/bin/env bash
# Requires FFmpeg built with libflite. Generate the two original synthetic cues.
set -euo pipefail
cd "$(dirname "$0")/.."
dest=src/game/samples
mkdir -p "$dest"

chirp() {
  local text="$1" speed="$2" start="$3" end="$4" fade="$5" volume="$6" name="$7"
  ffmpeg -y -hide_banner -loglevel error -f lavfi -i "flite=text='${text}':voice=slt" -af \
    "atrim=start=${start}:end=${end},asetpts=PTS-STARTPTS,asetrate=${speed},aresample=24000,highpass=f=170,lowpass=f=6700,volume=${volume},afade=t=in:st=0:d=0.004,afade=t=out:st=${fade}:d=0.012" \
    -ac 1 -c:a pcm_s16le "${dest}/${name}.wav"
}
chirp 'Hi!' 22960 0.168 0.420 0.163 1.04 hi
chirp 'Bye!' 23840 0.213 0.551 0.211 1.12 bye
