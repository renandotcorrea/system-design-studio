function escapeLabel(value) {
  const entities = { '&': '#38;', '#': '#35;', '"': '#quot;', '<': '#60;', '>': '#62;' };
  return String(value ?? '').replace(/[&#"<>]|\r?\n/g, (character) => entities[character] ?? ' ');
}

export function toMermaid(nodes, edges) {
  const ids = new Map(nodes.map((node, index) => [node.id, `n${index + 1}`]));
  const lines = ['flowchart LR'];

  for (const node of nodes) {
    const label = escapeLabel(node.data.label) || ' ';
    lines.push(node.data.kind === 'database'
      ? `    ${ids.get(node.id)}[("${label}")]`
      : `    ${ids.get(node.id)}["${label}"]`);
  }

  for (const edge of edges) {
    if (!ids.has(edge.source) || !ids.has(edge.target)) continue;
    const label = edge.label ? `|"${escapeLabel(edge.label)}"|` : '';
    lines.push(`    ${ids.get(edge.source)} -->${label} ${ids.get(edge.target)}`);
  }
  return lines.join('\n');
}
