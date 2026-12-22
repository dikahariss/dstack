/**
 * Unit tests for `dstack measure`. The transcript lines are synthetic: no
 * real session text belongs in this repository.
 */
import { afterAll, describe, expect, test } from 'bun:test';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { classify, countLines, emptyCounts, isSubagentFile, report, scriptTable } from '@adapters/cli/measure';

const MAIN = resolve(import.meta.dir, '../../../../src/adapters/cli/main.ts');
const made: string[] = [];
afterAll(() => made.forEach((d) => rmSync(d, { recursive: true, force: true })));

const request = (msgId: string, content: unknown[], usage: Record<string, number> = { input_tokens: 1 }) =>
  JSON.stringify({ type: 'assistant', timestamp: '2026-12-01T10:00:00Z', message: { id: msgId, model: 'm', usage, content } });
const use = (id: string, name: string, input: Record<string, unknown>, msgId = `msg-${id}`) =>
  request(msgId, [{ type: 'tool_use', id, name, input }]);
const bash = (id: string, command: string) => use(id, 'Bash', { command });
const result = (id: string, content: string, is_error = false) =>
  JSON.stringify({ type: 'user', message: { content: [{ type: 'tool_result', tool_use_id: id, content, is_error }] } });
const prompt = (text: string) => JSON.stringify({ type: 'user', message: { content: text } });
const count = (...lines: string[]) => countLines(lines) ?? emptyCounts();

function store(files: Record<string, string[]>): string {
  const dir = mkdtempSync(join(tmpdir(), 'dstack-measure-'));
  made.push(dir);
  for (const [rel, lines] of Object.entries(files)) {
    const path = join(dir, 'projects', rel);
    mkdirSync(resolve(path, '..'), { recursive: true });
    writeFileSync(path, lines.join('\n') + '\n');
  }
  return dir;
}
function dstack(...args: string[]) {
  const p = Bun.spawnSync(['bun', MAIN, 'measure', ...args]);
  return { code: p.exitCode, out: p.stdout.toString(), err: p.stderr.toString() };
}

describe('countLines', () => {
  test('a tool call replayed on a second line counts once', () => {
    const line = bash('t1', 'ls');
    expect(count(line, line, result('t1', 'a')).calls['Bash']).toBe(1);
  });

  test('a transcript without a tool call is skipped', () => {
    expect(countLines([prompt('hello'), request('m1', [{ type: 'text', text: 'hi' }])])).toBeNull();
  });

  test('an empty line and a line that is not JSON are ignored', () => {
    expect(countLines(['', '{"message": broken', 'null'])).toBeNull();
  });

  test('an output moved to a file and named by a later call counts as opened again', () => {
    const c = count(
      bash('t1', 'cat big.log'),
      result('t1', '<persisted-output>\nOutput too large. Full output saved to: /a/b/out-1.txt\npreview'),
      use('t2', 'Read', { file_path: '/a/b/out-1.txt' }),
      use('t3', 'Read', { file_path: '/a/b/out-1.txt' }),
    );
    expect([c.moved, c.reopened]).toEqual([1, 1]);
  });

  test('a zsh glob failure is counted even when the call was not flagged', () => {
    const c = count(
      bash('t1', 'ls *.ts'), result('t1', '(eval):1: no matches found: *.ts'),
      bash('t2', 'ls *.md'), result('t2', 'zsh: no matches found: *.md', true),
      bash('t3', 'cat notes'), result('t3', 'the phrase no matches found in prose'),
    );
    expect([c.nomatch, c.nomatchFlagged]).toEqual([2, 1]);
  });

  test('a sleep before another command is polling', () => {
    expect(count(bash('t1', 'sleep 30; tail log'), bash('t2', 'tail log')).polling).toBe(1);
  });

  test('session start adds input, cache-read and cache-creation tokens of the first request', () => {
    const c = count(
      request('m1', [{ type: 'tool_use', id: 't1', name: 'Bash', input: { command: 'ls' } }],
        { input_tokens: 10, cache_read_input_tokens: 20, cache_creation_input_tokens: 30 }),
      request('m2', [], { input_tokens: 999 }),
    );
    expect(c.startTokens).toBe(60);
    expect(c.requests).toBe(2);
  });

  test('an item weighs its size times the requests after it, up to the next compaction', () => {
    const c = count(
      bash('t1', 'cat a'), result('t1', 'x'.repeat(100)),
      request('m2', []), request('m3', []),
      JSON.stringify({ type: 'system', subtype: 'compact_boundary' }),
      request('m4', []),
    );
    expect(c.weight['out:Bash read']).toBe(200);
  });

  test('a skill script counts under both call forms, and only for a known skill', () => {
    const lines = [
      bash('t1', 'python3 "/x/skills/a-skill/scripts/s.py" q'), result('t1', 'abcd'),
      bash('t2', 'dstack run a-skill s.py q'), result('t2', 'ab'),
      bash('t3', 'bash other/scripts/deploy.sh'), result('t3', 'zzz'),
    ];
    lines.push(bash('t4', 'python3 a-skill/scripts/typed-name.py'), result('t4', 'zz'));
    expect(countLines(lines, { scripts: new Set(['a-skill s.py']) })?.scripts).toEqual({ 'a-skill s.py': [4, 2] });
  });

  test('--match reports the output sizes and how many calls asked for help', () => {
    const lines = [
      bash('t1', 'python3 brave_search.py q'), result('t1', 'x'.repeat(10)),
      bash('t2', 'python3 brave_search.py --help'), result('t2', 'x'.repeat(30)),
      bash('t3', 'ls'), result('t3', 'x'.repeat(500)),
    ];
    const c = countLines(lines, { match: 'brave_search' });
    expect(c?.matched).toEqual([10, 30]);
    expect(c?.matchedHelp).toBe(1);
  });
});

