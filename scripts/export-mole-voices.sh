#!/usr/bin/env bash
# Requires FFmpeg with libflite and librubberband. Synthesizes new speech; no game recordings are used.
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
# Hold the vowels, not the consonants. Keep the two words clearly articulated.
# The separate Rubber Band stages preserve duration control after raising pitch.
printf '%s' "Let's go!" >"$work/words.txt"
ffmpeg -y -hide_banner -loglevel error -f lavfi -i "flite=textfile=${work}/words.txt:voice=slt" -filter_complex \
  "[0:a]asplit=3[a][b][c];[a]atrim=start=0.225:end=0.411,asetpts=PTS-STARTPTS,asetrate=17400,aresample=48000,rubberband=tempo=0.53:pitch=1.64:formant=preserved:pitchq=quality[l];[b]atrim=start=0.411:end=0.545,asetpts=PTS-STARTPTS,asetrate=17400,aresample=48000,rubberband=tempo=0.98:pitch=1.64:formant=preserved:pitchq=quality[s];[c]atrim=start=0.545:end=0.833,asetpts=PTS-STARTPTS,asetrate=17400,aresample=48000,rubberband=tempo=0.51:pitch=1.64:formant=preserved:pitchq=quality[g];[l][s][g]concat=n=3:v=0:a=1,highpass=f=155,lowpass=f=5600,volume=1.42,afade=t=in:st=0:d=0.011,areverse,afade=t=in:st=0:d=0.023,areverse,aresample=24000[out]" \
  -map "[out]" -ac 1 -map_metadata -1 -c:a pcm_s16le "${dest}/lets-go.wav"

record 'Oh no!' 21600 0.203 0.658 0.304 oh-no
