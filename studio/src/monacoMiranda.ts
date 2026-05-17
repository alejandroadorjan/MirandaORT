/**
 * Lightweight Miranda-ish highlighting for Miranda Studio (Monarch).
 */
import type { Monaco } from '@monaco-editor/react';

let registered = false;

export function registerMirandaLanguage(monaco: Monaco): void {
  if (registered) return;
  registered = true;

  monaco.languages.register({ id: 'miranda' });

  monaco.languages.setMonarchTokensProvider('miranda', {
    defaultToken: '',
    tokenizer: {
      root: [
        [/^\s*\|\|.*$/, 'comment.line'],
        [/%(?:include|export|free|insert|list)/, 'keyword.directive'],
        [/\b(if|otherwise|where|abstype)\b/, 'keyword'],
        [/"(?:[^"\\]|\\.)*"/, 'string'],
        [/'([^'\\]|\\.)'/, 'string.char'],
        [/\d+\.\d+(?:[eE][+-]?\d+)?(?=\s|[,;:=[\]()]|$)/, 'number.float'],
        [/\d+(?=\s|[,;:=[\]()]|$)/, 'number'],
      ],
    },
  });

  monaco.languages.setLanguageConfiguration('miranda', {
    brackets: [
      ['(', ')'],
      ['[', ']'],
    ],
    autoClosingPairs: [
      { open: '(', close: ')' },
      { open: '[', close: ']' },
      { open: '"', close: '"' },
      { open: "'", close: "'" },
    ],
  });
}
