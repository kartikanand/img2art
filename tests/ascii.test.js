import test from 'node:test';
import assert from 'node:assert/strict';
import { convert, gridSize, runs, toText } from '../js/ascii.js';

const black = [0, 0, 0, 255];
const white = [255, 255, 255, 255];
const pixels = [...black, ...white];

test('grid keeps the image shape, allowing for tall characters', () => {
  assert.deepEqual(gridSize(200, 200, 100), { columns: 100, rows: 60 });
  assert.deepEqual(gridSize(1000, 1, 100), { columns: 100, rows: 1 });
});

test('dark pixels get ink on light paper, light pixels on dark paper', () => {
  assert.equal(toText(convert(pixels, 2, 1)), '@ ');
  assert.equal(toText(convert(pixels, 2, 1, { invert: true })), ' @');
});

test('classic style uses the threshold', () => {
  assert.equal(toText(convert(pixels, 2, 1, { charset: 'classic' })), '#.');
  assert.equal(toText(convert(pixels, 2, 1, { charset: 'classic', invert: true })), '.#');
});

test('neighbouring characters of one colour are grouped', () => {
  const [row] = convert([...black, ...black, ...white], 3, 1);
  assert.deepEqual(runs(row), [{ text: '@@', colour: '#000000' }, { text: ' ', colour: '#ffffff' }]);
});
