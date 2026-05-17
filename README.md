# Miranda

[Mira](README) is the **Miranda** lazy functional programming system (interpreter).

## Prerequisites

You need typical Unix build tools:

| Tool | Purpose |
|------|---------|
| **GCC or Clang** | C compiler (macOS Xcode Command Line Tools provide `gcc`/`clang`) |
| **GNU Make** | Build driver (`make`) |
| **strip** | Optional size reduction step (usual on Unix) |

Optional, only if you **regenerate** the parser from `rules.y`:

- **Berkeley Yacc (`byacc`)** — GNU Bison/`yacc` is not interoperable here. Install with Homebrew (`brew install byacc`), then align the Makefile’s `YACC` line with `byacc` if needed.

Fresh checkouts normally build using the bundled `y.tab.c` / `y.tab.h`, so **`byacc` is not required** until you edit `rules.y`.

## Installation (step by step)

### 1. Get the sources

Clone or unpack the archive, then enter the project directory:

```bash
cd /path/to/miranda
```

### 2. (Recommended) Refresh build state on this machine

This removes old objects, removes generated Miranda bytecode cached under `miralib/` and `miralib/ex/`, and refreshes `.host`:

```bash
make cleanup
```

### 3. Build

```bash
make
```

This produces:

- `mira` — the interpreter  
- `miralib/menudriver` — helper used by the standard library layout  
- Precompiled library pieces (e.g. `miralib/prelude`, `miralib/stdenv`) and examples under `miralib/ex/` via `./mira -make …`

Inspect the **top of the `Makefile`** if you must change compiler or flags (`CC`, `CFLAGS`).

### 4. Run

From the repository root:

```bash
./mira
```

That starts interactive Miranda (see the original [README](README) for `/e`, `/man`, etc.). Example scripts:

```bash
./mira miralib/ex/fib.m
```

Print version:

```bash
./mira -version
```

Run a one-shot script via stdin (`-exec`):

```bash
echo 'main = "hello"' | ./mira -exec /dev/stdin
```

By default `mira` looks for the library beside the current layout (`miralib` under this tree). Override with **`MIRALIB`** only if your layout differs:

```bash
MIRALIB=/path/to/miralib ./mira …
```

### 5. (Optional) System-wide install — root only

Adjust `BIN`, `LIB`, and `MAN` at the **top of the `Makefile`**, then as root:

```bash
sudo make install
```

This copies `mira`, `miralib`, and `mira.1` into `/usr/bin`, `/usr/lib`, and `/usr/share/man/man1` **or** the paths you configured.

### 6. (Optional) Release tarball — root only

```bash
sudo make release
```

Creates a `./usr/` tree under the repo and a `.tgz` suitable for unpacking at `/` on a machine of the same architecture (details in [README](README)).

## Troubleshooting

- **`make cleanup` chmod errors** — run from a writable clone; scripts call `chmod`/`unprotect` against `miralib/`.
- **Optimisation / GC instability** — the garbage collector can break under aggressive optimisation; edit `CFLAGS` (try no `-O` or a different compiler), as explained in [README](README).
- **`byacc`: command not found** — only affects rebuilding from `rules.y`; install Berkeley yacc or rely on shipped `y.tab.c`/`y.tab.h`.

For platform-specific tweaks and `#ifdef`-style patching, keep using the authoritative plain-text **[README](README)** (maintainer instructions).
