import { afterAll, beforeEach, describe, expect, test } from 'bun:test';
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

/** Runs the scripts bundled with skills as a user would: from another directory. */
const SKILLS = process.env['SKILLS_ROOT'] ?? resolve(import.meta.dir, '../../skills');
const made: string[] = [];
let dir = '';

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'skill-scripts-'));
  made.push(dir);
});
afterAll(() => made.forEach((d) => rmSync(d, { recursive: true, force: true })));

function put(name: string, text: string): string {
  const path = join(dir, name);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text);
  return path;
}

function run(cmd: string[], env: Record<string, string> = {}) {
  const p = Bun.spawnSync(cmd, {
    cwd: dir,
    env: { ...process.env, PYTHONDONTWRITEBYTECODE: '1', ...env },
  });
  return { code: p.exitCode, out: p.stdout.toString(), err: p.stderr.toString() };
}
const py = (script: string, ...args: string[]) => run(['python3', join(SKILLS, script), ...args]);
const sh = (script: string) => run(['bash', '-euc', script]);

describe('responding-to-review', () => {
  test('get_diff shows the whole branch after it was pushed', () => {
    const r = sh(`
      export GIT_CONFIG_GLOBAL=/dev/null GIT_AUTHOR_NAME=t GIT_AUTHOR_EMAIL=t@t GIT_COMMITTER_NAME=t GIT_COMMITTER_EMAIL=t@t
      git init -q --bare -b main o.git; git clone -q o.git w 2>/dev/null; cd w; git checkout -q -B main
      echo base > a; git add a; git commit -qm base; git push -q origin main
      git checkout -qb feat; echo one > b; git add b; git commit -qm one; git push -q -u origin feat
      echo two > c; git add c; git commit -qm two
      bash ${join(SKILLS, 'responding-to-review/scripts/get_diff.sh')}`);
    expect(r.out).toContain('+one');
    expect(r.out).toContain('+two');
  });

  test('list_comments pages, and includes review bodies and ids', () => {
    const gh = put('bin/gh', `#!/usr/bin/env bash
echo "$*" >> "$GH_LOG"
echo '[{"id":5,"user":{"login":"r"},"path":"a.ts","line":null,"original_line":9,"body":"fix"},{"id":6,"user":{"login":"r"},"body":""}]' | jq -c "\${!#}"
`);
    chmodSync(gh, 0o755);
    const log = join(dir, 'log');
    const r = run(['bash', join(SKILLS, 'responding-to-review/scripts/list_comments.sh'), '7'], {
      PATH: `${join(dir, 'bin')}:${process.env['PATH']}`,
      GH_LOG: log,
    });
    expect(r.code).toBe(0);
    const calls = readFileSync(log, 'utf8');
    for (const path of ['pulls/7/comments', 'pulls/7/reviews', 'issues/7/comments']) {
      expect(calls).toMatch(new RegExp(`--paginate .*${path}`));
    }
    const inline = { id: 5, kind: 'inline', author: 'r', file: 'a.ts', line: 9, body: 'fix' };
    expect(r.out.trim().split('\n').map((l) => JSON.parse(l)).filter((c) => c.kind === 'inline')).toEqual([inline]);
  });
});

describe('pdf-to-rag', () => {
  test('the drift gate reports a dropped negation and a changed amount', () => {
    const body = 'Pemilik kapal tidak boleh berlayar tanpa sertifikat dan wajib membayar Rp10.000.000. '.repeat(3);
    put('w/in_001.md', body);
    put('w/out_001.md', body.replace('tidak boleh', 'boleh').replace('Rp10.0', 'Rp100.0'));
    const r = py('pdf-to-rag/scripts/anti_drift_gate.py', '--in-dir', 'w', '--out', 'f.md');
    expect(r.out.match(/REVIEW chunk 001/g)?.length).toBe(2);
    expect(r.out).toContain('tidak');
  });

  test('the drift gate stays quiet on re-wrapping', () => {
    put('w/in_001.md', 'Pasal 1\nkapal wajib\nlaik laut');
    put('w/out_001.md', '## Pasal 1\n\nkapal wajib laik laut');
    expect(py('pdf-to-rag/scripts/anti_drift_gate.py', '--in-dir', 'w', '--out', 'f.md').out).not.toContain('REVIEW');
  });

  test('assemble fails when a page is missing', () => {
    put('fm.txt', '---\ntotal_pages: "3"\n---');
    const pages = [1, 3].map((page) => ({ page, markdown: `p${page}` }));
    put('r.json', JSON.stringify(pages));
    const args = ['assemble', '--results', 'r.json', '--frontmatter', 'fm.txt', '--out', 'd.md'];
    const gap = py('pdf-to-rag/scripts/splice.py', ...args);
    expect(gap.code).toBe(1);
    expect(gap.err).toContain('[2]');
    put('r.json', JSON.stringify([...pages, { page: 2, markdown: 'p2' }]));
    expect(py('pdf-to-rag/scripts/splice.py', ...args).code).toBe(0);
  });
});

