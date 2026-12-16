import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseDocument } from 'yaml';

/** Version of an installed skill that dstack rendered; undefined for anything else. */
export function installedDstackVersion(skillDir: string): string | undefined {
  const file = join(skillDir, 'SKILL.md');
  if (!existsSync(file)) return undefined;
  const frontmatter = /^---\r?\n([\s\S]*?)\r?\n---/.exec(readFileSync(file, 'utf-8'))?.[1];
  if (frontmatter === undefined) return undefined;
  const doc = parseDocument(frontmatter);
  if (doc.errors.length > 0) return undefined;
  const version = doc.getIn(['metadata', 'dstack', 'version']);
  return version === undefined || version === null ? undefined : String(version);
}
