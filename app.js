const $ = (id) => document.getElementById(id);
const canvas = document.createElement('canvas');
const ctx = canvas.getContext('2d', { willReadFrequently: true });
let image = null;

function render() {
  if (!image) return;
  const width = Number($('width').value);
  const height = Math.max(1, Math.round((width * image.naturalHeight) / image.naturalWidth));
  canvas.width = width;
  canvas.height = height;
  // transparent areas would otherwise read as black
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(image, 0, 0, width, height);
  const { data } = ctx.getImageData(0, 0, width, height);
  $('art').textContent = toAscii(data, width, height, Number($('threshold').value));
  $('copy').disabled = false;
}

function load(src) {
  const next = new Image();
  next.onload = () => {
    image = next;
    $('status').textContent = '';
    render();
  };
  next.onerror = () => { $('status').textContent = 'Could not read that image.'; };
  next.src = src;
}

$('file').addEventListener('change', (event) => {
  const [file] = event.target.files;
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => load(reader.result);
  reader.readAsDataURL(file);
});

$('sample').addEventListener('click', () => load('sample.bmp'));
$('width').addEventListener('input', render);
$('threshold').addEventListener('input', render);
$('copy').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText($('art').textContent);
    $('status').textContent = 'Copied.';
  } catch {
    $('status').textContent = 'Copy failed. Select the text and copy it manually.';
  }
});