const ris = (...recs: string[][]) => recs.map((r) => ['TY  - JOUR', ...r, 'ER  - ', ''].join('\n')).join('\n');

describe('literature dedup', () => {
  const corpus = ris(
    ['TI  - Alpha', 'PY  - 2024', 'AB  - see 10.1000/xyz'],
    ['TI  - Beta', 'PY  - 2024', 'AB  - cites 10.1000/xyz'],
    ['TI  - 港口研究', 'PY  - 2024'],
    ['TI  - 海事安全', 'PY  - 2024'],
    ['T2  - Same Journal', 'PY  - 2024', 'AU  - A'],
    ['T2  - Same Journal', 'PY  - 2024', 'AU  - B'],
    ['TI  - Gamma', 'PY  - 2023', 'DO  - 10.1000/G'],
    ['TI  - Gamma reprint', 'PY  - 2024', 'DO  - https://doi.org/10.1000/g'],
  );

  test('a DOI in a second link or a note still merges', () => {
    put('a.ris', ris(
      ['TI  - Delta', 'PY  - 2024', 'DO  - 10.1000/d'],
      ['TI  - Delta (link)', 'PY  - 2024', 'UR  - https://example.org/d', 'UR  - https://doi.org/10.1000/D'],
      ['TI  - Delta (note)', 'PY  - 2024', 'N1  - doi: 10.1000/d'],
      ['TI  - Delta (later in a note)', 'PY  - 2024', 'N1  - Cited By :3; DOI: 10.1000/d'],
      ['TI  - Delta (type)', 'PY  - 2024', 'M3  - doi: 10.1000/d'],
      ['TI  - Epsilon', 'PY  - 2024', 'N1  - reply to 10.1000/d'],
    ));
    const search = py('literature-search/scripts/ris_merge_dedup.py', 'a.ris', '-o', 'm.ris');
    const trends = py('literature-trends/scripts/analyze_corpus.py', 'a.ris', '-o', 'o');
    expect(search.out + search.err).toContain('unique=2');
    expect(trends.out + trends.err).toContain('unique=2');
  });

  test('search keeps distinct records and merges a shared DOI', () => {
    put('a.ris', corpus);
    const r = py('literature-search/scripts/ris_merge_dedup.py', 'a.ris', '-o', 'm.ris');
    expect(r.out + r.err).toContain('gross=8  unique=7');
  });

  test('trends counts the same corpus the same way', () => {
    put('a.ris', corpus);
    const r = py('literature-trends/scripts/analyze_corpus.py', 'a.ris', '-o', 'o');
    expect(r.out + r.err).toContain('unique=7');
  });
});

const drawio = (cells: string) => `<mxfile><diagram><mxGraphModel><root><mxCell id="0"/><mxCell id="1" parent="0"/>${cells}</root></mxGraphModel></diagram></mxfile>`;
const shape = (id: string, parent: string, x: number, y: number, w: number, h: number) =>
  `<mxCell id="${id}" value="" vertex="1" parent="${parent}"><mxGeometry x="${x}" y="${y}" width="${w}" height="${h}" as="geometry"/></mxCell>`;

