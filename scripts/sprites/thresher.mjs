/** Old Thresher. Only the left half of the body is drawn; the scythe is added per frame. */
const SIZE = 48;
const HALF = `
........kkkk
.......khhhh
.......khhhh
......khhhhh
......krrrrr
..kkkkkhhhhh
.khhhhhhhhhh
..kkkkkkkkkk
....kttttttt
....kttttttt
....ktookttt
....ktooktTt
....ktttttTT
....kTtktktk
.....kTtktkt
......kkTTTT
...kkkknnnnn
..kwwwwwkntt
.kwwwwwwwknt
kwwwwwwwwwkn
kwwkwwwwwwwk
kwwkwwwwwwww
kwwkwwwwwwww
kwwkwwrwwwww
kwwkwwrrwwww
ktTkwwwwwwww
tttkwwwwwwww
.t.kkkkkkkkk
...knnnnnnyy
...kwwwwwwww
...kwwwwwwww
..kwwwwwwwww
..kwwwwwkwww
..kwwkwwkwww
..kwk.kwkwwk
..kk...kkwk.
...t..t..knn
.........knn
.........knn
.........knn
.......kkknn
......kTtTnt
.......kkkkk`.trim().split('\n').map((row) => row.padStart(12, '.'));

function put(grid, x, y, key) {
  if (x >= 0 && y >= 0 && x < SIZE && y < SIZE) grid[y][x] = key;
}

/** A thick line, or a curve through `bend`, with a dark outline. */
function stroke(grid, [x0, y0], [x1, y1], key, bend = [(x0 + x1) / 2, (y0 + y1) / 2]) {
  const points = Array.from({ length: 81 }, (_, i) => {
    const t = i / 80;
    const at = (a, b, c) => Math.round((1 - t) ** 2 * a + 2 * t * (1 - t) * b + t * t * c);
    return [at(x0, bend[0], x1), at(y0, bend[1], y1)];
  });
  for (const [x, y] of points) for (let dy = -1; dy <= 2; dy++) for (let dx = -1; dx <= 2; dx++) put(grid, x + dx, y + dy, 'k');
  for (const [x, y] of points) for (let dy = 0; dy <= 1; dy++) for (let dx = 0; dx <= 1; dx++) put(grid, x + dx, y + dy, key);
}

function frame({ x = 0, y = 0, eyes = 'o', shaft, blade, bend }) {
  const grid = Array.from({ length: SIZE }, () => Array(SIZE).fill('.'));
  HALF.forEach((half, row) => {
    [...half, ...[...half].reverse()].forEach((key, col) => {
      if (key !== '.') put(grid, col + 12 + x, row + 4 + y, key === 'o' ? eyes : key);
    });
  });
  stroke(grid, blade[0], blade[1], 'W', bend);
  stroke(grid, shaft[0], shaft[1], 'n');
  return grid.map((row) => row.join(''));
}

/** Idle, attacking (scythe raised), resting (scythe stuck in the ground), staggered (scythe dropped). */
export const THRESHER = [
  frame({ shaft: [[36, 45], [38, 8]], blade: [[38, 7], [45, 24]], bend: [46, 6] }),
  frame({ y: 1, eyes: 'y', shaft: [[35, 31], [43, 6]], blade: [[43, 4], [14, 3]], bend: [30, -3] }),
  frame({ y: 1, eyes: 'h', shaft: [[27, 30], [44, 36]], blade: [[44, 36], [35, 45]], bend: [46, 45] }),
  frame({ x: -2, y: 1, eyes: 'k', shaft: [[10, 45], [42, 45]], blade: [[42, 44], [33, 35]], bend: [44, 34] }),
];
