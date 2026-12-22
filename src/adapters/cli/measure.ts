/**
 * `dstack measure`: counts from Claude Code transcript stores.
 * Emits no prompt or response text. The report holds counts and sizes; the
 * `--rows` file also names each session's project folder, branch and id.
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { listScripts } from './run-script';

type Row = Record<string, unknown>;

const USAGE =
  'usage: dstack measure [<config-dir>...] [--since=YYYY-MM-DD] [--until=YYYY-MM-DD] [--match=<text>] [--scripts] [--rows=<file>]';

const num = (v: unknown): number => Number(v) || 0;
const asRow = (v: unknown): Row | undefined => (v !== null && typeof v === 'object' ? (v as Row) : undefined);
const blocks = (v: unknown): Row[] => (Array.isArray(v) ? (v as Row[]) : []);

function textOf(content: unknown): string {
  if (typeof content === 'string') return content;
  return blocks(content).map((c) => (typeof c === 'string' ? c : String(asRow(c)?.['text'] ?? ''))).join('\n');
}

const median = (xs: readonly number[]): number => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)] ?? 0;
const p75 = (xs: readonly number[]): number => [...xs].sort((a, b) => a - b)[Math.floor(xs.length * 0.75)] ?? 0;
const sum = (xs: readonly number[]): number => xs.reduce((a, b) => a + b, 0);

// ---- Bash command classes ---------------------------------------------------

const WRAPPERS = new Set(['sudo', 'timeout', 'env', 'nohup', 'command', 'xargs', 'time']);
const BUILTINS = new Set(['cd', 'echo', 'export', 'sleep', 'true', 'false', 'set', 'source', 'printf', 'wait']);
const INTERPRETERS = new Set(['python', 'python3', 'node', 'bun', 'bash', 'sh', 'zsh', 'ruby', 'perl']);
const CLASSES: ReadonlyArray<readonly [string, ReadonlySet<string>]> = [
  ['mutate', new Set(['mv', 'cp', 'rm', 'mkdir', 'chmod', 'tee', 'touch', 'ln'])],
  ['read', new Set(['cat', 'sed', 'head', 'tail', 'awk', 'less', 'nl', 'cut', 'jq', 'wc', 'diff'])],
  ['search', new Set(['grep', 'rg', 'find', 'ls', 'tree', 'fd'])],
  ['git', new Set(['git', 'gh'])],
  ['remote', new Set(['ssh', 'scp', 'rsync', 'curl', 'wget', 'psql', 'mysql', 'docker', 'kubectl'])],
  ['run', new Set(['python', 'python3', 'node', 'npm', 'bun', 'pytest', 'cargo', 'go', 'make', 'dotnet', 'ffmpeg', 'pandoc', 'claude', 'codex', 'gemini', 'pdftotext', 'dstack'])],
];

/** The class most of a Bash command's segments fall in, and how many segments it chains. */
export function classify(command: string): { cls: string; segments: number } {
  const bare = command
    .replace(/<<-?\s*['"]?(\w+)['"]?[\s\S]*?\n\s*\1\b/g, ' HEREDOC ')
    .replace(/'[^']*'|"(?:[^"\\]|\\.)*"/g, 'Q');
  const segments = bare.split(/&&|\|\||[;\n|]/).map((s) => s.trim()).filter(Boolean);
  const votes = new Map<string, number>();
  for (const segment of segments) {
    const words = segment.split(/\s+/);
    while (words[0] !== undefined && (/^\w+=/.test(words[0]) || WRAPPERS.has(words[0]) || /^-|^\d/.test(words[0]))) words.shift();
    const word = (words[0] ?? '').split('/').pop() ?? '';
    if (!word || BUILTINS.has(word)) continue;
    let cls = CLASSES.find(([, set]) => set.has(word))?.[0] ?? 'other';
    if ((word === 'sed' && words.includes('-i')) || (word === 'cat' && /(^|[^0-9&])>/.test(segment))) cls = 'mutate';
    else if (INTERPRETERS.has(word) && (words.includes('-c') || words.includes('-e') || words[1] === '-' || segment.includes('HEREDOC'))) cls = 'inline';
    votes.set(cls, (votes.get(cls) ?? 0) + 1);
  }
  const top = [...votes.entries()].sort((a, b) => b[1] - a[1])[0];
  return { cls: top?.[0] ?? 'other', segments: segments.length };
}

// ---- Counts over one transcript --------------------------------------------

export interface Counts {
  requests: number;
  /** Input, cache-read and cache-creation tokens of the first request. */
  startTokens: number | null;
  firstDay: string;
  calls: Record<string, number>;
  errors: Record<string, number>;
  /** Size of each item times the requests that re-read it before the next compaction. */
  weight: Record<string, number>;
  moved: number;
  reopened: number;
  nomatch: number;
  nomatchFlagged: number;
  polling: number;
  scripts: Record<string, number[]>;
  matched: number[];
  matchedHelp: number;
}

export interface CountOptions {
  readonly match?: string | undefined;
  /** The `<skill> <file>` pairs that count; unset counts any `<x>/scripts/<file>`. */
  readonly scripts?: ReadonlySet<string> | undefined;
}

export function emptyCounts(): Counts {
  return {
    requests: 0, startTokens: null, firstDay: '', calls: {}, errors: {}, weight: {},
    moved: 0, reopened: 0, nomatch: 0, nomatchFlagged: 0, polling: 0, scripts: {}, matched: [], matchedHelp: 0,
  };
}

const SCRIPT = /([\w-]+)[\\/]scripts[\\/]([\w.-]+\.(?:py|sh))|\bdstack run ([\w-]+) ([\w.-]+\.(?:py|sh))/;
const toolName = (name: string): string => (name.startsWith('mcp__') ? `mcp:${name.split('__')[1] ?? ''}` : name);
const bump = (rec: Record<string, number>, key: string, by = 1): void => { rec[key] = (rec[key] ?? 0) + by; };

/** Null when the transcript used no tool. No IO. */
export function countLines(lines: readonly string[], opts: CountOptions = {}): Counts | null {
  const c = emptyCounts();
  const seenRequests = new Set<string>();
  const seenUses = new Set<string>();
  const open = new Map<string, { tool: string; command: string }>();
  const movedFiles = new Set<string>();
  let items: { key: string; size: number; at: number }[] = [];
  const flush = (): void => {
    for (const item of items) bump(c.weight, item.key, item.size * (c.requests - item.at));
    items = [];
  };

  for (const line of lines) {
    if (!line.includes('"message"') && !line.includes('compact_boundary')) continue;
    let d: Row;
    try { d = JSON.parse(line) as Row; } catch { continue; }
    if (d === null || typeof d !== 'object') continue;
    if (!c.firstDay && typeof d['timestamp'] === 'string') c.firstDay = d['timestamp'].slice(0, 10);
    if (d['type'] === 'system' && d['subtype'] === 'compact_boundary') { flush(); continue; }
    const msg = asRow(d['message']);
    if (!msg) continue;

    if (d['type'] === 'assistant') {
      const usage = asRow(msg['usage']);
      const id = msg['id'];
      if (usage && typeof id === 'string' && msg['model'] !== '<synthetic>' && !seenRequests.has(id)) {
        seenRequests.add(id);
        c.requests++;
        c.startTokens ??= num(usage['input_tokens']) + num(usage['cache_read_input_tokens']) + num(usage['cache_creation_input_tokens']);
      }
      for (const block of blocks(msg['content'])) {
        const useId = String(block?.['id']);
        if (block?.['type'] !== 'tool_use' || seenUses.has(useId)) continue;
        seenUses.add(useId);
        const tool = toolName(String(block['name']));
        const input = JSON.stringify(block['input'] ?? {});
        const command = tool === 'Bash' ? String(asRow(block['input'])?.['command'] ?? '') : '';
        bump(c.calls, tool);
        items.push({ key: `in:${tool}`, size: input.length, at: c.requests });
        for (const file of movedFiles) {
          if (input.includes(file)) { c.reopened++; movedFiles.delete(file); }
        }
        if (/\bsleep\s+\d/.test(command)) c.polling++;
        open.set(useId, { tool, command });
      }
    } else if (d['type'] === 'user') {
      for (const block of blocks(msg['content'])) {
        if (block?.['type'] !== 'tool_result') continue;
        const useId = String(block['tool_use_id']);
        const use = open.get(useId);
        if (!use) continue;
        open.delete(useId);
        const text = textOf(block['content']);
        const failed = Boolean(block['is_error']);
        if (failed) bump(c.errors, use.tool);
        let key = `out:${use.tool}`;
        if (use.tool === 'Bash') {
          key = `out:Bash ${classify(use.command).cls}`;
          if (text.includes('no matches found: ')) { c.nomatch++; if (failed) c.nomatchFlagged++; }
          const saved = text.slice(0, 200).includes('<persisted-output>') ? /saved to: (\S+)/.exec(text.slice(0, 600)) : null;
          if (saved?.[1]) { c.moved++; movedFiles.add(basename(saved[1].replace(/\\/g, '/'))); }
          const hit = SCRIPT.exec(use.command);
          const skill = hit?.[1] ?? hit?.[3];
          const file = hit?.[2] ?? hit?.[4];
          // Only names from the catalog are counted, so no name typed in a command reaches the report.
          if (skill && file && (!opts.scripts || opts.scripts.has(`${skill} ${file}`))) (c.scripts[`${skill} ${file}`] ??= []).push(text.length);
          if (opts.match && use.command.includes(opts.match)) {
            c.matched.push(text.length);
            if (/(^|\s)--help\b/.test(use.command)) c.matchedHelp++;
          }
        }
        items.push({ key, size: text.length, at: c.requests });
      }
    }
  }
  flush();
  return seenUses.size === 0 ? null : c;
}

function add(into: Counts, c: Counts): void {
  into.requests += c.requests;
  for (const field of ['calls', 'errors', 'weight'] as const) {
    for (const [k, v] of Object.entries(c[field])) bump(into[field], k, v);
  }
  for (const field of ['moved', 'reopened', 'nomatch', 'nomatchFlagged', 'polling', 'matchedHelp'] as const) into[field] += c[field];
  for (const [k, v] of Object.entries(c.scripts)) (into.scripts[k] ??= []).push(...v);
  into.matched.push(...c.matched);
}

export const isSubagentFile = (path: string): boolean =>
  path.replace(/\\/g, '/').includes('/subagents/') || basename(path.replace(/\\/g, '/')).startsWith('agent-');

// ---- Report ----------------------------------------------------------------

export interface ReportMeta {
  readonly main: number;
  readonly subagent: number;
  readonly starts: readonly number[];
  readonly from: string;
  readonly to: string;
  readonly match?: string | undefined;
}

const share = (part: number, whole: number): string => (whole ? `${((100 * part) / whole).toFixed(1)}%` : 'n/a');
const top = (rec: Record<string, number>, n: number): [string, number][] =>
  Object.entries(rec).sort((a, b) => b[1] - a[1]).slice(0, n);

export function report(t: Counts, meta: ReportMeta): string[] {
  const calls = sum(Object.values(t.calls));
  const weight = sum(Object.values(t.weight));
  const bash = t.calls['Bash'] ?? 0;
  const lines = [
    `sessions: ${meta.main} main, ${meta.subagent} subagent · ${t.requests} requests · ${meta.from} → ${meta.to}`,
    `session start, tokens (main sessions): median ${median(meta.starts)}  p75 ${p75(meta.starts)}`,
    `tool calls (${calls}): ${top(t.calls, 5).map(([k, v]) => `${k} ${share(v, calls)}`).join('  ')}`,
    're-read weight by source (size × later requests until compaction):',
    ...top(t.weight, 8).map(([k, v]) => `  ${share(v, weight).padStart(6)}  ${k}`),
    `Bash outputs moved to a file: ${t.moved}, opened again ${t.reopened} (${share(t.reopened, t.moved)})`,
    `zsh "no matches found": ${t.nomatch} (${share(t.nomatch, bash)} of Bash calls), ${t.nomatchFlagged} flagged as errors`,
    `polling (sleep in a Bash call): ${t.polling} (${share(t.polling, bash)} of Bash calls)`,
    `error rate: ${top(t.calls, 6).map(([k, v]) => `${k} ${share(t.errors[k] ?? 0, v)}`).join('  ')}`,
  ];
  if (meta.match !== undefined) {
    const m = t.matched;
    lines.push(
      `match "${meta.match}": ${m.length} calls  mean ${m.length ? Math.round(sum(m) / m.length) : 0}  median ${median(m)}  max ${Math.max(0, ...m)} chars  --help in ${t.matchedHelp}`,
    );
  }
  return lines;
}

export function scriptTable(t: Counts): string[] {
  const rows = Object.entries(t.scripts).sort((a, b) => sum(b[1]) - sum(a[1])).slice(0, 15);
  if (rows.length === 0) return ['no skill script was called'];
  return [
    'calls\tmean\tmax\tskill script (output characters per call)',
    ...rows.map(([k, v]) => `${v.length}\t${Math.round(sum(v) / v.length)}\t${Math.max(...v)}\t${k}`),
  ];
}

// ---- One row per session (--rows) ------------------------------------------

const IDLE_GAP_MS = 30 * 60 * 1000;
const TEST_CMD = /\b(bun test|npm (run )?test|pnpm test|yarn test|npx (jest|vitest)|jest|vitest|pytest|go test|cargo test|dotnet test|ng test|phpunit|mvn test|gradle test)\b/;
const VERIFY_CMD = new RegExp(TEST_CMD.source + '|\\b(tsc|typecheck|lint|build|dotnet build|cargo (build|check)|go (build|vet)|ng build|bun run validate)\\b');
const DONE_CLAIM = /\b(done|fixed|all (tests )?pass(ing)?|all green|works now|selesai|sudah (beres|jalan|fix)|berhasil)\b/i;
const INVENTED_REF: ReadonlyArray<readonly [string, RegExp]> = [
  ['missing-path', /does not exist|No such file or directory|ENOENT|File not found/i],
  ['edit-mismatch', /String to replace not found|old_string .*not (found|unique)/i],
  ['unknown-command', /command not found|Unknown (command|option)|unrecognized (option|arguments)/i],
  ['unknown-module', /Cannot find module|ModuleNotFoundError|could not be resolved|is not defined/i],
];
const DOC_PATH = /\/docs\/(plans|specs|discovery|priority|design|process|models|tests|reviews|uat|ablations)\/|(^|\/)([^/]*[-_.])?plans?([-_.][^/]*)?\.md$/i;

function isHumanPrompt(d: Row): boolean {
  if (d['type'] !== 'user' || d['isMeta']) return false;
  const content = asRow(d['message'])?.['content'];
  if (typeof content === 'string') return true;
  return Array.isArray(content) && !blocks(content).some((x) => x?.['type'] === 'tool_result');
}

function sessionRow(lines: readonly string[], file: string, configDir: string): Row | null {
  const models: Record<string, number> = {};
  const tools: Record<string, number> = {};
  const skills: string[] = [];
  const invented: Record<string, number> = {};
  const testIds = new Set<string>();
  const editTurns: Record<string, Set<number>> = {};
  const outByMsg: Record<string, number> = {};
  let first = Infinity, last = 0, agentMs = 0, userMs = 0, idleMs = 0;
  let prompts = 0, turns = 0, testRuns = 0, testFails = 0, toolErrors = 0;
  let doneClaims = 0, unverifiedDone = 0, turnEdited = false, verifiedAfterEdit = false, lastText = '';
  let lastTurnEnd = 0, cost: Row | null = null, cwd = '', branch = '';
  let docChars = 0, mdChars = 0, codeChars = 0;

  for (const line of lines) {
    if (!line) continue;
    let d: Row;
    try { d = JSON.parse(line) as Row; } catch { continue; }
    if (d === null || typeof d !== 'object') continue;
    const ts = typeof d['timestamp'] === 'string' ? Date.parse(d['timestamp']) : NaN;
    if (!Number.isNaN(ts)) { first = Math.min(first, ts); last = Math.max(last, ts); }
    if (typeof d['cwd'] === 'string' && !cwd) cwd = d['cwd'];
    if (typeof d['gitBranch'] === 'string' && d['gitBranch']) branch = d['gitBranch'];
    if (d['type'] === 'cost-state') cost = d;
    if (d['type'] === 'system' && d['subtype'] === 'turn_duration') {
      turns++; agentMs += num(d['durationMs']);
      if (DONE_CLAIM.test(lastText)) {
        doneClaims++;
        if (turnEdited && !verifiedAfterEdit) unverifiedDone++;
      }
      turnEdited = false; verifiedAfterEdit = false; lastText = '';
      if (!Number.isNaN(ts)) lastTurnEnd = ts;
    }
    if (isHumanPrompt(d)) {
      prompts++;
      if (lastTurnEnd && !Number.isNaN(ts) && ts > lastTurnEnd) {
        const gap = ts - lastTurnEnd;
        if (gap > IDLE_GAP_MS) idleMs += gap; else userMs += gap;
      }
    }
    const msg = asRow(d['message']);
    if (d['type'] === 'assistant' && msg) {
      const model = msg['model'];
      if (typeof model === 'string' && model !== '<synthetic>') bump(models, model);
      if (typeof msg['id'] === 'string') {
        outByMsg[msg['id']] = Math.max(outByMsg[msg['id']] ?? 0, num(asRow(msg['usage'])?.['output_tokens']));
      }
      for (const c of blocks(msg['content'])) {
        if (c?.['type'] === 'text' && typeof c['text'] === 'string' && !d['isSidechain']) lastText = c['text'];
        if (c?.['type'] !== 'tool_use') continue;
        const name = String(c['name']);
        const input = asRow(c['input']) ?? {};
        bump(tools, name);
        if (name === 'Skill' && typeof input['skill'] === 'string') skills.push(input['skill']);
        const cmd = name === 'Bash' ? String(input['command'] ?? '') : '';
        if (TEST_CMD.test(cmd)) { testRuns++; testIds.add(String(c['id'])); }
        if (VERIFY_CMD.test(cmd)) verifiedAfterEdit = true;
        const path = input['file_path'];
        if (['Edit', 'Write', 'MultiEdit', 'NotebookEdit'].includes(name) && typeof path === 'string') {
          (editTurns[path] ??= new Set()).add(turns);
          turnEdited = true; verifiedAfterEdit = false;
          const written = String((name === 'Write' ? input['content'] : input['new_string']) ?? '').length;
          if (!d['isSidechain']) {
            if (DOC_PATH.test(path)) docChars += written;
            else if (path.endsWith('.md')) mdChars += written;
            else codeChars += written;
          }
        }
      }
    }
    if (d['type'] === 'user' && msg) {
      for (const c of blocks(msg['content'])) {
        if (c?.['type'] !== 'tool_result' || !c['is_error']) continue;
        toolErrors++;
        if (testIds.has(String(c['tool_use_id']))) testFails++;
        const text = textOf(c['content']);
        const label = INVENTED_REF.find(([, re]) => re.test(text))?.[0];
        if (label) bump(invented, label);
      }
    }
  }
  if (prompts === 0 || first === Infinity) return null;
  const min = (ms: number): number => Math.round(ms / 600) / 100;
  const edits = Object.values(editTurns);
  return {
    config: basename(configDir),
    session: basename(file, '.jsonl'),
    project: basename(cwd),
    branch,
    start: new Date(first).toISOString(),
    wall_min: min(last - first),
    agent_min: min(agentMs),
    user_min: min(userMs),
    idle_min: min(idleMs),
    api_min: cost ? min(num(cost['totalAPIDuration'])) : null,
    tool_min: cost ? min(num(cost['totalToolDuration'])) : null,
    cost_usd: cost ? Math.round(num(cost['totalCostUSD']) * 100) / 100 : null,
    prompts,
    turns,
    models,
    tool_calls: sum(Object.values(tools)),
    output_tokens: sum(Object.values(outByMsg)),
    doc_chars: docChars,
    md_chars: mdChars,
    code_chars: codeChars,
    tools,
    skills,
    files_edited: edits.length,
    files_reworked: edits.filter((s) => s.size >= 3).length,
    test_runs: testRuns,
    test_fails: testFails,
    tool_errors: toolErrors,
    invented_ref: invented,
    done_claims: doneClaims,
    unverified_done: unverifiedDone,
    dev_session: edits.length > 0 && testRuns > 0 && turns > 0,
  };
}

function rowsSummary(rows: readonly Row[], catalog: ReadonlySet<string>): string[] {
  const col = (set: readonly Row[], k: string): number[] => set.map((r) => num(r[k]));
  const dstackSkills = (r: Row): number =>
    new Set((r['skills'] as string[]).map((s) => s.split(':').pop() ?? s).filter((s) => catalog.has(s))).size;
  const buckets: ReadonlyArray<readonly [string, (n: number) => boolean]> = [
    ['0-1', (n) => n <= 1], ['2', (n) => n === 2], ['3+', (n) => n >= 3],
  ];
  const starts = rows.map((r) => String(r['start']).slice(0, 10)).sort();
  const out: string[] = ['', `rows: ${rows.length} sessions (${starts[0] ?? 'n/a'} → ${starts[starts.length - 1] ?? 'n/a'})`];
  out.push('', '## Sessions per config and model (a session counts once per model it used)');
  const pairs: Record<string, number> = {};
  for (const r of rows) for (const m of Object.keys(r['models'] as Record<string, number>)) bump(pairs, `${String(r['config'])}\t${m}`);
  for (const [k, v] of top(pairs, Infinity)) out.push(`${v}\t${k}`);

  const dev = rows.filter((r) => r['dev_session']);
  out.push('', `## Dev sessions (edits + test runs + turn data): n=${dev.length}`);
  for (const k of ['wall_min', 'agent_min', 'user_min', 'idle_min', 'tool_calls', 'test_runs']) {
    out.push(`${k}\tmedian=${median(col(dev, k))}\tp75=${p75(col(dev, k))}`);
  }
  out.push('', '## Agent minutes by dstack skills invoked per dev session');
  for (const [label, test] of buckets) {
    const b = dev.filter((r) => test(dstackSkills(r)));
    out.push(`${label}\tn=${b.length}\tmedian agent_min=${median(col(b, 'agent_min'))}`);
  }
  const costed = dev.filter((r) => r['api_min'] !== null && num(r['api_min']) + num(r['tool_min']) > 0);
  out.push('', `## Tool share of API+tool time (dev sessions with cost-state): n=${costed.length}`);
  out.push(`median tool_share=${median(costed.map((r) => num(r['tool_min']) / (num(r['api_min']) + num(r['tool_min'])))).toFixed(2)}`);
  out.push('', '## Hallucination proxies (dev sessions)');
  const inv: Record<string, number> = {};
  for (const r of dev) for (const [k, v] of Object.entries(r['invented_ref'] as Record<string, number>)) bump(inv, k, v);
  out.push(`invented_ref per session\t${Object.entries(inv).map(([k, v]) => `${k}=${(v / Math.max(dev.length, 1)).toFixed(2)}`).join(' ')}`);
  out.push(`unverified_done\t${sum(col(dev, 'unverified_done'))}/${sum(col(dev, 'done_claims'))} done-claims`);
  out.push('', '## Output volume by dstack skills invoked per dev session');
  for (const [label, test] of buckets) {
    const b = dev.filter((r) => test(dstackSkills(r)));
    const doc = sum(col(b, 'doc_chars'));
    const all = doc + sum(col(b, 'md_chars')) + sum(col(b, 'code_chars'));
    out.push(`${label}\tn=${b.length}\tmedian output_tokens=${median(col(b, 'output_tokens'))}\tdoc_share=${all ? (doc / all).toFixed(2) : 'n/a'}`);
  }
  const planned = dev.filter((r) => (r['skills'] as string[]).some((s) => s.split(':').pop() === 'writing-plans'));
  out.push('', `## Dev sessions that invoked writing-plans: n=${planned.length}`);
  for (const k of ['agent_min', 'output_tokens', 'doc_chars']) {
    out.push(`${k}\tmedian=${median(col(planned, k))}\tp75=${p75(col(planned, k))}`);
  }
  return out;
}

// ---- Command ---------------------------------------------------------------

function defaultConfigDirs(): string[] {
  const home = homedir();
  return readdirSync(home)
    .filter((name) => name.startsWith('.claude') && existsSync(join(home, name, 'projects')))
    .map((name) => join(home, name));
}

export function measure(args: readonly string[], skillsRoot: string): number {
  if (args.includes('--help') || args.includes('-h')) {
    console.log(USAGE);
    console.log('  Reads <config-dir>/projects/**/*.jsonl; default: every ~/.claude* directory that has one.');
    console.log('  --match=<text>  output size of the Bash calls whose command contains the text');
    console.log('  --scripts       calls and output size per skill script, instead of the report');
    console.log('  --rows=<file>   also write one JSON row per session, and print its summary;');
    console.log('                  a row names the project folder, git branch and session id: keep the file private');
    return 0;
  }
  const flags = args.filter((a) => a.startsWith('--'));
  const unknown = flags.filter((a) => !/^--(since|until|match|rows)=./.test(a) && a !== '--scripts');
  const value = (name: string): string | undefined => flags.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
  const since = value('since');
  const until = value('until');
  const badDate = [since, until].find((v) => v !== undefined && (!/^\d{4}-\d{2}-\d{2}$/.test(v) || Number.isNaN(Date.parse(v))));
  if (unknown.length > 0 || badDate !== undefined) {
    console.error(unknown.length > 0 ? `unknown flag: ${unknown.join(' ')}` : `dates go as YYYY-MM-DD, got "${badDate}"`);
    console.error(USAGE);
    return 2;
  }
  const match = value('match');
  const rowsFile = value('rows');
  const positional = args.filter((a) => !a.startsWith('--'));
  const dirs = positional.length > 0 ? positional : defaultConfigDirs();
  const catalog = new Set(existsSync(skillsRoot) ? readdirSync(skillsRoot) : []);
  const scripts = new Set(existsSync(skillsRoot) ? listScripts(skillsRoot) : []);
  if (rowsFile !== undefined && !existsSync(dirname(rowsFile))) {
    console.error(`--rows: no directory ${dirname(rowsFile)}`);
    return 2;
  }
  const inRange = (day: string): boolean => (!since || day >= since) && (!until || day <= until);

  const total = emptyCounts();
  const starts: number[] = [];
  const days: string[] = [];
  const rows: Row[] = [];
  let main = 0, subagent = 0, readDirs = 0;
  for (const dir of dirs) {
    const projects = join(dir, 'projects');
    if (!existsSync(projects)) { console.error(`skip ${dir}: no projects/`); continue; }
    readDirs++;
    let files: string[];
    try { files = readdirSync(projects, { recursive: true, encoding: 'utf8' }); } catch (err) {
      console.error(`skip ${dir}: ${(err as Error).message}`);
      continue;
    }
    for (const rel of files) {
      if (!rel.endsWith('.jsonl')) continue;
      // shortcut: each transcript is read whole, in one process; use a line reader or workers if a run passes ten minutes.
      let lines: string[];
      try { lines = readFileSync(join(projects, rel), 'utf8').split('\n'); } catch { continue; }
      const c = countLines(lines, { match, scripts });
      if (c && inRange(c.firstDay)) {
        add(total, c);
        days.push(c.firstDay);
        if (isSubagentFile(rel)) subagent++;
        else { main++; if (c.startTokens !== null) starts.push(c.startTokens); }
      }
      if (rowsFile !== undefined && rel.split(/[\\/]/).length === 2) {
        const row = sessionRow(lines, rel, dir);
        if (row && inRange(String(row['start']).slice(0, 10))) rows.push(row);
      }
    }
  }
  if (readDirs === 0) {
    console.error('no config dir had a projects/ folder');
    console.error(USAGE);
    return 2;
  }
  days.sort();
  const lines = args.includes('--scripts')
    ? scriptTable(total)
    : report(total, { main, subagent, starts, from: days[0] ?? 'n/a', to: days[days.length - 1] ?? 'n/a', match });
  for (const line of lines) console.log(line);
  if (rowsFile !== undefined) {
    writeFileSync(rowsFile, rows.map((r) => JSON.stringify(r)).join('\n') + '\n');
    for (const line of rowsSummary(rows, catalog)) console.log(line);
  }
  return 0;
}
