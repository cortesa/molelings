export const CRYSTAL = 'crystal';
export const BASALT = 'basalt';
export const isProtected = layer => layer.material === CRYSTAL || layer.material === BASALT;
export const coversColumn = (layer, x) => x >= layer.start && x < layer.end;

// Right and bottom edges are exclusive, just like the terrain and canvas masks.
export function protectedIn(land, left, top, right, bottom) {
  return land.some(layer => isProtected(layer) && left < layer.end && layer.start < right &&
    top < (layer.bottom ?? Infinity) && layer.y < bottom);
}

export function preserveMaterials(expose, land, height) {
  const protectedLand = land.filter(isProtected);
  if (!protectedLand.length) return expose;

  function subtract(rect, layer) {
    const [x, y, w, h] = rect;
    const left = Math.max(x, layer.start), right = Math.min(x + w, layer.end);
    const top = Math.max(y, layer.y), bottom = Math.min(y + h, layer.bottom ?? height);
    if (left >= right || top >= bottom) return [rect];
    return [[x, y, w, top - y], [x, bottom, w, y + h - bottom],
      [x, top, left - x, bottom - top], [right, top, x + w - right, bottom - top]]
      .filter(([, , width, depth]) => width > 0 && depth > 0);
  }

  return (...rect) => {
    const visible = protectedLand.reduce((pieces, layer) => pieces.flatMap(piece => subtract(piece, layer)), [rect]);
    for (const piece of visible) expose(...piece);
  };
}
