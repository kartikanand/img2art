import { convert, gridSize, runs, toText } from './ascii.js';
import { savePng, saveText } from './export.js';

const $ = (id) => document.getElementById(id);
const canvas = document.createElement('canvas');
const context = canvas.getContext('2d', { willReadFrequently: true });

let image = null;
let name = 'art';
let grid = [];
let latestLoad = 0;
let frame = 0;

const status = (message) => { $('status').textContent = message; };

async function load(blob, fileName) {
  if (!blob.type.startsWith('image/')) return status('That file is not an image.');
  const ticket = ++latestLoad;
  const url = URL.createObjectURL(blob);
  const next = new Image();
  next.src = url;
  try {
    await next.decode();
    if (!next.naturalWidth || !next.naturalHeight) throw new Error('no size');
  } catch {
    URL.revokeObjectURL(url);
    if (ticket === latestLoad) status('Could not read that image.');
    return;
  }
  // a newer image was chosen while this one was decoding
  if (ticket !== latestLoad) return URL.revokeObjectURL(url);

  if (image) URL.revokeObjectURL(image.src);
  image = next;
  name = fileName.replace(/\.[^.]*$/, '') || 'art';
  $('original').src = url;
  $('meta').textContent = `${fileName} · ${image.naturalWidth} × ${image.naturalHeight}`;
  $('workspace').hidden = false;
  status('');
  render();
}

function options() {
  return {
    charset: $('charset').value,
    contrast: Number($('contrast').value) / 100,
    threshold: Number($('threshold').value),
    invert: $('invert').checked,
  };
}

function render() {
  if (!image) return;
  const { columns, rows } = gridSize(image.naturalWidth, image.naturalHeight, Number($('width').value));
  canvas.width = columns;
  canvas.height = rows;
  // transparent areas would otherwise read as black
  context.fillStyle = '#fff';
  context.fillRect(0, 0, columns, rows);
  context.imageSmoothingQuality = 'high';
  context.drawImage(image, 0, 0, columns, rows);
  grid = convert(context.getImageData(0, 0, columns, rows).data, columns, rows, options());

  $('paper').classList.toggle('inverted', $('invert').checked);
  $('art').style.setProperty('--cols', columns);
  $('art').style.setProperty('--rows', rows);
  if ($('colour').checked) {
    $('art').replaceChildren(...grid.flatMap((row, y) => [
      ...runs(row).map((run) => {
        const span = document.createElement('span');
        span.style.color = run.colour;
        span.textContent = run.text;
        return span;
      }),
      y < grid.length - 1 ? '\n' : '',
    ]));
  } else {
    $('art').textContent = toText(grid);
  }
}

// At most one render per frame while a slider is being dragged.
function update() {
  $('threshold-field').hidden = $('charset').value !== 'classic';
  for (const output of document.querySelectorAll('output')) {
    const value = $(output.htmlFor[0]).value;
    output.textContent = output.htmlFor[0] === 'contrast' ? `${value}%` : value;
  }
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(render);
}

function takeFirst(files) {
  const file = [...files].find((f) => f.type.startsWith('image/')) ?? files[0];
  if (file) load(file, file.name || 'pasted-image');
}

$('file').addEventListener('change', (event) => {
  takeFirst(event.target.files);
  event.target.value = ''; // lets the same file be chosen again
});
$('replace').addEventListener('click', () => $('file').click());
$('sample').addEventListener('click', async () => {
  status('Loading sample…');
  try {
    const response = await fetch('sample.bmp');
    if (!response.ok) throw new Error(response.statusText);
    await load(await response.blob(), 'sample.bmp');
  } catch {
    status('Could not load the sample image.');
  }
});

document.addEventListener('paste', (event) => takeFirst(event.clipboardData.files));

// Accept drops anywhere, and stop the browser from opening the file instead.
let dragDepth = 0;
const setDragging = (depth) => {
  dragDepth = depth;
  document.body.classList.toggle('dragging', depth > 0);
};
document.addEventListener('dragenter', () => setDragging(dragDepth + 1));
document.addEventListener('dragleave', () => setDragging(dragDepth - 1));
document.addEventListener('dragover', (event) => event.preventDefault());
document.addEventListener('drop', (event) => {
  event.preventDefault();
  setDragging(0);
  takeFirst(event.dataTransfer.files);
});

for (const id of ['charset', 'width', 'contrast', 'threshold', 'colour', 'invert']) {
  $(id).addEventListener('input', update);
}

$('copy').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(toText(grid));
    status('Copied to the clipboard.');
  } catch {
    status('Copy failed. Download the .txt file instead.');
  }
});
$('save-txt').addEventListener('click', () => saveText(grid, name));
$('save-png').addEventListener('click', () => {
  const { color, backgroundColor } = getComputedStyle($('paper'));
  savePng(grid, name, { colour: $('colour').checked, ink: color, paper: backgroundColor });
});

update();
