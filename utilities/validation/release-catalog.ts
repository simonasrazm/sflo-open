import { readFile, stat } from 'node:fs/promises';
import { basename, dirname, isAbsolute, relative, resolve, sep, win32 } from 'node:path';

const semver = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/;
const validName = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export async function validateRelease(root: string) {
  const catalog = await Bun.file(resolve(root, 'skills.catalog.json')).json();
  const marketplace = await Bun.file(resolve(root, '.claude-plugin/marketplace.json')).json();
  const plugin = marketplace.plugins?.[0];
  if (marketplace.plugins?.length !== 1 || !plugin || !validName.test(plugin.name) ||
      plugin.source !== './' || plugin.strict !== false)
    throw Error('Invalid marketplace-owned plugin definition');
  if (await Bun.file(resolve(root, '.claude-plugin/plugin.json')).exists())
    throw Error('Standalone plugin manifest would namespace linked user skills');
  if (catalog.schemaVersion !== 2 || catalog.releaseUnit !== 'collection' ||
      !semver.test(catalog.version) || catalog.version !== plugin.version)
    throw Error('Invalid or mismatched collection version');
  if (!Array.isArray(catalog.skills) || !catalog.skills.length || !catalog.releaseUnits ||
      !Array.isArray(plugin.skills) || new Set(plugin.skills).size !== plugin.skills.length)
    throw Error('Invalid catalog or plugin selection');

  const membership = new Map<string, string>();
  for (const [name, unit] of Object.entries(catalog.releaseUnits) as [string, any][]) {
    if (!validName.test(name) || !semver.test(unit.version) || !Array.isArray(unit.members) || !unit.members.length)
      throw Error('Invalid release unit: ' + name);
    for (const member of unit.members) {
      if (membership.has(member)) throw Error('Duplicate release membership: ' + member);
      membership.set(member, name);
    }
  }
  const names = new Set<string>();
  let links = 0;
  for (const entry of catalog.skills) {
    if (!validName.test(entry.name) || names.has(entry.name) || entry.path !== `skills/${entry.name}` ||
        !['arena', 'stable', 'deprecated'].includes(entry.maturity)) throw Error('Invalid catalog entry');
    names.add(entry.name);
    const unit = catalog.releaseUnits[entry.releaseUnit];
    if (!unit || membership.get(entry.name) !== entry.releaseUnit || entry.version !== unit.version)
      throw Error('Release membership/version mismatch: ' + entry.name);
    const definition = await readFile(resolve(root, entry.path, 'SKILL.md'), 'utf8');
    if (!definition.match(/^---\n([\s\S]*?)\n---/)?.[1].split('\n').includes(`name: ${entry.name}`))
      throw Error('Catalog/name mismatch: ' + entry.name);
    if (plugin.skills.includes('./' + entry.path) !== (entry.maturity !== 'deprecated'))
      throw Error('Plugin selection mismatch: ' + entry.name);
    for (const file of new Bun.Glob('**/*.md').scanSync({ cwd: resolve(root, entry.path), absolute: true })) {
      const source = relative(root, file);
      const targets: string[] = [];
      Bun.markdown.render(await readFile(file, 'utf8'), {
        link: (_, { href }) => { targets.push(href); return ''; },
        image: (_, { src }) => { targets.push(src); return ''; },
      });
      for (const target of targets) {
        // A Windows drive prefix looks like a URL scheme, even on Linux.
        const scheme = target.match(/^([a-z][a-z0-9+.-]*):/i)?.[1].toLowerCase();
        if (target.startsWith('#') || (scheme && scheme !== 'file' && !win32.isAbsolute(target))) continue;
        const path = decodeURIComponent(target.split(/[?#]/)[0]);
        const destination = resolve(dirname(file), path);
        const withinRoot = relative(root, destination);
        if (win32.isAbsolute(path) || /^file:/i.test(path) || isAbsolute(withinRoot) ||
            withinRoot === '..' || withinRoot.startsWith('..' + sep))
          throw Error('Local link escapes repository in ' + source);
        try {
          await stat(destination);
        } catch (error) {
          throw Error(`Broken local link in ${source} (${(error as NodeJS.ErrnoException).code})`);
        }
        links++;
      }
    }
  }
  for (const member of membership.keys()) if (!names.has(member)) throw Error('Uncataloged release member: ' + member);
  for (const file of new Bun.Glob('skills/*/SKILL.md').scanSync({ cwd: root }))
    if (!names.has(basename(dirname(file)))) throw Error('Uncataloged skill: ' + file);
  if (plugin.skills.some((path: string) => !catalog.skills.some((entry: any) => './' + entry.path === path)))
    throw Error('Uncataloged plugin skill');
  return { version: catalog.version, skills: names.size, releaseUnits: Object.keys(catalog.releaseUnits).length, links };
}

if (import.meta.main) {
  try {
    console.log(await validateRelease(resolve(import.meta.dir, '../..')));
  } catch (error) {
    // An uncaught exception would print the checkout path in the stack trace.
    console.error(error instanceof Error && !('path' in error) ? error.message : 'Cannot read release files');
    process.exitCode = 1;
  }
}
