/**
 * `dstack run`: runs a script a skill bundles, with the interpreter the
 * current system has for it. Adds no behaviour of its own (ADR-0034).
 */
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const NAME = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;
// shortcut: Git for Windows in its default folder only; read a setting if someone installs it elsewhere.
const GIT_BASH = 'C:\\Program Files\\Git\\bin\\bash.exe';

type Which = (bin: string) => string | null;

/** Null when the system has nothing that can run the script. */
export function interpreterFor(
  script: string,
  platform: string,
  which: Which,
  exists: (path: string) => boolean = existsSync,
): string | null {
  if (script.endsWith('.sh')) {
    const bash = which('bash');
    if (platform !== 'win32') return bash;
    // WSL's bash in System32 cannot open a Windows path; Git for Windows' can.
    if (bash && !/\\system32\\/i.test(bash)) return bash;
    return exists(GIT_BASH) ? GIT_BASH : null;
  }
  if (script.endsWith('.py')) {
    const names = platform === 'win32' ? ['python', 'python3'] : ['python3', 'python'];
    for (const name of names) {
      const hit = which(name);
      if (hit) return hit;
    }
  }
  return null;
}

/** Every `<skill> <script>` pair, without the scripts' own tests. */
export function listScripts(skillsRoot: string): string[] {
  const out: string[] = [];
  for (const skill of readdirSync(skillsRoot).sort()) {
    const dir = join(skillsRoot, skill, 'scripts');
    if (!existsSync(dir)) continue;
    for (const file of readdirSync(dir).sort()) {
      if (/\.(py|sh)$/.test(file) && !file.startsWith('test_')) out.push(`${skill} ${file}`);
    }
  }
  return out;
}

/**
 * Arguments, streams, working directory and exit code pass through unchanged.
 * Its own failures use 126 and 127, which no bundled script returns: a script's
 * exit 2 has a meaning the caller acts on.
 */
export function runScript(skillsRoot: string, args: readonly string[], which: Which = Bun.which): number {
  const [skill, script, ...rest] = args;
  if (!skill || skill === '--help' || skill === '-h') {
    console.log('usage: dstack run <skill> <script> [args...]');
    console.log('       dstack run <skill> <script> --help    the arguments of one script');
    for (const line of listScripts(skillsRoot)) console.log(`  ${line}`);
    return 0;
  }
  if (!script || !NAME.test(skill) || !NAME.test(script) || !/\.(py|sh)$/.test(script)) {
    console.error('usage: dstack run <skill> <script.py|script.sh> [args...]');
    return 126;
  }
  const path = join(skillsRoot, skill, 'scripts', script);
  if (!existsSync(path)) {
    console.error(`dstack run: no script ${skill}/scripts/${script} (dstack run lists them)`);
    return 126;
  }
  const interpreter = interpreterFor(script, process.platform, which);
  if (!interpreter) {
    console.error(`dstack run: nothing on PATH runs ${script}: install Python 3 for .py, Git for Windows for .sh`);
    return 127;
  }
  const child = Bun.spawnSync([interpreter, path, ...rest], {
    stdin: 'inherit',
    stdout: 'inherit',
    stderr: 'inherit',
  });
  return child.exitCode ?? 128; // killed by a signal
}
