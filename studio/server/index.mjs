/**
 * Miranda Studio API — runs the native `mira` binary next to this repo root.
 */

import express from 'express';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
/** Repository root (`miranda/`), containing `mira`, `miralib/`, `studio/` */
const REPO_ROOT = path.resolve(__dirname, '..', '..');

const PORT = Number(process.env.MIRANDA_STUDIO_PORT ?? 4987);
const MAX_SOURCE_BYTES = 256 * 1024;
const EXEC_TIMEOUT_MS = Math.min(Math.max(Number(process.env.MIRA_TIMEOUT_MS ?? 30_000) || 30_000, 1000), 120_000);

const PROD = process.env.NODE_ENV === 'production';
const distDir = path.join(__dirname, '..', 'dist');

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: MAX_SOURCE_BYTES }));

function miraPath() {
  return path.join(REPO_ROOT, process.platform === 'win32' ? 'mira.exe' : 'mira');
}

function ensureMira() {
  const p = miraPath();
  try {
    fs.accessSync(p, fs.constants.F_OK);
    return null;
  } catch {
    return `Interpreter not found at ${p}. Run \`make\` in ${REPO_ROOT} first.`;
  }
}

app.get('/api/health', (_req, res) => {
  const err = ensureMira();
  let version = '?';
  try {
    version = fs.readFileSync(path.join(REPO_ROOT, 'miralib', '.version'), 'utf8').trim().split(/\s+/)[0] ?? '?';
  } catch {
    /* mirror missing pre-build clone */
  }
  res.json({ ok: !err, miraError: err, version, repoRoot: REPO_ROOT });
});

app.post('/api/run', (req, res) => {
  const errPre = ensureMira();
  if (errPre) {
    res.status(503).json({
      stderr: `${errPre}\n`,
      stdout: '',
      exitCode: 127,
      ms: 0,
    });
    return;
  }

  const source = typeof req.body?.source === 'string' ? req.body.source : '';
  if (!source.trim()) {
    res.status(400).json({
      stderr: '',
      stdout: '',
      exitCode: 1,
      ms: 0,
      clientError: 'Empty source',
    });
    return;
  }
  const buf = Buffer.byteLength(source, 'utf8');
  if (buf > MAX_SOURCE_BYTES) {
    res.status(413).json({ clientError: 'Source too large' });
    return;
  }

  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'miranda-studio-'));
  const scriptPath = path.join(tmpRoot, 'snippet.m');

  try {
    fs.writeFileSync(scriptPath, source, 'utf8');
  } catch (e) {
    res.status(500).json({ clientError: 'Failed to write temporary script' });
    return;
  }

  const start = Date.now();
  let stdout = '';
  let stderr = '';

  const child = spawn(miraPath(), ['-exec', scriptPath], {
    cwd: REPO_ROOT,
    env: {
      ...process.env,
      MIRALIB: path.join(REPO_ROOT, 'miralib'),
    },
  });

  let killedForTimeout = false;
  const killer = setTimeout(() => {
    killedForTimeout = true;
    child.kill('SIGTERM');
  }, EXEC_TIMEOUT_MS);

  child.stdout?.on('data', (d) => {
    stdout += d.toString();
  });
  child.stderr?.on('data', (d) => {
    stderr += d.toString();
  });

  child.once('error', (e) => {
    stderr += `spawn error: ${e.message}\n`;
  });

  child.once('close', (code, killSignal) => {
    clearTimeout(killer);
    try {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    } catch {
      /* ignore */
    }
    const ms = Date.now() - start;
    const timedOut = killedForTimeout && killSignal === 'SIGTERM';

    if (timedOut) {
      stderr += `\n[studio] Stopped after ${EXEC_TIMEOUT_MS} ms (timeout).\n`;
    }
    const exitCode = code ?? (killSignal ? 143 : 1);
    res.json({
      stdout,
      stderr,
      exitCode,
      ms,
      timedOut,
    });
  });
});

/* Production: serve SPA */
if (PROD && fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.error(
    `[miranda-studio] ${PROD ? 'production' : 'dev'} listening on http://127.0.0.1:${PORT} repo=${REPO_ROOT}`,
  );
});
