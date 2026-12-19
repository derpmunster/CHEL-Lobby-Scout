import assert from 'node:assert/strict';
import { test } from 'node:test';
import { board, dark, light, white } from '../src/ui/palette';

const lum = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };

test('text and outlines are readable in both modes', () => {
  for (const [mode, c] of Object.entries({ light, dark })) {
    const text: [string, string, string][] = [
      ...(['text', 'muted', 'accent', 'danger', 'notice'] as const).flatMap((k) => (['bg', 'card'] as const).map((on): [string, string, string] => [`${k} on ${on}`, c[k], c[on]])),
      ['text on raised', c.text, c.raised], ['main button', c.onOrange, c.orange], ['white on fill', white, c.fill], ['white on header', white, c.band],
    ];
    for (const [what, a, b] of text) assert.ok(contrast(a, b) >= 4.5, `${mode} ${what}: ${contrast(a, b).toFixed(2)}`);
    for (const on of [c.bg, c.card]) assert.ok(contrast(c.edge, on) >= 3, `${mode} edge: ${contrast(c.edge, on).toFixed(2)}`);
  }
  for (const [a, b] of [[board.text, board.bg], [board.lit, board.bg], [white, board.button]]) assert.ok(contrast(a, b) >= 4.5);
});
