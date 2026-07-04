import { Fragment, type ReactElement } from 'react';

/**
 * Lesson `content` is plain prose: paragraphs separated by blank lines, with
 * occasional code / `Output:` snippets and `- ` bullet lists. Renders those
 * blocks into elements suitable for placing inside a chat bubble.
 */

function looksLikeCode(block: string): boolean {
  const first = block.split('\n')[0].trim();
  return /^(print\(|Output:|>>>)/.test(first);
}

function renderBlock(block: string, key: number): ReactElement {
  if (looksLikeCode(block)) {
    return (
      <pre key={key}>
        <code>{block}</code>
      </pre>
    );
  }

  const lines = block.split('\n');
  const bulletLines = lines.filter((l) => l.trim().startsWith('- '));

  if (bulletLines.length > 0) {
    const intro = lines.filter((l) => !l.trim().startsWith('- ')).join(' ').trim();
    return (
      <Fragment key={key}>
        {intro && <p>{intro}</p>}
        <ul>
          {bulletLines.map((l, i) => (
            <li key={i}>{l.trim().replace(/^-\s+/, '')}</li>
          ))}
        </ul>
      </Fragment>
    );
  }

  return <p key={key}>{block.replace(/\n/g, ' ')}</p>;
}

export function LessonBody({ content }: { content: string }) {
  const blocks = content.split(/\n{2,}/).filter((b) => b.trim().length > 0);
  return <>{blocks.map(renderBlock)}</>;
}
