// Local whole-pixel flow rules ported from the water laboratory. The game
// reuses scratch buffers and sleeps between terrain/source changes.
export const AIR = 0, ROCK = 1, WATER = 2;

function downhill(c, before, w, x, y, dir, verticalVacancy, corners) {
  for (let q = x + dir; q > 0 && q < w - 1; q += dir) {
    const i = y * w + q;
    if (c[i] === ROCK) return Infinity;
    if (c[i] !== AIR) continue;
    const ledge = c[i + w - dir] === ROCK;
    const openDrop = c[i + w] === AIR && before[i + w] === AIR && !corners[i + w];
    if (openDrop || (ledge && verticalVacancy[i])) return Math.abs(x - q);
  }
  return Infinity;
}

export function moveLiquid(state) {
  const { width: w, height, cells: c, before, arrived, verticalVacancy, fed,
    corners, sideVacancy, diagonalDeparture } = state;
  let { min, max } = state;
  before.set(c);
  arrived.fill(0);
  verticalVacancy.fill(0);
  fed.fill(0);
  corners.fill(0);
  sideVacancy.fill(0);
  diagonalDeparture.fill(0);
  const turn = state.tick % 2 ? -1 : 1;
  const dirs = [turn, -turn];
  let moves = 0;
  const move = (from, to) => {
    c[from] = AIR;
    c[to] = WATER;
    arrived[to] = 1;
    moves++;
    if (to < min) min = to;
    if (to > max) max = to;
  };

  for (let y = Math.min(height - 2, Math.floor(max / w)); y >= Math.floor(min / w) && y > 0; y--) {
    const row = y * w;
    const at = j => row + (turn === 1 ? j : w - 1 - j);
    function diagonal(i, dir, earlierGap) {
      const side = i + dir;
      const to = side + w;
      return c[side] === AIR && !verticalVacancy[side] && c[to] === AIR &&
        (!earlierGap || before[to] === AIR) &&
        (before[to] === AIR || before[i - w] === WATER ||
          (sideVacancy[to] && before[i - w - dir] === WATER)) &&
        (before[to + w] !== AIR || c[to + w] !== AIR) && !fed[to];
    }
    function slide(i, dir) {
      move(i, i + w + dir);
      corners[i + dir] = 1;
      diagonalDeparture[i] = 1;
      fed[i + w + dir] = 1;
    }
    const fallDirs = y === height - 3 ? [-turn, turn] : dirs;
    // Give open vertical drops priority. A stable adjacent gap may take
    // precedence over a temporary gap vacated farther down this same tick.
    for (let j = 1; j < w - 1; j++) {
      const i = at(j);
      if (c[i] !== WATER || arrived[i] || c[i + w] !== AIR) continue;
      const target = before[i + w] === AIR ? undefined :
        fallDirs.find(dir => before[i - dir] === WATER && before[i - w - dir] === WATER && diagonal(i, dir, true));
      if (target !== undefined) slide(i, target);
      else {
        move(i, i + w);
        verticalVacancy[i] = 1;
      }
    }
    // A diagonal can free a corner for its neighbour, so revisit the row
    // until no more unmoved particles can fill a gap below it.
    let sliding;
    do {
      sliding = false;
      for (let j = 1; j < w - 1; j++) {
        const i = at(j);
        if (c[i] !== WATER || arrived[i]) continue;
        const target = fallDirs.find(dir => diagonal(i, dir, false));
        if (target === undefined) continue;
        slide(i, target);
        sliding = true;
      }
    } while (sliding);

    // When a falling column can no longer spread diagonally, make room
    // underneath it by shifting a supported row toward its nearest edge.
    for (let j = 1; j < w - 1; j++) {
      const i = at(j);
      if (c[i] !== WATER || arrived[i] || c[i - w] !== WATER || c[i + w] === AIR) continue;
      if (c[i - w - 1] === WATER || c[i - w + 1] === WATER) continue;
      if (dirs.some(dir => c[i + dir] === AIR && c[i - w + dir] === AIR)) continue;
      const edges = dirs.map(dir => {
        let q = i + dir;
        while (q > row && q < row + w - 1 && c[q] === WATER &&
               c[q + w] !== AIR && !arrived[q]) q += dir;
        return { dir, q, distance: Math.abs(q - i) };
      }).filter(({q}) => q > row && q < row + w - 1 && c[q] === AIR && c[q + w] !== AIR)
        .sort((a, b) => a.distance - b.distance);
      if (!edges.length) continue;
      const { dir, q } = edges[0];
      for (let to = q; to !== i; to -= dir) move(to - dir, to);
      fed[i] = 1;
    }

    // Work from the edge of a pool. A contiguous chain shifts one cell per
    // pixel, stopping where the vacancy can refill from the next layer up.
    for (let j = 1; j < w - 1; j++) {
      const i = at(j);
      if (c[i] !== WATER || arrived[i]) continue;
      const x = i - row;
      const routes = dirs.filter(dir => c[i + dir] === AIR && !fed[i + dir] && !corners[i + dir] && !diagonalDeparture[i + dir])
        .map(dir => ({ dir, distance: downhill(c, before, w, x, y, dir, verticalVacancy, corners) }))
        .filter(route => Number.isFinite(route.distance) &&
          (before[i - w] === WATER || c[i + w] === ROCK || c[i + 2 * w + route.dir] === AIR))
        .sort((a, b) => a.distance - b.distance);
      if (!routes.length) {
        const to = i + turn;
        if (c[to] === AIR && verticalVacancy[to] && before[i - w] === AIR &&
            before[i - w - turn] === WATER && c[to + w] === WATER) {
          move(i, to);
          sideVacancy[i] = 1;
        }
        continue;
      }
      const { dir } = routes[0];
      let from = i;
      for (;;) {
        move(from, from + dir);
        fed[from + dir] = 1;
        // Don't displace the whole row if a column above can feed it.
        if (c[from - w] === WATER) break;
        const behind = from - dir;
        if (behind <= row || behind >= row + w - 1 ||
            c[behind] !== WATER || arrived[behind] || c[behind + w] === AIR) break;
        from = behind;
      }
      fed[from] = 1;
    }
  }
  state.min = min;
  state.max = max;
  state.tick++;
  return moves;
}

