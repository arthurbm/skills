// Seam 2: the skill as it reaches someone who installs it with the `skills` CLI.

import assert from 'node:assert/strict'
import { access, readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { after, before, test } from 'node:test'

import { assemble, install, installAllSkills, kitDir, listFiles, listKit, measure, presetsDir, removeDir, repoRoot, sampleDir, sh, tempDir, templateDir } from './support.mjs'

let project
let report
let presentation

before(async () => {
  project = await tempDir('install')
  report = await installAllSkills(project)
})

after(() => Promise.all([project, presentation].filter(Boolean).map(removeDir)))

test('installing from the local repository brings this repository\'s skills and no vendored ones', () => {
  const names = report.map((skill) => skill.name).sort()
  assert.deepEqual(names, ['slidev-deck', 'study-notebook'])
  for (const skill of report) assert.equal(skill.status, 'installed', `${skill.name}: ${skill.status}`)
})

test('the template arrives whole in the installed copy, dotfiles and nested folders included', async () => {
  const installed = report.find((skill) => skill.name === 'slidev-deck')
  const source = await listFiles(templateDir)
  assert.ok(source.some((path) => path.split('/').at(-1).startsWith('.')), 'the template has a dotfile to carry')
  assert.ok(source.some((path) => path.includes('/')), 'the template has a nested folder to carry')

  const copy = join(installed.path, 'template')
  assert.deepEqual(await listFiles(copy), source)
  for (const path of source) {
    const [original, received] = await Promise.all([readFile(join(templateDir, path)), readFile(join(copy, path))])
    assert.ok(original.equals(received), `${path} differs in the installed copy`)
  }
})

test('the Presets arrive whole in the installed copy', async () => {
  const installed = report.find((skill) => skill.name === 'slidev-deck')
  const source = await listFiles(presetsDir)
  assert.ok(source.length > 0, 'the skill has Presets to carry')
  const copy = join(installed.path, 'presets')
  assert.deepEqual(await listFiles(copy), source)
  for (const path of source) {
    const [original, received] = await Promise.all([readFile(join(presetsDir, path)), readFile(join(copy, path))])
    assert.ok(original.equals(received), `${path} differs in the installed copy`)
  }
})

test('the Kit arrives whole in the installed copy', async () => {
  const installed = report.find((skill) => skill.name === 'slidev-deck')
  const source = await listFiles(kitDir)
  assert.ok((await listKit()).length > 0, 'the skill has Kit pieces to carry')
  const copy = join(installed.path, 'kit')
  assert.deepEqual(await listFiles(copy), source)
  for (const path of source) {
    const [original, received] = await Promise.all([readFile(join(kitDir, path)), readFile(join(copy, path))])
    assert.ok(original.equals(received), `${path} differs in the installed copy`)
  }
})

// The sample, assembled from the installed copy's template with the pieces it
// uses copied from the installed copy's Kit, and installed by pnpm's strict
// layout: it builds (so every package a piece imports resolves) and measures
// clean.
test('a Presentation assembled from the installed copy, Kit pieces included, builds and measures clean', async () => {
  const installed = report.find((skill) => skill.name === 'slidev-deck')
  presentation = await assemble(join(installed.path, 'template'), sampleDir)
  const pieces = await listKit(join(installed.path, 'kit'))
  const files = await listFiles(presentation)
  assert.ok(pieces.length > 0 && pieces.every((piece) => files.includes(piece.path)), 'every Kit piece is copied in from the installed copy')
  await install(presentation)
  await sh('pnpm', ['run', 'build'], presentation)
  await access(join(presentation, 'dist/index.html'))
  const { code, report: measured } = await measure(presentation)
  assert.deepEqual(measured.findings, [])
  assert.equal(code, 0)
})

test('the repository\'s README has a row for every skill it offers', async () => {
  const readme = await readFile(join(repoRoot, 'README.md'), 'utf8')
  const rows = [...readme.matchAll(/^\| \[`([\w-]+)`\]\(skills\/\1\/SKILL\.md\) \| .+ \|$/gm)].map(([, name]) => name)
  assert.deepEqual(rows.toSorted(), report.map((skill) => skill.name).toSorted())
})

test('every link in the installed skill\'s Markdown leads somewhere', async () => {
  const installed = report.find((skill) => skill.name === 'slidev-deck').path
  const pages = (await listFiles(installed)).filter((path) => path.endsWith('.md') && !path.startsWith('template/'))
  for (const page of pages) {
    const text = await readFile(join(installed, page), 'utf8')
    for (const [, target] of text.matchAll(/\]\(([^)\s]+)\)/g)) {
      if (/^[a-z]+:/.test(target)) continue
      const [path, anchor] = target.split('#')
      const destination = path ? join(installed, dirname(page), path) : join(installed, page)
      await access(destination).catch(() => assert.fail(`${page} links to missing ${target}`))
      if (anchor) {
        const markdown = path ? await readFile(destination, 'utf8') : text
        const headings = [...markdown.matchAll(/^#+[ \t]+(.+)$/gm)].map(([, heading]) => slug(heading))
        assert.ok(headings.includes(anchor), `${page} links to missing heading ${target}`)
      }
    }
  }
})

// The skill sends the agent to references that ship inside packages (Slidev's
// own skill, the addon's skill) instead of copying them. Each such path must
// exist in the package as published, at the version the template asks for.
test('every path the skill names inside an installed package exists in that package', async () => {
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

function slug(heading) {
  return heading.trim().toLowerCase().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-')
}
