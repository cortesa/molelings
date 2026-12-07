"""Prepare the supplied Amiga reference sheet for local/private test builds.

Requires Pillow. The input and generated PNG are intentionally not tracked.
"""
import argparse
import json
from pathlib import Path
from PIL import Image

LAYOUT = json.loads((Path(__file__).resolve().parents[1] / 'src/game/amigaAtlas.json').read_text())
CELL = LAYOUT['cell']


def create_atlas(source):
    image = Image.open(source).convert('RGBA')
    if image.size != (320, 374):
        raise ValueError('Expected the 320 × 374 Amiga sheet (The Spriters Resource #37732).')
    atlas = Image.new('RGBA', (CELL * LAYOUT['columns'], CELL * LAYOUT['rows']))
    for action, config in LAYOUT['actions'].items():
        row, count = config['row'], config['frames']
        for direction, (top, bottom) in enumerate(config['source']):
            for frame in range(count):
                x = CELL + CELL * frame
                crop = image.crop((x, top, x + CELL, bottom))
                data = crop.get_flattened_data() if hasattr(crop, 'get_flattened_data') else crop.getdata()
                crop.putdata([pixel if pixel[:3] != (0, 0, 0) else (0, 0, 0, 0) for pixel in data])
                if crop.getbbox() is None:
                    raise ValueError(f'Empty sprite: {action}, direction {direction}, frame {frame}')
                col = direction * count + frame
                atlas.paste(crop, (col * CELL, row * CELL + CELL - crop.height))
    return atlas


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', type=Path)
    parser.add_argument('output', type=Path, nargs='?', default=Path('.private-sprites/amiga.png'))
    args = parser.parse_args()
    args.output.parent.mkdir(exist_ok=True, parents=True)
    create_atlas(args.source).save(args.output)
