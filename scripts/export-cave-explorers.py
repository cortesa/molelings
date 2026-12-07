"""Export the prototype's own animation frames as a transparent PNG (stdlib only)."""
import json
from pathlib import Path
import struct
import subprocess
import zlib

root = Path(__file__).resolve().parents[1]
state = subprocess.check_output([
    'node', '--disable-warning=MODULE_TYPELESS_PACKAGE_JSON', '--input-type=module', '-e',
    "import {SPRITE_WIDTH,SPRITE_HEIGHT,SPRITE_SHEETS} from './src/game/sprites.js';"
    "console.log(JSON.stringify([SPRITE_WIDTH,SPRITE_HEIGHT,SPRITE_SHEETS]));",
], cwd=root, text=True)
cell_w, cell_h, sheets = json.loads(state)
stride, band = cell_w + 1, cell_h + 1
width = max(len(frames) for frames in sheets.values()) * stride * 2 - 1
height = len(sheets) * band - 1
pixels = bytearray(width * height * 4)
for row, frames in enumerate(sheets.values()):
    for facing in range(2):
        for index, frame in enumerate(frames):
            for point in frame:
                sx = cell_w - 1 - point['x'] if facing else point['x']
                x = (facing * len(frames) + index) * stride + sx
                y = row * band + point['y']
                offset = (y * width + x) * 4
                pixels[offset:offset+4] = bytes.fromhex(point['color'][1:] + 'ff')

def chunk(tag, data):
    return struct.pack('>I', len(data)) + tag + data + struct.pack('>I', zlib.crc32(tag + data))

rows = b''.join(b'\0' + pixels[y * width * 4:(y + 1) * width * 4] for y in range(height))
out = root / 'public/sprites/cave-explorers.png'
out.parent.mkdir(parents=True, exist_ok=True)
out.write_bytes(b'\x89PNG\r\n\x1a\n' +
    chunk(b'IHDR', struct.pack('>IIBBBBB', width, height, 8, 6, 0, 0, 0)) +
    chunk(b'IDAT', zlib.compress(rows)) + chunk(b'IEND', b''))
