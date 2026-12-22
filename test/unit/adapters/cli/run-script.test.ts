import { describe, expect, test } from 'bun:test';
import { resolve } from 'node:path';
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
  test('a name that leaves the scripts folder is refused before any file is touched', () => {
    for (const bad of [['..', 'x.py'], ['a', '../x.py'], ['a/b', 'x.py'], ['a', '.x.py'], ['a', 'b\\x.py'], ['a']]) {
      expect(runScript(SKILLS, bad)).toBe(2);
    }
  });
});
