const files = import.meta.glob('../challenges/*.md', { eager: true, query: '?raw', import: 'default' });

export const challenges = Object.entries(files)
  .map(([path, content]) => {
    const id = path.split('/').pop().replace(/\.md$/, '');
    const heading = content.match(/^#\s+(.+)$/m)?.[1] ?? id;
    const title = heading.replace(/^Desafio\s+\d+:\s*/i, '');
    const description = content.split(/\n\s*\n/).find((paragraph) => !paragraph.trimStart().startsWith('#'))?.trim() ?? '';
    return { id, title, description, content };
  })
  .sort((a, b) => a.id.localeCompare(b.id, 'pt-BR', { numeric: true }));
