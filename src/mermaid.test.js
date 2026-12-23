import test from 'node:test';
import assert from 'node:assert/strict';
import { toMermaid } from './mermaid.js';

test('exports nodes, database shapes and labeled connections', () => {
  assert.equal(toMermaid([
    { id: 'a', data: { label: 'API', kind: 'service' } },
    { id: 'b', data: { label: 'Dados', kind: 'database' } },
  ], [{ source: 'a', target: 'b', label: 'lê' }]),
  'flowchart LR\n    n1["API"]\n    n2[("Dados")]\n    n1 -->|"lê"| n2');
});

test('escapes labels and ignores connections to missing nodes', () => {
  assert.equal(toMermaid(
    [{ id: 'a', data: { label: 'A "&#<>\nB' } }],
    [{ source: 'a', target: 'missing' }],
  ), 'flowchart LR\n    n1["A #quot;#38;#35;#60;#62; B"]');
});

test('exports an empty node label as a valid blank Mermaid label', () => {
  assert.equal(toMermaid([{ id: 'a', data: { label: '' } }], []), 'flowchart LR\n    n1[" "]');
});