describe.each(['diagramming-architecture', 'wireframing-interfaces'])('%s geometry check', (skill) => {
  const script = `${skill}/scripts/check_geometry.py`;
  test('a file with no readable shape is not clean', () => {
    put('c.drawio', '<mxfile><diagram>7Vxbc5s4</diagram></mxfile>');
    expect(py(script, 'c.drawio').code).toBe(2);
  });
  test('child coordinates are relative to the container', () => {
    put('l.drawio', drawio(shape('A', '1', 0, 0, 200, 100) + shape('B', '1', 0, 200, 200, 100) + shape('a1', 'A', 20, 30, 80, 40) + shape('b1', 'B', 40, 40, 80, 40)));
    expect(py(script, 'l.drawio').code).toBe(0);
    const lane = (id: string, y: number) =>
      `<object id="${id}" label="&lt;b&gt;%c4Name%&lt;/b&gt;&lt;br&gt;&lt;font style=&quot;font-size: 11px&quot;&gt;${'x'.repeat(60)}&lt;/font&gt;"><mxCell vertex="1" parent="1"><mxGeometry x="0" y="${y}" width="200" height="100" as="geometry"/></mxCell></object>`;
    put('w.drawio', drawio(lane('A', 0) + lane('B', 200) + shape('a1', 'A', 20, 30, 80, 40) + shape('b1', 'B', 40, 40, 80, 40)));
    expect(py(script, 'w.drawio').code).toBe(0);
    put('o.drawio', drawio(shape('A', '1', 0, 0, 200, 100) + shape('a1', 'A', 20, 30, 80, 40) + shape('a2', 'A', 60, 40, 80, 40)));
    expect(py(script, 'o.drawio').code).toBe(1);
  });
});

test('check_uml accepts `ref over`', () => {
  put('s.puml', '@startuml\nactor User\nparticipant App\nUser -> App : open\nref over User, App : log in\nApp --> User : home\n@enduml\n');
  const r = py('modelling-system-behaviour/scripts/check_uml.py', 's.puml');
  expect(r.out + r.err).not.toContain('unbalanced');
});

describe('layout_bpmn', () => {
  /** Lays out a process; nodes are `tag:id`, a boundary event is `boundaryEvent:id@host`. */
  const layout = (nodes: string, flows: string) => {
    const els = nodes.split(' ').map((n) => {
      const [tag, rest] = n.split(':') as [string, string];
      const [id, host] = rest.split('@');
      return `<${tag} id="${id}"${host ? ` attachedToRef="${host}"` : ''}/>`;
    });
    const seq = flows.split(' ').map((f) => f.split('>')).map(([s, t]) => `<sequenceFlow id="${s}_${t}" sourceRef="${s}" targetRef="${t}"/>`);
    put('m.bpmn', `<?xml version="1.0"?><definitions xmlns="http://www.omg.org/spec/BPMN/20100524/MODEL"><process id="p">${els.join('')}${seq.join('')}</process></definitions>`);
    const r = py('modelling-business-processes/scripts/layout_bpmn.py', 'm.bpmn', 'o.bpmn');
    expect(r.err).toBe('');
    const xml = readFileSync(join(dir, 'o.bpmn'), 'utf8');
    const box = (id: string) => {
      const m = xml.match(new RegExp(`bpmnElement="${id}"[^>]*>\\s*<[^>]*Bounds x="(-?[\\d.]+)" y="(-?[\\d.]+)" width="([\\d.]+)" height="([\\d.]+)"`))!;
      const [x, y, w, h] = m.slice(1).map(Number) as [number, number, number, number];
      return { x, y, right: x + w, bottom: y + h };
    };
    const points = (id: string) =>
      [...xml.match(new RegExp(`bpmnElement="${id}"[^>]*>(.*?)</[^>]*BPMNEdge>`, 's'))![1]!.matchAll(/ x="(-?[\d.]+)" y="(-?[\d.]+)"/g)].map((m) => [Number(m[1]), Number(m[2])] as const);
    return { box, points };
  };

  test('puts an escalation after its host and routes skips around tasks', () => {
    const d = layout('startEvent:s task:a exclusiveGateway:g task:b task:c endEvent:e boundaryEvent:t@c task:x', 's>a a>g g>b b>c c>e g>e t>x');
    expect(d.box('x').x).toBeGreaterThan(d.box('c').x);
    expect(Math.min(...d.points('g_e').map(([, y]) => y))).toBeLessThan(d.box('b').y);
  });

  test.each(['b>a', 'b>f f>a', 'b>f f>h'])('a boundary rework loop (%s) keeps the columns', (loop) => {
    const d = layout(`startEvent:s task:a task:h task:c endEvent:e boundaryEvent:b@h${loop.includes('f') ? ' task:f' : ''}`, `s>a a>h h>c c>e ${loop}`);
    const xs = ['s', 'a', 'h', 'c', 'e'].map((id) => d.box(id).x);
    expect(xs).toEqual([...new Set(xs)].sort((p, q) => p - q));
  });

  test('a loop back to the host does not push the boundary path to the end', () => {
    const d = layout('startEvent:s task:h task:c task:d endEvent:e boundaryEvent:b@h task:x', 's>h h>c c>h c>d d>e b>x x>c');
    expect(d.box('x').x).toBeLessThan(d.box('c').x);
  });

  test('a boundary skip does not run up through its host', () => {
    const d = layout('startEvent:s task:h task:c task:d endEvent:e boundaryEvent:b@h', 's>h h>c c>d d>e b>e');
    const host = d.box('h');
    const pts = d.points('b_e');
    const through = pts.slice(1).some(([x, y], i) => {
      const [px, py] = pts[i]!;
      return x === px && x > host.x && x < host.right && Math.min(y, py) < host.y;
    });
    expect(through).toBe(false);
  });
});

