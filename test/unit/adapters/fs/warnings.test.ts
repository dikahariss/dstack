/**
 * Coverage for the warning kinds the parser, the cross-skill validator and
 * the renderer emit beyond the include/token cases covered elsewhere — see
 * WarningKind in src/domain/render/RenderResult.ts.
 *
 * Fixtures live under test/fixtures/skills/warnings-*.
 */
import { describe, test, expect } from 'bun:test';
import { resolve } from 'node:path';
import { Host } from '@domain/host/Host';
import { BuildCatalog } from '@app/BuildCatalog';
import { FileSkillRepository } from '@adapters/fs/FileSkillRepository';
import { ClaudeCodeRenderer } from '@adapters/claude-code/ClaudeCodeRenderer';
import { CLAUDE_CODE_TOOLS } from '@adapters/claude-code/tools';
import { NoopTelemetry } from '@obs/NoopTelemetry';
import { SkillId } from '@domain/skill/SkillId';

const ROOT = resolve(import.meta.dir, '../../../fixtures/skills');
const HOST = new Host('claude-code', '/tmp/dstack-warning-test', {
  knownTools: CLAUDE_CODE_TOOLS,
});

function bucket(name: string): FileSkillRepository {
  return new FileSkillRepository(resolve(ROOT, name));
}

describe('warning fixtures', () => {
  test('comprehensive-skill: emitted via renderer when >=4 module folders', async () => {
    const results = await new BuildCatalog(bucket('warnings-comprehensive'), new ClaudeCodeRenderer(), new NoopTelemetry())
      .execute({ host: HOST, now: new Date(0) });
    expect(results.length).toBe(1);
    const kinds = results[0]!.rendered.warnings.map((w) => w.kind);
    expect(kinds).toContain('comprehensive-skill');
  });

  test('type-structure-mismatch: declared type=semantic with scripts/ folder', async () => {
    const skill = await bucket('warnings-mismatch').loadById(SkillId.parse('type-mismatch'));
    const kinds = skill!.includeWarnings.map((w) => w.kind);
    expect(kinds).toContain('type-structure-mismatch');
  });

  test('long-description: emitted when description exceeds 120 words', async () => {
    const skill = await bucket('warnings-long-desc').loadById(SkillId.parse('long-desc'));
    const kinds = skill!.includeWarnings.map((w) => w.kind);
    expect(kinds).toContain('long-description');
  });

  test('long-description: emitted at 121 words, one past the ceiling', async () => {
    const skill = await bucket('warnings-long-desc').loadById(SkillId.parse('desc-over-ceiling'));
    const kinds = skill!.includeWarnings.map((w) => w.kind);
    expect(kinds).toContain('long-description');
  });

  test('long-description: quiet at exactly 120 words', async () => {
    const skill = await bucket('warnings-long-desc').loadById(SkillId.parse('desc-at-ceiling'));
    const kinds = skill!.includeWarnings.map((w) => w.kind);
    expect(kinds).not.toContain('long-description');
  });

  test('missing-spine: emitted when a workflow body has no list/table/checklist', async () => {
    const results = await new BuildCatalog(bucket('warnings-no-spine'), new ClaudeCodeRenderer(), new NoopTelemetry())
      .execute({ host: HOST, now: new Date(0) });
    expect(results.length).toBe(1);
    const kinds = results[0]!.rendered.warnings.map((w) => w.kind);
    expect(kinds).toContain('missing-spine');
  });

  test('overlapping-trigger: cross-skill detection in BuildCatalog', async () => {
    const results = await new BuildCatalog(bucket('warnings-overlap'), new ClaudeCodeRenderer(), new NoopTelemetry())
      .execute({ host: HOST, now: new Date(0) });
    const a = results.find((r) => r.rendered.path.startsWith('overlap-a/'));
    const b = results.find((r) => r.rendered.path.startsWith('overlap-b/'));
    expect(a).toBeDefined();
    expect(b).toBeDefined();
    const aOverlap = a!.rendered.warnings.filter((w) => w.kind === 'overlapping-trigger');
    const bOverlap = b!.rendered.warnings.filter((w) => w.kind === 'overlapping-trigger');
    expect(aOverlap.length).toBe(1);
    expect(bOverlap.length).toBe(1);
    expect(aOverlap[0]!.message).toContain('overlap-b');
    expect(bOverlap[0]!.message).toContain('overlap-a');
  });

  test('closed-enumeration: emitted when a body enumerates with no openness marker', async () => {
    const results = await new BuildCatalog(bucket('warnings-closed-enum'), new ClaudeCodeRenderer(), new NoopTelemetry())
      .execute({ host: HOST, now: new Date(0) });
    expect(results.length).toBe(1);
    const kinds = results[0]!.rendered.warnings.map((w) => w.kind);
    expect(kinds).toContain('closed-enumeration');
  });

  test('closed-enumeration: suppressed when the body declares the list open', async () => {
    const results = await new BuildCatalog(bucket('warnings-open-enum'), new ClaudeCodeRenderer(), new NoopTelemetry())
      .execute({ host: HOST, now: new Date(0) });
    expect(results.length).toBe(1);
    const kinds = results[0]!.rendered.warnings.map((w) => w.kind);
    expect(kinds).not.toContain('closed-enumeration');
  });

  // Regression: the marker regex first used a literal space, so a marker that
  // wrapped across a line break ("**not\nexhaustive**") re-flagged a skill that
  // had declared itself. Caught on multi-persona-review during the ADR-0030 sweep.
  test('closed-enumeration: suppressed when the openness marker wraps a line break', async () => {
    const results = await new BuildCatalog(bucket('warnings-wrapped-marker'), new ClaudeCodeRenderer(), new NoopTelemetry())
      .execute({ host: HOST, now: new Date(0) });
    expect(results.length).toBe(1);
    const kinds = results[0]!.rendered.warnings.map((w) => w.kind);
    expect(kinds).not.toContain('closed-enumeration');
  });

  test('history-in-body: emitted when the body carries a ## Changes heading outside a fence', async () => {
    const results = await new BuildCatalog(bucket('warnings-history-in-body'), new ClaudeCodeRenderer(), new NoopTelemetry())
      .execute({ host: HOST, now: new Date(0) });
    expect(results.length).toBe(1);
    expect(results[0]!.rendered.warnings.map((w) => w.kind)).toContain('history-in-body');
  });

  test('history-in-body: emitted for an h3 Changelog heading', async () => {
    const results = await new BuildCatalog(bucket('warnings-history-h3'), new ClaudeCodeRenderer(), new NoopTelemetry())
      .execute({ host: HOST, now: new Date(0) });
    expect(results.length).toBe(1);
    expect(results[0]!.rendered.warnings.map((w) => w.kind)).toContain('history-in-body');
  });

  test('history-in-body: suppressed when the heading sits inside a fenced block', async () => {
    const results = await new BuildCatalog(bucket('warnings-history-in-fence'), new ClaudeCodeRenderer(), new NoopTelemetry())
      .execute({ host: HOST, now: new Date(0) });
    expect(results.length).toBe(1);
    expect(results[0]!.rendered.warnings.map((w) => w.kind)).not.toContain('history-in-body');
  });
});
