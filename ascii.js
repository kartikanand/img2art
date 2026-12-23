// Convert RGBA pixel data to ASCII art: '#' for dark pixels, '.' for the rest.
function toAscii(pixels, width, height, threshold) {
  const lines = [];
  for (let y = 0; y < height; y++) {
    let line = '';
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const luma = 0.299 * pixels[i] + 0.587 * pixels[i + 1] + 0.114 * pixels[i + 2];
      // two characters per pixel keeps the aspect ratio roughly square
      line += luma < threshold ? '# ' : '. ';
    }
    lines.push(line);
  }
  return lines.join('\n');
}