test('mine_sessions counts people, not summaries or "salah satu"', () => {
  const user = (content: unknown, extra = {}) => JSON.stringify({ type: 'user', message: { role: 'user', content }, ...extra });
  put('root/proj/s.jsonl', [
    JSON.stringify({ type: 'assistant', message: { content: [{ type: 'text', text: 'done' }] } }),
    user('padahal ternyata salah', { isCompactSummary: true }),
    user('pilih salah satu opsi'),
    user([{ type: 'text', text: 'ini salah, yakin?' }, { type: 'image' }]),
  ].join('\n'));
  const r = py('learning-from-sessions/scripts/mine_sessions.py', '--root', 'root', '--out', 'd.json');
  expect(r.err).toBe('');
  const text = readFileSync(join(dir, 'd.json'), 'utf8');
  expect(text.match(/"correction":/g)?.length).toBe(1);
  expect(text).toContain('ini salah');
});

test('generate_image refuses to replace an existing file', () => {
  put('keep.png', 'original');
  chmodSync(put('bin/agy', '#!/usr/bin/env bash\nexit 1\n'), 0o755); // never reach a real engine
  const script = join(SKILLS, 'generating-images/scripts/generate_image.py');
  const r = run(['python3', script, '--prompt', 'x', '--out', 'keep.png'], {
    PATH: `${join(dir, 'bin')}:${process.env['PATH']}`,
  });
  expect(r.code).toBe(2);
  expect(r.err).toContain('exists');
});

describe('managing-version', () => {
  const script = join(SKILLS, 'managing-version/scripts/version.sh');
  test('bumps a zero-padded patch', () => {
    put('VERSION', '1.08.09\n');
    expect(run(['bash', script, 'bump', 'patch']).code).toBe(0);
    expect(readFileSync(join(dir, 'VERSION'), 'utf8').trim()).toBe('1.8.10');
  });
  test('set refuses to create a second VERSION', () => {
    expect(run(['bash', script, 'set', '2.0.0']).code).not.toBe(0);
  });
});

