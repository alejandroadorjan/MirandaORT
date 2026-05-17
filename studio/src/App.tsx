import { useCallback, useEffect, useRef, useState } from 'react';
import Editor from '@monaco-editor/react';

import './index.css';

import { DEFAULT_CODE, EXAMPLES } from './examples';
import { ensureInclude, STUDIO_LIBRARIES } from './libraries';
import { registerMirandaLanguage } from './monacoMiranda';

type Health = { ok: boolean; miraError: string | null; version?: string };

type RunResult =
  | { pending: true }
  | {
      pending: false;
      stdout: string;
      stderr: string;
      exitCode: number;
      ms: number;
      timedOut?: boolean;
      clientError?: string;
      httpError?: string;
    };

export default function App() {
  const [theme, setTheme] = useState<'dark' | 'light'>(() =>
    typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: light)').matches
      ? 'light'
      : 'dark',
  );
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const [code, setCode] = useState(DEFAULT_CODE);
  const [activeTab, setActiveTab] = useState<'out' | 'err'>('out');
  const [health, setHealth] = useState<Health>({ ok: true, miraError: null });
  const [result, setResult] = useState<RunResult>({ pending: false, stdout: '', stderr: '', exitCode: 0, ms: 0 });
  const runSeq = useRef(0);
  const runRef = useRef<() => Promise<void>>(async () => undefined);

  useEffect(() => {
    fetch('/api/health')
      .then((r) => r.json())
      .then((j: Partial<Health>) =>
        setHealth({ ok: Boolean(j.ok), miraError: j.miraError ?? null, version: j.version }),
      )
      .catch(() => setHealth({ ok: false, miraError: 'Studio server unreachable' }));
  }, []);

  const run = useCallback(async () => {
    const seq = ++runSeq.current;
    setResult({ pending: true });
    setActiveTab('out');
    try {
      const res = await fetch('/api/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ source: code }),
      });
      let body: Record<string, unknown> = {};
      try {
        body = (await res.json()) as Record<string, unknown>;
      } catch {
        /* ignored */
      }
      if (runSeq.current !== seq) return;
      if (!res.ok) {
        const clientError = typeof body.clientError === 'string' ? body.clientError : `HTTP ${res.status}`;
        setResult({
          pending: false,
          stdout: '',
          stderr: typeof body.stderr === 'string' ? body.stderr : '',
          exitCode: 1,
          ms: 0,
          httpError: clientError,
        });
        setActiveTab('err');
        return;
      }
      const stdout = typeof body.stdout === 'string' ? body.stdout : '';
      const stderr = typeof body.stderr === 'string' ? body.stderr : '';
      const exitCode = typeof body.exitCode === 'number' ? body.exitCode : 1;
      const ms = typeof body.ms === 'number' ? body.ms : 0;
      const timedOut = Boolean(body.timedOut);
      setResult({ pending: false, stdout, stderr, exitCode, ms, timedOut });
      setActiveTab(stderr.trim() !== '' ? 'err' : 'out');
    } catch {
      if (runSeq.current !== seq) return;
      setResult({
        pending: false,
        stdout: '',
        stderr: '',
        exitCode: 1,
        ms: 0,
        httpError: 'Network error while contacting the studio API.',
      });
      setActiveTab('err');
    }
  }, [code]);

  useEffect(() => {
    runRef.current = run;
  }, [run]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        void run();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [run]);

  const onPickExample = (id: string) => {
    const ex = EXAMPLES.find((x) => x.id === id);
    if (ex) setCode(ex.code);
  };

  return (
    <div className="app-shell">
      <header className="app-bar">
        <div className="brand">
          <h1>Miranda Studio</h1>
          <p>Monaco editor • native interpreter • instant feedback</p>
        </div>
        <nav className="toolbar" aria-label="Actions">
          <label className="select-like">
            <span aria-hidden>Samples</span>
            <select
              aria-label="Load sample program"
              onChange={(e) => {
                onPickExample(e.target.value);
                e.target.blur();
              }}
              defaultValue=""
            >
              <option value="" disabled hidden>
                Load sample…
              </option>
              {EXAMPLES.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {ex.label}
                </option>
              ))}
            </select>
          </label>

          <label className="select-like">
            <span aria-hidden>Add lib</span>
            <select
              aria-label="Insert studio library include"
              value=""
              onChange={(e) => {
                const id = e.target.value;
                if (!id) return;
                const lib = STUDIO_LIBRARIES.find((l) => l.id === id);
                if (lib) setCode((prev) => ensureInclude(prev, lib.includeLine));
              }}
            >
              <option value="">Add library (%include)…</option>
              {STUDIO_LIBRARIES.map((lib) => (
                <option key={lib.id} value={lib.id}>
                  {lib.id} — {lib.summary}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            aria-pressed={theme === 'light'}
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
          >
            {theme === 'dark' ? 'Light' : 'Dark'} theme
          </button>

          <button
            type="button"
            className="btn btn-primary"
            onClick={() => void run()}
            disabled={Boolean(result.pending) || !health.ok}
            aria-busy={result.pending ? 'true' : 'false'}
          >
            {result.pending ? (
              <>
                <span className="pulse" aria-hidden /> Running…
              </>
            ) : (
              <>
                Run <kbd className="chip" style={{ background: 'rgb(255 255 255 / 0.25)', color: 'inherit' }}>
                  ⌘↵
                </kbd>
              </>
            )}
          </button>
        </nav>
      </header>

      <aside
        className={`banner${!health.ok && health.miraError ? ' visible' : ''}`}
        role="alert"
        aria-live="polite"
      >
        {!health.ok && health.miraError ? <strong>Error: </strong> : null}
        {!health.ok && health.miraError ? health.miraError : null}
      </aside>

      <main className="workspace">
        <section className="editor-card" aria-label="Miranda editor">
          <div className="card-head">
            <span style={{ letterSpacing: '0.06em' }}>Script · main</span>
            <div className="chip-row">
              {health.version ? <span className="chip">mira v{health.version}</span> : null}
              <span className="chip">Temp file ▸ −exec</span>
              <span className="chip">&lt;studio/…&gt; libs</span>
            </div>
          </div>
          <div className="editor-body">
            <div className="monaco-editor-host">
              <Editor
                path="snippet.m"
                defaultLanguage="miranda"
                language="miranda"
                theme={theme === 'dark' ? 'vs-dark' : 'vs'}
                value={code}
                onChange={(value) => setCode(value ?? '')}
                beforeMount={(monacoApi) => registerMirandaLanguage(monacoApi)}
                onMount={(editor, monacoApi) => {
                  editor.addCommand(monacoApi.KeyMod.CtrlCmd | monacoApi.KeyCode.Enter, () => {
                    void runRef.current();
                  });
                }}
                height="clamp(340px, 58vh, 760px)"
                options={{
                  fontFamily: "'JetBrains Mono', ui-monospace, monospace",
                  fontSize: 13.5,
                  lineHeight: 22,
                  minimap: { enabled: false },
                  scrollBeyondLastLine: false,
                  wordWrap: 'on',
                  padding: { top: 12, bottom: 12 },
                  tabSize: 2,
                  insertSpaces: true,
                  unicodeHighlight: { ambiguousCharacters: false },
                  automaticLayout: true,
                  renderWhitespace: 'selection',
                  smoothScrolling: true,
                }}
              />
            </div>
          </div>
        </section>

        <section className="console-card" aria-label="Output">
          <div className="card-head">
            <span style={{ letterSpacing: '0.06em' }}>Execution</span>
            <span className="chip-row chip">miranda core</span>
          </div>
          <div className="tabs" role="tablist">
            <button
              type="button"
              role="tab"
              data-active={(activeTab === 'out').toString()}
              aria-selected={activeTab === 'out'}
              onClick={() => setActiveTab('out')}
            >
              Stdout
            </button>
            <button
              type="button"
              role="tab"
              data-active={(activeTab === 'err').toString()}
              aria-selected={activeTab === 'err'}
              onClick={() => setActiveTab('err')}
            >
              Diagnostics
            </button>
          </div>
          <div className="console-body">
            {activeTab === 'out' ? (
              <pre
                className={`stream${
                  result.pending === false && !result.stdout.trim() ? ' empty' : ''
                }`}
                aria-live="polite"
              >
                {!result.pending ? result.stdout : ''}
              </pre>
            ) : (
              <pre className="stream err" aria-live="polite">
                {result.pending ? (
                  '…running'
                ) : (
                  <>
                    {!result.pending && result.httpError ? (
                      <>
                        <span className="err-prefix">HTTP / client</span>
                        {'\n'}
                        {result.httpError}
                        {'\n\n'}
                      </>
                    ) : null}
                    {!result.pending && result.stderr ? (
                      <>
                        <span className="err-prefix">stderr</span>
                        {'\n'}
                        {result.stderr}
                      </>
                    ) : !result.pending && !result.stderr && !result.httpError ? (
                      <span style={{ opacity: 0.7 }}>No diagnostics · clean run.</span>
                    ) : null}
                  </>
                )}
              </pre>
            )}
          </div>

          <div
            className={
              result.pending === false && result.exitCode === 0 ? 'status-bar status-ok' : 'status-bar'
            }
          >
            {result.pending ? (
              <>
                <span className="dot-indicator pulse" aria-hidden />
                Waiting for subprocess…
              </>
            ) : (
              <>
                <span aria-hidden>{result.pending === false && result.exitCode === 0 ? '✓ ' : ''}</span>
                Exit {!result.pending && 'exitCode' in result ? result.exitCode : '—'}{' '}
                {result.pending === false && typeof result.ms === 'number'
                  ? `· ${Math.max(1, Math.round(result.ms))} ms`
                  : ''}
                {result.pending === false && Boolean(result.timedOut) ? ' · timed out' : ''}
              </>
            )}
          </div>
        </section>
      </main>

      <div className="screen-reader" aria-live="assertive">
        {!result.pending &&
        typeof result.exitCode === 'number' &&
        result.exitCode !== 0 &&
        activeTab !== 'err'
          ? 'Run finished with errors'
          : ''}
      </div>
    </div>
  );
}
