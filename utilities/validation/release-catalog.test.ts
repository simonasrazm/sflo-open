import { afterEach, expect, test } from 'bun:test';
import { copyFile, mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { validateRelease } from './release-catalog';
const roots: string[] = [];
afterEach(async () => { await Promise.all(roots.splice(0).map(root => rm(root, { recursive: true }))); });
async function fixture(change: (catalog: any, plugin: any) => void = () => {}) {
  const root = await mkdtemp(join(tmpdir(), 'release-catalog-')); roots.push(root);
  const catalog = { schemaVersion: 2, version: '1.2.0', releaseUnit: 'collection',
    skills: [{ name: 'example', path: 'skills/example', maturity: 'stable', releaseUnit: 'example', version: '1.0.0' }],
    releaseUnits: { example: { version: '1.0.0', members: ['example'] } } };
  const plugin = { name: 'example-bundle', source: './', strict: false, version: '1.2.0', skills: ['./skills/example'] }; change(catalog, plugin);
  await mkdir(join(root, '.claude-plugin'), { recursive: true });
  await writeFile(join(root, 'skills.catalog.json'), JSON.stringify(catalog));
  await writeFile(join(root, '.claude-plugin/marketplace.json'), JSON.stringify({ name: 'example-market', plugins: [plugin] }));
  for (const skill of catalog.skills) {
    await mkdir(join(root, skill.path), { recursive: true });
    await writeFile(join(root, skill.path, 'SKILL.md'), `---\nname: ${skill.name}\n---\n`);
  }
  return root;
}
test('accepts a release unrelated to any particular skill family', async () => {
  expect(await validateRelease(await fixture())).toMatchObject({ skills: 1, releaseUnits: 1 });
});
test('rejects component version drift', async () => {
  await expect(validateRelease(await fixture(c => c.skills[0].version = '2.0.0'))).rejects.toThrow('version mismatch');
});
test('rejects duplicate membership', async () => {
  await expect(validateRelease(await fixture(c => c.releaseUnits.other = { version: '1.0.0', members: ['example'] }))).rejects.toThrow('Duplicate');
});
test('rejects members missing from catalog', async () => {
  await expect(validateRelease(await fixture(c => c.releaseUnits.example.members.push('missing')))).rejects.toThrow('Uncataloged release member');
});
test('rejects collection/plugin version mismatch', async () => {
  await expect(validateRelease(await fixture((c, p) => p.version = '1.1.0'))).rejects.toThrow('collection version');
});
test('checks links for every skill and ignores fenced examples', async () => {
  const root = await fixture();
  const file = join(root, 'skills/example/guide.md');
  await writeFile(file, '```md\n[example](missing.md)\n```\n[skill](SKILL.md#section)');
  expect((await validateRelease(root)).links).toBe(1);
  await writeFile(file, '[broken](missing.md)');
  await expect(validateRelease(root)).rejects.toThrow(/^Broken local link in skills[\\/]example[\\/]guide\.md \(ENOENT\)$/);
});
test('distinguishes inline examples from real links and images on the same line', async () => {
  const root = await fixture();
  const file = join(root, 'skills/example/guide.md');
  const examples = '`[Delivery](delivery.md)` and ``[Ticket](issues/01.md)`` and `[Unit](delivery/01.md)`';
  await writeFile(file, examples + ' [`skill`](SKILL.md#section) ![image](SKILL.md)');
  expect((await validateRelease(root)).links).toBe(2);
  await writeFile(file, examples + ' [broken](missing.md)');
  await expect(validateRelease(root)).rejects.toThrow('ENOENT');
});
test('rejects paths outside the checkout without echoing their values', async () => {
  const root = await fixture();
  const file = join(root, 'skills/example/guide.md');
  const outside = '/example/file.md';
  for (const target of ['../../../outside.md', 'Z:' + outside, new URL('file:' + outside).href]) {
    await writeFile(file, '[invalid](' + target + ')');
    await expect(validateRelease(root)).rejects.toThrow(/^Local link escapes repository in skills[\\/]example[\\/]guide\.md$/);
  }
});
test('the CLI reports a broken link without printing the checkout or target', async () => {
  const root = await fixture();
  await mkdir(join(root, 'utilities/validation'), { recursive: true });
  const script = join(root, 'utilities/validation/release-catalog.ts');
  await copyFile(join(import.meta.dir, 'release-catalog.ts'), script);
  await writeFile(join(root, 'skills/example/guide.md'), '[broken](missing.md)');
  const result = Bun.spawnSync([process.execPath, script]);
  expect(result.exitCode).toBe(1);
  expect(result.stdout.toString()).toBe('');
  expect(result.stderr.toString().trim()).toMatch(/^Broken local link in skills[\\/]example[\\/]guide\.md \(ENOENT\)$/);
});
test('rejects a skill omitted from catalog', async () => {
  const root = await fixture(); await mkdir(join(root, 'skills/extra'));
  await writeFile(join(root, 'skills/extra/SKILL.md'), '---\nname: extra\n---\n');
  await expect(validateRelease(root)).rejects.toThrow('Uncataloged skill');
});
test('accepts arena skills in the collection plugin selection', async () => {
  expect(await validateRelease(await fixture(c => c.skills[0].maturity = 'arena'))).toMatchObject({ skills: 1 });
});
test('rejects a non-deprecated family member omitted from the collection plugin', async () => {
  const root = await fixture((catalog) => {
    catalog.skills.push({ name: 'companion', path: 'skills/companion', maturity: 'arena', releaseUnit: 'example', version: '1.0.0' });
    catalog.releaseUnits.example.members.push('companion');
  });
  await expect(validateRelease(root)).rejects.toThrow('Plugin selection mismatch: companion');
});
test('rejects deprecated skills included in the collection plugin', async () => {
  await expect(validateRelease(await fixture(c => c.skills[0].maturity = 'deprecated'))).rejects.toThrow('Plugin selection mismatch: example');
});

test('rejects a standalone manifest that namespaces linked skills', async () => {
  const root = await fixture();
  await writeFile(join(root, '.claude-plugin/plugin.json'), JSON.stringify({ name: 'example-bundle' }));
  await expect(validateRelease(root)).rejects.toThrow('namespace linked');
});
test('requires marketplace-owned definitions', async () => {
  await expect(validateRelease(await fixture((c, p) => p.strict = true))).rejects.toThrow('marketplace-owned');
});

test('rejects wrong schema with otherwise valid catalog', async () => {
  await expect(validateRelease(await fixture(c => c.schemaVersion = 3))).rejects.toThrow('collection version');
});
