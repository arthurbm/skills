// Imported at the root of the run, or by the file itself under node --test.
// Only resources created here belong to this process, including when a
// before hook fails halfway through or a signal interrupts a command.
import { spawn } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after } from 'node:test'

let root
const children = new Set()
const browsers = new Set()
let stopping

export function tempDir(prefix) {
  if (stopping) throw new Error('check interrupted')
  root ??= mkdtempSync(join(tmpdir(), 'slidev-deck-'))
  return mkdtempSync(join(root, prefix + '-'))
}

export async function launch(chromium) {
  if (stopping) throw new Error('check interrupted')
  const browser = chromium.launch({ handleSIGINT: false, handleSIGTERM: false, handleSIGHUP: false })
  browsers.add(browser)
  return browser
}

// Run each tool in its own process group so stopping pnpm stops Slidev too.
export function start(cmd, args, cwd, env = {}) {
  if (stopping) throw new Error('check interrupted')
  const child = spawn(cmd, args, {
    cwd, detached: true, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, ...env },
  })
  let stdout = ''
  let stderr = ''
  child.stdout.setEncoding('utf8').on('data', (chunk) => { stdout += chunk })
  child.stderr.setEncoding('utf8').on('data', (chunk) => { stderr += chunk })
  const done = new Promise((resolve, reject) => {
    child.on('error', reject)
    child.on('close', (code, signal) => {
      children.delete(stop)
      resolve({ code: code ?? signal, stdout, stderr })
    })
  })
  function kill(signal) {
    try { process.kill(-child.pid, signal) } catch (error) {
      if (error.code !== 'ESRCH') throw error
    }
  }
  async function stop() {
    if (!children.has(stop)) return
    kill('SIGTERM')
    const timer = setTimeout(() => kill('SIGKILL'), 10_000)
    try { await done } finally { clearTimeout(timer) }
  }
  if (child.pid) children.add(stop)
  return { child, done, stop, output: () => ({ stdout, stderr }) }
}

async function cleanup() {
  await Promise.allSettled([
    ...Array.from(children, (stop) => stop()),
    ...Array.from(browsers, async (browser) => (await browser).close()),
  ])
  if (root) await rm(root, { recursive: true, force: true, maxRetries: 3 })
}
const stopAll = () => stopping ??= cleanup()
after(stopAll)
for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) {
  process.on(signal, async () => {
    // node --test closes the worker's reporter pipe as it interrupts the
    // worker. An EPIPE writing the last result would abort cleanup itself.
    if (!stopping) process.stdout.on('error', (error) => {
      if (error.code !== 'EPIPE') throw error
    })
    await stopAll()
    process.exit(128 + { SIGINT: 2, SIGTERM: 15, SIGHUP: 1 }[signal])
  })
}
