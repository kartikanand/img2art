// Pure conversion logic, with no DOM access so it can be tested in Node.

// Each ramp runs from least ink to most ink.
export const CHARSETS = {
  standard: ' .:-=+*#%@',
  detailed: ' .\'`^",:;Il!i><~+_-?][}{1)(|/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$',
  blocks: ' ░▒▓█',
  classic: '.#',
};

// Width of a monospace character relative to its height at line-height 1.
export const CHAR_ASPECT = 0.6;

export function gridSize(imageWidth, imageHeight, columns) {
  const rows = Math.max(1, Math.round((columns * imageHeight * CHAR_ASPECT) / imageWidth));
  return { columns, rows };
}

const clamp = (value) => Math.min(255, Math.max(0, value));

/**
 * Turn RGBA pixels, one per character, into rows of characters and colours.
 * On light paper dark pixels get the most ink; on dark paper light pixels do.
 */
export function convert(pixels, columns, rows, { charset = 'standard', contrast = 1, threshold = 128, invert = false } = {}) {
  const ramp = [...CHARSETS[charset]];
  const adjust = (channel) => clamp((channel - 128) * contrast + 128);

  return Array.from({ length: rows }, (_, y) =>
    Array.from({ length: columns }, (_, x) => {
      const i = (y * columns + x) * 4;
      const [r, g, b] = [adjust(pixels[i]), adjust(pixels[i + 1]), adjust(pixels[i + 2])];
      const luma = 0.299 * r + 0.587 * g + 0.114 * b;
      const ink = invert ? luma / 255 : 1 - luma / 255;
      const index = charset === 'classic'
        ? Number(invert ? luma >= threshold : luma < threshold)
        : Math.round(ink * (ramp.length - 1));
      return { char: ramp[index], colour: toHex(r, g, b) };
    }));
}

// Colours are rounded so neighbouring characters can share one element.
function toHex(...channels) {
  return '#' + channels
    .map((c) => clamp(Math.round(c / 17) * 17).toString(16).padStart(2, '0'))
    .join('');
}

export const toText = (grid) => grid.map((row) => row.map((cell) => cell.char).join('')).join('\n');

// Group neighbouring characters of the same colour.
export function runs(row) {
  const result = [];
  for (const { char, colour } of row) {
    const last = result.at(-1);
    if (last?.colour === colour) last.text += char;
    else result.push({ text: char, colour });
  }
  return result;
}
