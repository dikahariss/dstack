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
    const gh = put('bin/gh', '#!/usr/bin/env bash\necho "$*" >> "$GH_LOG"\n');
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
    expect(calls).toContain('{id,');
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
    put('fm.txt', '---\ntotal_pages: 3\n---');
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
    put('o.drawio', drawio(shape('A', '1', 0, 0, 200, 100) + shape('a1', 'A', 20, 30, 80, 40) + shape('a2', 'A', 60, 40, 80, 40)));
    expect(py(script, 'o.drawio').code).toBe(1);
  });
});

test('check_uml accepts `ref over`', () => {
  put('s.puml', '@startuml\nactor User\nparticipant App\nUser -> App : open\nref over User, App : log in\nApp --> User : home\n@enduml\n');
  const r = py('modelling-system-behaviour/scripts/check_uml.py', 's.puml');
  expect(r.out + r.err).not.toContain('unbalanced');
});

test('layout_bpmn puts an escalation after its host and routes skips around tasks', () => {
  put('m.bpmn', `<?xml version="1.0"?><definitions xmlns="http://www.omg.org/spec/BPMN/20100524/MODEL"><process id="p">
    <startEvent id="s"/><task id="a"/><exclusiveGateway id="g"/><task id="b"/><task id="c"/><endEvent id="e"/>
    <boundaryEvent id="t" attachedToRef="c"/><task id="x"/>
    ${[['s', 'a'], ['a', 'g'], ['g', 'b'], ['b', 'c'], ['c', 'e'], ['g', 'e'], ['t', 'x']].map(([from, to], i) => `<sequenceFlow id="f${i}" sourceRef="${from}" targetRef="${to}"/>`).join('')}
  </process></definitions>`);
  const r = py('modelling-business-processes/scripts/layout_bpmn.py', 'm.bpmn', 'o.bpmn');
  expect(r.err).toBe('');
  const xml = readFileSync(join(dir, 'o.bpmn'), 'utf8');
  const box = (id: string) => {
    const m = xml.match(new RegExp(`bpmnElement="${id}"[^>]*>\\s*<[^>]*Bounds x="(-?[\\d.]+)" y="(-?[\\d.]+)"`))!;
    return { x: Number(m[1]), y: Number(m[2]) };
  };
  expect(box('x').x).toBeGreaterThan(box('c').x);
  const skip = xml.match(/bpmnElement="f5"[^>]*>(.*?)<\/[^>]*BPMNEdge>/s)![1]!;
  const ys = [...skip.matchAll(/ y="(-?[\d.]+)"/g)].map((m) => Number(m[1]));
  expect(Math.min(...ys)).toBeLessThan(box('b').y);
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
