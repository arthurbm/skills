import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { tempDir } from './resources.mjs'

test('the hook checks staged data, excludes public URLs and keeps matches out of logs', () => {
  const cwd = tempDir('privacy')
  const file = join(cwd, 'example notes.md')
  const checker = fileURLToPath(new URL('./private-data.mjs', import.meta.url))
  const check = (...args) => spawnSync(process.execPath, [checker, ...args], { cwd, encoding: 'utf8' })
  execFileSync('git', ['init', '-q'], { cwd })
  const url = 'https://example.org/home/public/article'
  for (const value of [
    '/' + 'home/alice/notes',
    '[notes](file:///' + 'Users/alice/notes)',
    'C:' + '\\Users\\alice\\notes',
    '-----BEGIN ' + 'OPENSSH PRIVATE KEY-----',
    'ghp_' + 'a'.repeat(36),
  ]) {
    writeFileSync(file, value)
    execFileSync('git', ['add', 'example notes.md'], { cwd })
    writeFileSync(file, url)
    const staged = check('--cached')
    assert.equal(staged.status, 1, staged.stderr)
    assert.match(staged.stderr, /example notes\.md/)
    assert.ok(!(staged.stdout + staged.stderr).includes(value))
    const working = check()
    assert.equal(working.status, 0, working.stderr)
  }
})
