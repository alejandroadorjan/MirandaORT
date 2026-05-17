/**
 * Mirrors `miralib/studio/*.m` — keep in sync when adding/removing Studio libraries.
 */

export type StudioLib = {
  id: string;
  /** Exactly one line inserted at top of editor */
  includeLine: string;
  summary: string;
  exports: readonly string[];
};

export const STUDIO_LIBRARIES: StudioLib[] = [
  {
    id: 'math_extra',
    includeLine: '%include <studio/math_extra>',
    summary: 'Integer gcd · lcm · factorial',
    exports: ['gcd', 'lcm', 'factorial'],
  },
  {
    id: 'lists_extra',
    includeLine: '%include <studio/lists_extra>',
    summary: 'Windows · pairwise tuples · interleave',
    exports: ['windows', 'pairwise', 'interleave'],
  },
  {
    id: 'fib_defs',
    includeLine: '%include <studio/fib_defs>',
    summary: 'Classic doubly-recursive Fibonacci',
    exports: ['fib', 'fibonacci'],
  },
  {
    id: 'combinators',
    includeLine: '%include <studio/combinators>',
    summary: 'Small higher-order helpers',
    exports: ['applytwice', 'thrice', 'converse2'],
  },
];

export function ensureInclude(editorText: string, includeLine: string): string {
  const normalized = editorText.replace(/\r\n/g, '\n');
  const lines = normalized.split('\n');
  if (lines.some((ln) => ln.trim() === includeLine.trim())) {
    return normalized;
  }
  const first = lines[0]?.trim() ?? '';
  if (first.startsWith('||') || first === '') {
    let i = 0;
    while (i < lines.length && (lines[i]!.trim().startsWith('||') || lines[i]!.trim() === '')) {
      i += 1;
    }
    lines.splice(i, 0, includeLine, '');
    return lines.join('\n');
  }
  return `${includeLine}\n${normalized}`;
}
