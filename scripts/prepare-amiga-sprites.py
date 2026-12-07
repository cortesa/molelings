"""Prepare the supplied Amiga reference sheet for local/private test builds.

Requires Pillow. The input and generated PNG are intentionally not tracked.
"""
import argparse
from pathlib import Path
from PIL import Image

CELL = 16
COLS = 16
ROWS = (
    (0, 10, 8),      # Walk right
    (10, 20, 8),     # Walk left
    (196, 209, 16),  # Build right
    (209, 222, 16),  # Build left
    (148, 158, 16),  # Block, front view
    (41, 52, 8),     # Fall right
    (53, 64, 8),     # Fall left
)


def create_atlas(source):
    image = Image.open(source).convert('RGBA')
    if image.size != (320, 374):
        raise ValueError('Expected the 320 × 374 Amiga sheet (The Spriters Resource #37732).')
    atlas = Image.new('RGBA', (CELL * COLS, CELL * len(ROWS)))
    for row, (top, bottom, count) in enumerate(ROWS):
        for frame in range(count):
            x = CELL + CELL * frame
            crop = image.crop((x, top, x + CELL, bottom))
            crop.putdata([pixel if pixel[:3] != (0, 0, 0) else (0, 0, 0, 0) for pixel in crop.getdata()])
            if crop.getbbox() is None:
                raise ValueError(f'Empty sprite at row {row}, frame {frame}')
            atlas.paste(crop, (frame * CELL, row * CELL + CELL - crop.height))
    return atlas


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', type=Path)
    parser.add_argument('output', type=Path, nargs='?', default=Path('.private-sprites/amiga.png'))
    args = parser.parse_args()
    args.output.parent.mkdir(exist_ok=True, parents=True)
    create_atlas(args.source).save(args.output)
