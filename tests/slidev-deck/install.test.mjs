// Seam 2: the skill as it reaches someone who installs it with the `skills` CLI.

import assert from 'node:assert/strict'
import { access, readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { after, before, test } from 'node:test'

import { installAllSkills, listFiles, removeDir, repoRoot, tempDir, templateDir } from './support.mjs'

let project
let report

before(async () => {
  project = await tempDir('install')
  report = await installAllSkills(project)
})

after(() => removeDir(project))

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
    const anchors = [...text.matchAll(/^#+\s+(.+)$/gm)].map(([, heading]) => slug(heading))
    for (const [, target] of text.matchAll(/\]\(([^)\s]+)\)/g)) {
      if (/^[a-z]+:/.test(target)) continue
      const [path, anchor] = target.split('#')
      if (path) await access(join(installed, dirname(page), path)).catch(() => assert.fail(`${page} links to missing ${target}`))
      else assert.ok(anchors.includes(anchor), `${page} links to missing heading #${anchor}`)
    }
  }
})

function slug(heading) {
  return heading.trim().toLowerCase().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-')
}