describe('automating-uat-runs', () => {
  const script = 'automating-uat-runs/scripts/run_record.py';
  const cases = '| ID | Case |\n|---|---|\n| AC-1 | a criterion row |\n| `TC-1` | a |\n| TC-2 | b |\n| TC-3 | old |\n\n| ID | Status |\n|---|---|\n| TC-1 | TODO |\n| TC-3 | WITHDRAWN |\n| G-1 | a gap row |\n';
  const sha = (text: string) => new Bun.CryptoHasher('sha256').update(text).digest('hex');
  const attempt = (n: number, over: Record<string, unknown> = {}) =>
    JSON.stringify({
      attempt: n, build: 'b1', script_sha256: 's1', cases_sha256: sha(cases), run_error: null,
      results: ['TC-1', 'TC-2'].map((id) => ({ id, verdict: 'PASS', control: 'PASS', evidence: [`evidence/${id}.txt`] })),
      ...over,
    });
  const setup = () => {
    put('run/test-cases.md', cases);
    put('run/evidence/TC-1.txt', 'x');
    put('run/evidence/TC-2.txt', 'x');
  };

  test('a clean attempt writes the log and the verdict and exits 0', () => {
    setup();
    put('run/observations/attempt-1.json', attempt(1));
    const r = py(script, join(dir, 'run'));
    expect(r.code).toBe(0);
    expect(JSON.parse(readFileSync(join(dir, 'run/verdict.json'), 'utf8'))).toMatchObject({ attempt: 1, verdict: 'PASS', pass: 2, problems: [], cases: { 'TC-1': 'PASS', 'TC-2': 'PASS' } });
    expect(readFileSync(join(dir, 'run/run-log.md'), 'utf8')).toContain('| 1 | b1 | TC-2 | PASS | PASS |');
  });

  test('a missing case, an unknown case and a missing file each fail the run', () => {
    setup();
    put('run/observations/attempt-1.json', attempt(1, {
      results: [
        { id: 'TC-1', verdict: 'PASS', control: 'PASS', evidence: ['evidence/none.txt'] },
        { id: 'TC-9', verdict: 'PASS', control: 'PASS', evidence: ['evidence/TC-1.txt'] },
      ],
    }));
    const r = py(script, join(dir, 'run'));
    expect(r.code).toBe(1);
    expect(r.err).toContain('TC-2: no result in attempt 1');
    expect(r.err).toContain('TC-9: not in the frozen set');
    expect(r.err).toContain('evidence/none.txt: missing');
    expect(JSON.parse(readFileSync(join(dir, 'run/verdict.json'), 'utf8')).cases).toEqual({ 'TC-1': 'PASS', 'TC-2': 'NOT RUN' });
  });

  test('a fail that turns into a pass needs a note or a defect', () => {
    setup();
    const failed = [{ id: 'TC-1', verdict: 'PASS', control: 'PASS', evidence: ['evidence/TC-1.txt'] },
                    { id: 'TC-2', verdict: 'FAIL', control: 'PASS', evidence: ['evidence/TC-2.txt'] }];
    put('run/observations/attempt-1.json', attempt(1, { results: failed }));
    put('run/observations/attempt-2.json', attempt(2, { script_sha256: 's2' }));
    const bad = py(script, join(dir, 'run'));
    expect(bad.code).toBe(1);
    expect(bad.err).toContain('script changed before attempt 2');
    expect(bad.err).toContain('TC-2: FAIL in attempt 1');
    put('run/changes.md', '- attempt 2: selector fixed. TC-21\n');
    expect(py(script, join(dir, 'run')).err).toContain('TC-2: FAIL in attempt 1');
    put('run/changes.md', '- attempt 2: selector for the save button was wrong; no assertion changed. TC-2\n');
    expect(py(script, join(dir, 'run')).code).toBe(0);
  });

  test('a judge verdict for another attempt, a changed case set and a control that failed all fail', () => {
    setup();
    put('run/observations/attempt-1.json', attempt(1, { cases_sha256: 'other' }));
    put('run/observations/attempt-2.json', attempt(2, {
      results: [{ id: 'TC-1', verdict: 'PASS', control: 'FAIL', evidence: ['evidence/TC-1.txt'] },
                { id: 'TC-2', verdict: 'PASS', control: 'PASS', evidence: [] }],
    }));
    put('run/judge.json', JSON.stringify({ attempt: 1, build: 'b1' }));
    const r = py(script, join(dir, 'run'));
    expect(r.code).toBe(1);
    expect(r.err).toContain('attempt 1: the case set is not the one it ran against');
    expect(r.err).toContain('judge read attempt 1');
    expect(r.err).toContain('TC-2: PASS with no evidence');
    expect(JSON.parse(readFileSync(join(dir, 'run/verdict.json'), 'utf8'))).toMatchObject({ verdict: 'FAIL', pass: 1, fail: 1 });
  });

  test('a blocked case leaves the run incomplete, not failed', () => {
    setup();
    put('run/observations/attempt-1.json', attempt(1, {
      results: [{ id: 'TC-1', verdict: 'PASS', control: 'PASS', evidence: ['evidence/TC-1.txt'] },
                { id: 'TC-2', verdict: 'BLOCKED', control: 'BLOCKED', evidence: [] }],
    }));
    const r = py(script, join(dir, 'run'));
    expect(r.code).toBe(1);
    expect(JSON.parse(readFileSync(join(dir, 'run/verdict.json'), 'utf8'))).toMatchObject({ verdict: 'INCOMPLETE', pass: 1, fail: 0, blocked: 1 });
  });

  test('a case reported twice, outside evidence, a scenario row and CRLF are handled', () => {
    const crlf = '| ID | x |\r\n|---|---|\r\n| S-1 | a scenario |\r\n| TC-1 | a |\r\n';
    put('run/test-cases.md', crlf);
    put('run/evidence/TC-1.txt', 'x');
    put('outside.txt', 'x');
    put('run/observations/attempt-1.json', attempt(1, {
      cases_sha256: sha(crlf),
      results: [{ id: 'TC-1', verdict: 'FAIL', control: 'PASS', evidence: ['evidence/TC-1.txt'] },
                { id: 'TC-1', verdict: 'PASS', control: 'PASS', evidence: ['../outside.txt'] }],
    }));
    const r = py(script, join(dir, 'run'));
    expect(r.code).toBe(1);
    expect(r.err.trim().split('\n').sort()).toEqual([
      '../outside.txt: outside the run folder (attempt 1, TC-1)',
      'TC-1: reported more than once in attempt 1',
    ]);
  });

  test('no observation file is an error, not an empty pass', () => {
    put('run/test-cases.md', cases);
    expect(py(script, join(dir, 'run')).code).toBe(2);
  });
});

