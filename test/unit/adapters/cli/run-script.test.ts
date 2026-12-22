import { afterAll, describe, expect, test } from 'bun:test';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { interpreterFor, listScripts, runScript } from '@adapters/cli/run-script';

const SKILLS = resolve(import.meta.dir, '../../../../skills');
const only = (...found: string[]) => (bin: string): string | null => (found.includes(bin) ? `/usr/bin/${bin}` : null);

describe('interpreterFor', () => {
  test('python3 before python off Windows, the reverse on it', () => {
    expect(interpreterFor('a.py', 'linux', only('python3', 'python'))).toBe('/usr/bin/python3');
    expect(interpreterFor('a.py', 'darwin', only('python'))).toBe('/usr/bin/python');
    expect(interpreterFor('a.py', 'win32', only('python3', 'python'))).toBe('/usr/bin/python');
    expect(interpreterFor('a.py', 'linux', only())).toBeNull();
  });

  test("WSL's bash is skipped on Windows in favour of Git for Windows'", () => {
    const wsl = (): string => 'C:\\Windows\\System32\\bash.exe';
    expect(interpreterFor('a.sh', 'win32', wsl, () => false)).toBeNull();
    expect(interpreterFor('a.sh', 'win32', wsl, () => true)).toBe('C:\\Program Files\\Git\\bin\\bash.exe');
    expect(interpreterFor('a.sh', 'win32', () => 'C:\\Git\\bin\\bash.exe')).toBe('C:\\Git\\bin\\bash.exe');
    expect(interpreterFor('a.sh', 'linux', only('bash'))).toBe('/usr/bin/bash');
  });

  test('an extension nothing runs has no interpreter', () => {
    expect(interpreterFor('a.exe', 'linux', only('bash', 'python3'))).toBeNull();
  });
});

describe('listScripts', () => {
  test('lists .py and .sh under scripts/, without the scripts own tests', () => {
    const list = listScripts(SKILLS);
    expect(list).toContain('managing-version version.sh');
    expect(list).toContain('researching-facts brave_search.py');
    expect(list.filter((line) => /test_|requirements/.test(line))).toEqual([]);
  });
});

describe('runScript', () => {
  const root = mkdtempSync(join(tmpdir(), 'dstack-run-'));
  afterAll(() => rmSync(root, { recursive: true, force: true }));
  const skills = join(root, 'skills');
  mkdirSync(join(skills, 'a', 'scripts'), { recursive: true });
  // Real files at each escaped location: without the name check they would run.
  const marker = join(root, 'ran');
  const evil = `echo ran > "${marker.replace(/\\/g, '/')}"\n`;
  writeFileSync(join(skills, 'evil.sh'), evil);
  writeFileSync(join(skills, 'a', 'evil.sh'), evil);
  for (const dir of [join(skills, 'scripts'), join(root, 'scripts')]) {
    mkdirSync(dir);
    writeFileSync(join(dir, 'evil.sh'), evil);
  }
  writeFileSync(join(skills, 'a', 'scripts', 'ok.sh'), 'exit 7\n');
  writeFileSync(join(skills, 'a', 'scripts', 'notes.txt'), 'x\n');

  test('a name that leaves the scripts folder is refused, and nothing runs', () => {
    for (const bad of [['a', '../../evil.sh'], ['a', '../evil.sh'], ['a/..', 'evil.sh'], ['..', 'evil.sh'], ['a', '..\\evil.sh'], ['a']]) {
      expect(runScript(skills, bad)).toBe(126);
    }
    expect(existsSync(marker)).toBe(false);
  });

  test('a file that is not a script is refused', () => {
    expect(runScript(skills, ['a', 'notes.txt'])).toBe(126);
  });

  test('no interpreter on PATH is 127, not a script exit code', () => {
    writeFileSync(join(skills, 'a', 'scripts', 'ok.py'), 'raise SystemExit(7)\n');
    expect(runScript(skills, ['a', 'ok.py'], () => null)).toBe(127);
  });

  test('the exit code of the script comes back', () => {
    expect(runScript(skills, ['a', 'ok.sh'])).toBe(7);
  });
});
