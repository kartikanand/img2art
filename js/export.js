import { CHAR_ASPECT, runs, toText } from './ascii.js';

function save(blob, name) {
  const url = URL.createObjectURL(blob);
  const link = Object.assign(document.createElement('a'), { href: url, download: name });
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export function saveText(grid, name) {
  save(new Blob([toText(grid)], { type: 'text/plain' }), `${name}.txt`);
}

export function savePng(grid, name, { colour, ink, paper }) {
  const size = 16;
  const charWidth = size * CHAR_ASPECT;
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(grid[0].length * charWidth);
  canvas.height = grid.length * size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.font = `${size}px ui-monospace, "DejaVu Sans Mono", monospace`;
  ctx.textBaseline = 'top';

  grid.forEach((row, y) => {
    let x = 0;
    for (const run of colour ? runs(row) : [{ text: toText([row]), colour: ink }]) {
      ctx.fillStyle = run.colour;
      for (const char of run.text) ctx.fillText(char, x++ * charWidth, y * size);
    }
  });
  canvas.toBlob((blob) => save(blob, `${name}.png`), 'image/png');
}
