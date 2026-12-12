import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { test } from 'node:test'
import { installedSkills, listFiles, sh, templateDir } from './support.mjs'

// The skill sends the agent to references that ship inside packages (Slidev's
// own skill, the addon's skill) instead of copying them. Each such path must
// exist in the package as published, at the version the template asks for.
test('every path the skill names inside an installed package exists in that package', async () => {
  const { project, report } = await installedSkills()
  const installed = report.find((skill) => skill.name === 'slidev-deck').path
  const { dependencies, devDependencies } = JSON.parse(await readFile(join(templateDir, 'package.json'), 'utf8'))
  const ranges = { ...dependencies, ...devDependencies }
  const pages = (await listFiles(installed)).filter((path) => path.endsWith('.md') && !path.startsWith('template/'))

  const named = new Map()
  for (const page of pages) {
    const text = await readFile(join(installed, page), 'utf8')
    for (const [, pkg, path] of text.matchAll(/node_modules\/((?:@[\w.-]+\/)?[\w.-]+)\/([^\s`)]*)/g)) {
      named.set(`${pkg}/${path}`, { pkg, path, page })
    }
  }
  assert.ok([...named.values()].some(({ pkg }) => pkg === '@slidev/cli'), 'the skill points to Slidev\'s bundled reference')

  const published = new Map()
  for (const { pkg, path, page } of named.values()) {
    if (!published.has(pkg)) {
      const spec = `${pkg}@${ranges[pkg] ?? 'latest'}`
      const { stdout } = await sh('npm', ['pack', spec, '--dry-run', '--json'], project)
      const packed = JSON.parse(stdout) // an array before npm 12, an object keyed by name since
      published.set(pkg, Object.values(packed).at(-1).files.map((file) => file.path))
    }
    const files = published.get(pkg)
    assert.ok(files.some((file) => file === path || file.startsWith(path.endsWith('/') ? path : `${path}/`)),
      `${page} names node_modules/${pkg}/${path}, which ${pkg} does not ship`)
  }
})