describe('classify', () => {
  test.each([
    ['cd x && sed -n 1,5p f | head', 'read', 3],
    ['grep -rn foo src | head -5', 'search', 2],
    ['sed -i s/a/b/ f', 'mutate', 1],
    ['cat a > b', 'mutate', 1],
    ['cat a 2>/dev/null', 'read', 1],
    ['cat a 2>&1 | head', 'read', 2],
    ['FOO=1 timeout 30 bun test', 'run', 1],
    ["python3 -c 'print(1)'", 'inline', 1],
    ['git status; git diff', 'git', 2],
    ['frobnicate --now', 'other', 1],
  ])('%s is %s', (command, cls, segments) => {
    expect(classify(command)).toEqual({ cls, segments });
  });
});

describe('report', () => {
  test('stays within 30 lines and carries no prompt text', () => {
    const lines: string[] = [prompt('PROMPT-MARKER please')];
    for (let i = 0; i < 40; i++) lines.push(use(`t${i}`, `Tool${i}`, { q: 'PROMPT-MARKER' }), result(`t${i}`, 'PROMPT-MARKER'));
    const out = report(count(...lines), { main: 1, subagent: 0, starts: [5], from: 'a', to: 'b', match: 'x' });
    expect(out.length).toBeLessThanOrEqual(30);
    expect(out.join('\n')).not.toContain('PROMPT-MARKER');
  });

  test('the script table lists the largest total first, at most 15 lines after the header', () => {
    const c = emptyCounts();
    for (let i = 0; i < 20; i++) c.scripts[`s ${i}.py`] = [i + 1];
    const out = scriptTable(c);
    expect(out).toHaveLength(16);
    expect(out[1]).toBe('1\t20\t20\ts 19.py');
  });
});

describe('isSubagentFile', () => {
  test('recognises both path separators and the agent- prefix', () => {
    expect(isSubagentFile('p/subagents/a.jsonl')).toBe(true);
    expect(isSubagentFile('p\\subagents\\a.jsonl')).toBe(true);
    expect(isSubagentFile('p/agent-1.jsonl')).toBe(true);
    expect(isSubagentFile('p/session.jsonl')).toBe(false);
  });
});

describe('dstack measure', () => {
  const session = [bash('t1', 'ls'), result('t1', 'a')];

  test('counts main and subagent transcripts under projects/', () => {
    const dir = store({ 'p/s.jsonl': session, 'p/s/subagents/agent-1.jsonl': session });
    const r = dstack(dir);
    expect(r.code).toBe(0);
    expect(r.out).toContain('sessions: 1 main, 1 subagent');
  });

  test('--since later than the first timestamp excludes the transcript', () => {
    const dir = store({ 'p/s.jsonl': session });
    expect(dstack(dir, '--since=2026-12-02').out).toContain('sessions: 0 main, 0 subagent');
    expect(dstack(dir, '--since=2026-12-01').out).toContain('sessions: 1 main');
  });

  test('--rows writes one row per session and no prompt text', async () => {
    const dir = store({ 'p/s.jsonl': [prompt('PROMPT-MARKER'), ...session] });
    const rows = join(dir, 'rows.jsonl');
    const r = dstack(dir, `--rows=${rows}`);
    const text = await Bun.file(rows).text();
    expect(JSON.parse(text.trim()).tool_calls).toBe(1);
    expect(text + r.out).not.toContain('PROMPT-MARKER');
  });

  test('no config directory with a projects/ folder is a usage error', () => {
    const dir = mkdtempSync(join(tmpdir(), 'dstack-measure-'));
    made.push(dir);
    expect(dstack(dir).code).toBe(2);
    expect(dstack(dir, '--nope').code).toBe(2);
    expect(dstack(dir, '--since=2026-13-99').code).toBe(2);
    expect(dstack(dir, `--rows=${join(dir, 'missing', 'rows.jsonl')}`).code).toBe(2);
  });
});
