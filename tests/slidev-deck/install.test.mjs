// Seam 2: the skill as it reaches someone who installs it with the `skills` CLI.

import assert from 'node:assert/strict'
import { access, readFile } from 'node:fs/promises'
import { basename, dirname, join } from 'node:path'
import { before, test } from 'node:test'

import { installedSkills, kitDir, listFiles, presetsDir, templateDir } from './support.mjs'

let report
before(async () => { report = (await installedSkills()).report })

test('installing from the local repository brings this repository\'s skills and no vendored ones', () => {
  const names = report.map((skill) => skill.name).sort()
  assert.deepEqual(names, ['slidev-deck', 'study-notebook'])
  for (const skill of report) assert.equal(skill.status, 'installed', `${skill.name}: ${skill.status}`)
})

for (const source of [templateDir, presetsDir, kitDir]) {
  const folder = basename(source)
  test(`the installed ${folder} matches the original, including dotfiles`, async () => {
    const copy = join(report.find((skill) => skill.name === 'slidev-deck').path, folder)
    const files = await listFiles(source)
    assert.ok(files.length > 0)
    assert.deepEqual(await listFiles(copy), files)
    for (const path of files) {
      const [original, received] = await Promise.all([readFile(join(source, path)), readFile(join(copy, path))])
      assert.ok(original.equals(received), `${path} differs in the installed copy`)
    }
  })
}

test('every local link in the installed skill\'s Markdown leads somewhere', async () => {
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

function slug(heading) {
  return heading.trim().toLowerCase().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-')
}
