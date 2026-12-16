# Contributing

Setup is Bun 1.3 or newer and one `bun install`. Rules for code, commits and
tests are in [CLAUDE.md](CLAUDE.md).

## Adding a skill

1. `bun run new <skill-id>` writes `skills/<skill-id>/SKILL.md`.
2. Fill it in. `name`, `description` and `metadata.dstack.version` are required;
   [skill-spec](docs/specs/skill-spec.md) has every field. The description says
   when to use the skill, with the words a user would type. The body speaks to
   the model: the rule first, then the procedure, then templates. `/writing-skills`
   covers the method.
3. `bun run validate` prints one line per skill:

   ```
   brainstorm: OK (1327/2000 tokens)
   new-skill: ERR <message>
   ```

4. `bun run render <skill-id>` prints the result. Read it once.
5. Add a test when the skill bundles a script, or when it exposes a parser case no
   fixture covers.
6. Commit `skills/<skill-id>/`, its `CHANGELOG.md` included.

## Releasing a catalog version

The catalog version lives in `VERSION`, `package.json`, and a git tag `vX.Y.Z`.
While it is 0.x, a renamed or removed skill or a changed source format bumps the
minor; anything else bumps the patch.

1. Move the `[Unreleased]` entries in `CHANGELOG.md` under the new version and date.
2. Set the number in `VERSION` and `package.json`, then commit.
3. `git tag -a vX.Y.Z -m "Release vX.Y.Z"` and `git push origin main vX.Y.Z`.

Run `bun run build --strict` first: it fails on any warning.
