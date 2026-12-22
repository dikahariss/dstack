import { afterAll, beforeEach, describe, expect, test } from 'bun:test';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

/** Runs the real entry point as a user would: from another directory. */
const MAIN = resolve(import.meta.dir, '../../src/adapters/cli/main.ts');
const made: string[] = [];
let dir = '';

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'cli-run-'));
  made.push(dir);
});
afterAll(() => made.forEach((d) => rmSync(d, { recursive: true, force: true })));

function dstack(...args: string[]) {
  const p = Bun.spawnSync(['bun', MAIN, ...args], { cwd: dir });
  return { code: p.exitCode, out: p.stdout.toString(), err: p.stderr.toString() };
}

describe('dstack run', () => {
  test('with no argument lists the bundled scripts', () => {
    const r = dstack('run');
    expect(r.code).toBe(0);
    expect(r.out).toContain('managing-version version.sh');
    expect(r.out).not.toContain('test_');
  });

  test('runs a bash script in the caller directory', () => {
    writeFileSync(join(dir, 'VERSION'), '1.2.3\n');
    const r = dstack('run', 'managing-version', 'version.sh', 'show');
    expect(r.code).toBe(0);
    expect(r.out.trim()).toBe('1.2.3');
  });

  test('the script exit code passes through', () => {
    expect(dstack('run', 'managing-version', 'version.sh', 'show').code).toBe(2);
  });

  test('--help after the script name reaches the script', () => {
    const sh = dstack('run', 'managing-version', 'version.sh', '--help');
    expect(sh.code).toBe(0);
    expect(sh.out).toContain('bump (major | minor | patch)');
    const py = dstack('run', 'learning-from-sessions', 'mine_sessions.py', '--help');
    expect(py.code).toBe(0);
    expect(py.out).toContain('--since');
  });

  test('an unknown script is a usage error that names it', () => {
    const r = dstack('run', 'managing-version', 'nope.sh');
    expect(r.code).toBe(126);
    expect(r.err).toContain('nope.sh');
  });

  test('the top-level help names run and measure', () => {
    const r = dstack('--help');
    expect(r.out).toContain('dstack run');
    expect(r.out).toContain('dstack measure');
  });
});