// When the local rules stall, find a connected, non-ascending route through
// air. Each horizontal air span shares its deepest reachable outlet. The
// search is linear in scene size, rather than one flood fill per particle.
function startDescent({ cells, width, height }) {
  const best = new Int32Array(cells.length).fill(-1);
  const next = new Int32Array(cells.length).fill(-1);
  for (let y = height - 2; y > 0; y--) {
    const row = y * width, end = row + width - 1;
    for (let p = row + 1; p < end;) {
      const first = p;
      let outlet = -1;
      for (; p < end && cells[p] === AIR; p++) {
        const to = p + width;
        if (cells[to] === AIR && (outlet === -1 || best[to] > best[outlet + width])) outlet = p;
      }
      if (first === p) { p++; continue; }
      for (let i = first; i < p; i++) {
        best[i] = outlet === -1 ? y : best[outlet + width];
        if (outlet !== -1) next[i] = i === outlet ? i + width : i + Math.sign(outlet - i);
      }
    }
  }
  let source = -1, target = -1, drop = 0;
  for (let i = width; i < cells.length - width; i++) {
    if (cells[i] !== WATER || cells[i - width] === WATER) continue;
    const y = Math.floor(i / width);
    for (const to of [i + width, i - 1, i + 1]) {
      if (best[to] - y <= drop) continue;
      drop = best[to] - y;
      source = i;
      target = to;
    }
  }
  if (source < 0) return [];
  const path = [source];
  for (let i = target; i !== -1; i = next[i]) path.push(i);
  return path;
}

// One integer cell per step. Only redistribute the exposed partial row over
// contiguous wet support, never through rock or across disconnected pools.
function spreadRemainder({ cells, width, height }) {
  for (let y = 1; y < height - 2; y++) {
    const end = (y + 1) * width - 1;
    for (let i = y * width + 1; i < end;) {
      const start = i, occupied = [];
      while (i < end && cells[i] !== ROCK && cells[i + width] === WATER && cells[i - width] === AIR) {
        if (cells[i] === WATER) occupied.push(i);
        i++;
      }
      if (i === start) { i++; continue; }
      const size = i - start;
      if (!occupied.length || occupied.length === size) continue;
      const desired = j => start + Math.floor((j + .5) * size / occupied.length);
      const left = occupied.findIndex((at, j) => at > desired(j) && cells[at - 1] === AIR);
      if (left !== -1) return [occupied[left], occupied[left] - 1];
      const right = occupied.findLastIndex((at, j) => at < desired(j) && cells[at + 1] === AIR);
      if (right !== -1) return [occupied[right], occupied[right] + 1];
    }
  }
  return [];
}

export function settleLiquid(state) {
  if (state.path.length < 2 || state.cells[state.path[0]] !== WATER || state.cells[state.path[1]] !== AIR) {
    state.path = startDescent(state);
    if (!state.path.length) state.path = spreadRemainder(state);
  }
  if (state.path.length < 2) return 0;
  const from = state.path.shift(), to = state.path[0];
  state.cells[from] = AIR;
  state.cells[to] = WATER;
  state.min = Math.min(state.min, to);
  state.max = Math.max(state.max, to);
  return 1;
}

export function liquidFingerprint({ cells, tick, min, max }) {
  let hash = tick % 2 + 1;
  for (let i = min; i <= max; i++) if (cells[i] === WATER) hash = Math.imul(hash ^ i, 16777619);
  return hash;
}

// A waterfall stays granular above the pool, but a connected pool is not a
// pile of sand. Its surface can drain laterally into every lower opening
// along the same unobstructed row, not just into the neighbouring column.
export function levelWaterfallPool(state, { left, right, waterfall }) {
  const { cells, width, height } = state;
  const first = left + 1, end = right + 1;
  const top = 1 + waterfall.top + 6;
  let moved = 0;
  for (let y = top; y < height - 2; y++) {
    const row = y * width;
    for (let x = first; x < end;) {
      const start = x, donors = [], deep = [], shelf = [];
      while (x < end && cells[row + x] !== ROCK) {
        const i = row + x++;
        // Free-falling particles are animated by moveLiquid, not by refill.
        if (cells[i] === WATER && cells[i + width] !== AIR) donors.push(i);
      }
      if (x === start) { x++; continue; }
      // A settled surface can extend over a dry shelf when the water reaches
      // its lip. Walls, and spans without a wet connection, still block it.
      for (let a = start; a < x;) {
        const begin = a, ledge = [];
        let connected = false;
        while (a < x) {
          const to = row + width + a;
          if (cells[to] === ROCK || cells[to + width] === AIR) break;
          if (cells[to + width] === WATER) {
            connected = true;
            if (cells[to] === AIR) deep.push(to);
          } else if (cells[to] === AIR) ledge.push(to);
          a++;
        }
        if (connected) shelf.push(...ledge);
        if (a === begin) a++;
      }
      let used = 0;
      for (const available of [deep, shelf]) {
        const n = Math.min(donors.length - used, available.length);
        for (let j = 0; j < n; j++) {
          const from = donors[used++];
          const to = available[Math.floor((j + .5) * available.length / n)];
          cells[from] = AIR;
          cells[to] = WATER;
          state.max = Math.max(state.max, to);
          moved++;
        }
      }
    }
  }
  return moved;
}