describe('managing-version help', () => {
  const script = join(SKILLS, 'managing-version/scripts/version.sh');
  test('--help prints the forms and exit codes on stdout and exits 0', () => {
    const r = run(['bash', script, '--help']);
    expect(r.code).toBe(0);
    expect(r.out).toContain('bump (major | minor | patch)');
    expect(r.out).toContain('Exit codes');
  });
  test('an unknown subcommand is still an error on stderr', () => {
    const r = run(['bash', script, 'nonsense']);
    expect(r.code).toBe(1);
    expect(r.out).toBe('');
    expect(r.err).toContain('usage:');
  });
});

describe('researching-facts', () => {
  const script = 'researching-facts/scripts/brave_search.py';
  /** Calls the printing half of the script directly: it needs no network. */
  const emit = (setup = '') =>
    run(['python3', '-c', `
import sys, argparse
sys.path.insert(0, ${JSON.stringify(join(SKILLS, 'researching-facts/scripts'))})
import brave_search as b
rs = [{"title": f"t{i}", "url": f"https://e.example/{i}", "snippet": "s", "age": ""} for i in range(30)]
a = argparse.Namespace(raw=False, json=False, top=12, out="", news=False)
${setup}
b.emit(a, ["q"], [("q", rs)], [], "usage")
`]);

  test('--help names every flag, the exit codes and where the key goes', () => {
    const r = py(script, '--help');
    expect(r.code).toBe(0);
    for (const word of ['--top', '--out', '--freshness', '--site', '--news', '--json', '--raw', 'Exit codes', 'BRAVE_SEARCH_API_KEY']) {
      expect(r.out).toContain(word);
    }
  });
  test('no key exits 3 and prints nothing', () => {
    const r = run(['python3', join(SKILLS, script), 'q'], { HOME: dir, BRAVE_SEARCH_API_KEY: '' });
    expect(r.code).toBe(3);
    expect(r.out).toBe('');
  });
  test('prints the top 12 and says how many more', () => {
    const r = emit();
    expect(r.out).toContain('12. [t11]');
    expect(r.out).not.toContain('13. [');
    expect(r.out).toContain('30 after dedup');
    expect(r.out).toContain('18 more: pass --out FILE');
  });
  test('--out keeps every result and the footer names the file', () => {
    const r = emit('a.out = "all.json"');
    expect(JSON.parse(readFileSync(join(dir, 'all.json'), 'utf8')).results).toHaveLength(30);
    expect(r.out).toContain('18 more: in all.json');
  });
  test('a --top above the result count prints all and no footer about more', () => {
    const r = emit('a.top = 40');
    expect(r.out).toContain('30. [t29]');
    expect(r.out).not.toContain('more:');
  });
  test('--raw ignores --top', () => {
    const r = emit('a.raw = True');
    expect(r.out).toContain('[t29]');
    expect(r.out).not.toContain('more:');
  });
});

describe('researching-facts: results that were billed are not lost', () => {
  const emit = (setup: string) =>
    run(['python3', '-c', `
import sys, argparse
sys.path.insert(0, ${JSON.stringify(join(SKILLS, 'researching-facts/scripts'))})
import brave_search as b
rs = [{"title": f"t{i}", "url": f"https://e.example/{i}", "snippet": "s", "age": ""} for i in range(30)]
a = argparse.Namespace(raw=False, json=False, top=12, out="", news=False)
${setup}
b.emit(a, ["q"], [("q", rs)], [], "usage")
`]);

  test('an --out path that cannot be written still prints the results', () => {
    const r = emit('a.out = "no-such-dir/all.json"');
    expect(r.code).toBe(0);
    expect(r.out).toContain('12. [t11]');
    expect(r.out).toContain('18 more: pass --out FILE');
    expect(r.err).toContain('could not write no-such-dir/all.json');
  });
  test('--json prints every result, as before the limit existed', () => {
    const r = emit('a.json = True');
    expect(JSON.parse(r.out).results).toHaveLength(30);
  });
});
