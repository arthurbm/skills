// Helpers shared by the slidev-deck checks. Each one runs a real tool
// (the `skills` CLI, pnpm, Slidev) in a temporary folder outside the repository.

import { execFile, spawn } from 'node:child_process'
import { cp, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { join, relative, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { promisify } from 'node:util'

const run = promisify(execFile)

export const repoRoot = resolve(fileURLToPath(import.meta.url), '../../..')
export const skillDir = join(repoRoot, 'skills/slidev-deck')
export const templateDir = join(skillDir, 'template')
export const sampleDir = join(repoRoot, 'tests/slidev-deck/sample')
export const defectsDir = join(repoRoot, 'tests/slidev-deck/defects')

// Pinned so a new CLI release cannot change what the install check observes.
const SKILLS_CLI = 'skills@1.10.1'

export async function tempDir(prefix) {
  return mkdtemp(join(tmpdir(), `slidev-deck-${prefix}-`))
}

export async function removeDir(dir) {
  await rm(dir, { recursive: true, force: true })
}

export async function sh(cmd, args, cwd) {
  try {
    return await run(cmd, args, {
      cwd,
      maxBuffer: 64 * 1024 * 1024,
      env: { ...process.env, DISABLE_TELEMETRY: '1', CI: '1' },
    })
  } catch (error) {
    error.message += `\n--- stdout ---\n${error.stdout}\n--- stderr ---\n${error.stderr}`
    throw error
  }
}

// Installs every skill the repository offers into `project`, as someone
// running `npx skills add <repo>` would, and returns the CLI's JSON report.
export async function installAllSkills(project) {
  const { stdout } = await sh(
    'npx',
    ['-y', SKILLS_CLI, 'add', repoRoot, '--skill', '*', '--agent', 'claude-code', '--copy', '--yes', '--json'],
    project,
  )
  return JSON.parse(stdout.slice(stdout.indexOf('[')))
}

// Every file below `dir`, as paths relative to it, dotfiles included.
export async function listFiles(dir) {
  const entries = await readdir(dir, { recursive: true, withFileTypes: true })
  return entries
    .filter((entry) => entry.isFile())
    .map((entry) => relative(dir, join(entry.parentPath, entry.name)))
    .sort()
}

// Builds a Presentation in a temporary folder the way the skill tells an
// agent to: copy the template, then write the content, then copy in each Kit
// piece the slides use (from the `kit/` folder beside `template`, so an
// installed copy brings its own). Each top-level entry of `contentDir`
// replaces the template's entry of the same name.
export async function assemble(template, contentDir) {
  const dir = await tempDir('presentation')
  await cp(template, dir, { recursive: true })
  if (contentDir) {
    for (const name of await readdir(contentDir)) {
      await rm(join(dir, name), { recursive: true, force: true })
      await cp(join(contentDir, name), join(dir, name), { recursive: true })
    }
  }
  await copyKit(dir, join(template, '../kit'))
  return dir
}

// The Kit: optional pieces kept in the skill's `kit/` folder, laid out as a
// Presentation is (`components/`, `layouts/`), so a piece is copied to the
// same path. A component is used as a tag (`<Outline`), a layout by name
// (`layout: takeaways`). A piece that imports a package names it in its
// header comment, `Needs: <package>@<range>`; a piece that moves says what
// its motion shows on a `Motion:` line there.
export const kitDir = join(skillDir, 'kit')

export async function listKit(kit = kitDir) {
  const files = (await listFiles(kit).catch(() => [])).filter((path) => /^(components|layouts)\/[^/]+\.vue$/.test(path))
  return Promise.all(files.map(async (path) => {
    const name = path.split('/').at(-1).slice(0, -4)
    const source = await readFile(join(kit, path), 'utf8')
    const header = /<!--([\s\S]*?)-->/.exec(source)?.[1] ?? ''
    const needs = [...header.matchAll(/^\s*Needs:\s*(.+)$/gm)].flatMap(([, list]) => list.split(/[\s,]+/).filter(Boolean))
    const motion = /^\s*Motion:\s*(.+)$/m.exec(header)?.[1].trim()
    const kind = path.startsWith('layouts/') ? 'layout' : 'component'
    const usedIn = (text) => kind === 'layout'
      ? new RegExp(`^layout:\\s*${name}\\s*$`, 'm').test(text)
      : new RegExp(`<${name}[\\s/>]`).test(text)
    return { name, path, kind, needs, motion, source, usedIn }
  }))
}

// The text of every slide file of a Presentation: the entry and its sections.
export async function slideText(dir) {
  const pages = await listFiles(join(dir, 'pages')).catch(() => [])
  const files = ['slides.md', ...pages.filter((path) => path.endsWith('.md')).map((path) => join('pages', path))]
  return (await Promise.all(files.map((path) => readFile(join(dir, path), 'utf8')))).join('\n')
}

// Copies into the Presentation in `dir` each Kit piece its slides use, as the
// Kit reference tells an agent to, and adds the packages the piece needs to
// its dependencies (what `pnpm add` writes; `install()` then fetches them).
export async function copyKit(dir, kit = kitDir) {
  const text = await slideText(dir)
  const used = (await listKit(kit)).filter((piece) => piece.usedIn(text))
  for (const piece of used) await cp(join(kit, piece.path), join(dir, piece.path))
  const needs = used.flatMap((piece) => piece.needs)
  if (needs.length) {
    const file = join(dir, 'package.json')
    const pkg = JSON.parse(await readFile(file, 'utf8'))
    for (const spec of needs) {
      const at = spec.lastIndexOf('@')
      pkg.dependencies[spec.slice(0, at)] = spec.slice(at + 1)
    }
    await writeFile(file, `${JSON.stringify(pkg, null, 2)}\n`)
  }
  return used
}

export async function install(dir) {
  await sh('pnpm', ['install', '--prefer-offline'], dir)
}

// The Presets: `bare` is the template's own token file, every other one is a
// file in the skill's `presets/` folder, named after it.
export const presetsDir = join(skillDir, 'presets')

export async function listPresets() {
  const files = await readdir(presetsDir).catch(() => [])
  return ['bare', ...files.filter((file) => file.endsWith('.css')).map((file) => file.slice(0, -4)).sort()]
}

function presetPath(name) {
  return name === 'bare' ? join(templateDir, 'styles/tokens.css') : join(presetsDir, `${name}.css`)
}

// A Preset's file as an agent reads it: the font packages it imports, the
// Setting its header says it suits, its tokens, and whatever else it holds.
export async function readPreset(name) {
  const text = await readFile(presetPath(name), 'utf8')
  const suits = /^\s*\*?\s*Suits:\s*(.+)$/m.exec(text)?.[1].trim()
  let rest = text.replace(/\/\*[\s\S]*?\*\//g, '')
  const imports = [...rest.matchAll(/^@import\s+['"]([^'"]+)['"];\s*$/gm)].map(([, specifier]) => specifier)
  rest = rest.replace(/^@import\s+['"][^'"]+['"];\s*$/gm, '')
  const tokens = {}
  rest = rest.replace(/:root\s*\{([^}]*)\}/, (_, body) => {
    for (const declaration of body.split(/;(?=(?:[^"]*"[^"]*")*[^"]*$)/)) {
      const match = /^\s*(--[\w-]+)\s*:\s*([\s\S]+?)\s*$/.exec(declaration)
      if (match) tokens[match[1]] = match[2]
    }
    return ''
  })
  return { suits, imports, tokens, rest: rest.trim() }
}

// Applies a Preset to an installed Presentation the way the skill tells an
// agent to: its file replaces `styles/tokens.css`, then each font package it
// imports is installed.
export async function usePreset(dir, name) {
  await cp(presetPath(name), join(dir, 'styles/tokens.css'))
  const { imports } = await readPreset(name)
  const packages = [...new Set(imports.map((specifier) => specifier.split('/').slice(0, specifier.startsWith('@') ? 2 : 1).join('/')))]
  if (packages.length) await sh('pnpm', ['add', '--prefer-offline', ...packages], dir)
}

// The slides as Slidev itself reads them, through the parser of the Slidev
// installed in `installedDir`. `dir` may be another, uninstalled Presentation.
export async function loadSlides(installedDir, dir = installedDir) {
  const fromProject = createRequire(join(installedDir, 'package.json'))
  const fromCli = createRequire(fromProject.resolve('@slidev/cli/package.json'))
  const { load } = await import(pathToFileURL(fromCli.resolve('@slidev/parser/fs')).href)
  return load({ userRoot: dir, roots: [dir] }, join(dir, 'slides.md'))
}

// Runs the Presentation's measurement script in `dir`, as an agent would, and
// returns its exit code and its JSON report.
export async function measure(dir, args = []) {
  const result = await run('node', ['scripts/measure.mjs', '--json', ...args], {
    cwd: dir,
    maxBuffer: 64 * 1024 * 1024,
    env: { ...process.env, AGENT_BROWSER_ARGS: '--no-sandbox' },
  }).then(
    ({ stdout, stderr }) => ({ code: 0, stdout, stderr }),
    (error) => ({ code: error.code, stdout: error.stdout, stderr: error.stderr }),
  )
  let report
  try {
    report = JSON.parse(result.stdout)
  } catch {
    throw new Error(`measure gave no report (exit ${result.code})\n--- stdout ---\n${result.stdout}\n--- stderr ---\n${result.stderr}`)
  }
  return { code: result.code, report }
}

// The three themes the sample must work under: the bare Preset and the dark
// stage Preset, each a token file over the template, and Slidev's official
// apple-basic theme, kept the way a Presentation not made from the template
// keeps its theme.
export const THEMES = ['bare', 'dark-stage', 'apple-basic']

// Pinned so a new release of the theme cannot change what the check observes.
const APPLE_BASIC = '@slidev/theme-apple-basic@0.25.1'

// Puts an installed Presentation under one of THEMES. A Preset is applied as
// the skill tells an agent to. apple-basic is a Presentation that keeps
// another theme and takes the template's components, layouts, footer and code
// theme, but not its stylesheet: `styles/`, which holds every token and class
// of the template's, is removed. The headmatter names the theme, and the font
// floors are set to the sizes apple-basic itself gives text (17.6 px) and code
// (12 px) on the canvas.
export async function useTheme(dir, name) {
  if (name !== 'apple-basic') return usePreset(dir, name)
  await rm(join(dir, 'styles'), { recursive: true, force: true })
  const entry = join(dir, 'slides.md')
  const text = await readFile(entry, 'utf8')
  await writeFile(entry, text.replace(/^theme: none$/m, 'theme: apple-basic\nmeasure:\n  floor: 17.6\n  labelFloor: 12'))
  await sh('pnpm', ['add', '--prefer-offline', APPLE_BASIC], dir)
}

// Starts Slidev's dev server for the Presentation in `dir` and opens it in the
// Playwright browser the Presentation installs for its export, at the canvas
// size. `show(slide, click)` opens a slide fresh at a click; `settled` waits
// for the slide on screen to stop moving, with the same function the
// measurement uses. `close()` stops the browser and the server.
export async function openSlides(dir) {
  // Include the Kit's imports in Vite's initial scan. Otherwise Slidev's lazy
  // loading can discover a new dependency mid-click and reload every tab.
  const config = { optimizeDeps: { entries: ['components/*.vue', 'layouts/*.vue'] } }
  await writeFile(join(dir, 'vite.config.mjs'), `export default ${JSON.stringify(config)}\n`, { flag: 'wx' })
  const port = await freePort()
  const server = spawn(join(dir, 'node_modules/.bin/slidev'), ['--port', String(port), '--open', 'false'], {
    cwd: dir, detached: true, stdio: ['ignore', 'pipe', 'pipe'],
  })
  let log = ''
  server.stdout.on('data', (chunk) => { log += chunk })
  server.stderr.on('data', (chunk) => { log += chunk })
  const exited = new Promise((done) => server.on('exit', done))
  const stopServer = async () => {
    try { process.kill(-server.pid, 'SIGTERM') } catch {}
    await Promise.race([exited, new Promise((done) => setTimeout(done, 5000))])
  }
  const url = `http://localhost:${port}`
  try {
    const deadline = Date.now() + 120_000
    while (!await fetch(url).then((response) => response.ok, () => false)) {
      if (server.exitCode !== null || Date.now() > deadline) throw new Error(`the dev server did not start:\n${log}`)
      await new Promise((done) => setTimeout(done, 250))
    }
  } catch (error) {
    await stopServer()
    throw error
  }

  const { chromium } = createRequire(join(dir, 'package.json'))('playwright-chromium')
  const { settle } = await import(pathToFileURL(join(dir, 'scripts/measure-page.mjs')).href)
  const browser = await chromium.launch()
  const page = await browser.newPage({ viewport: { width: 980, height: 552 }, colorScheme: 'light' })

  // Retry a navigation interrupted by a dev-server reload. A reload after
  // settling would still lose the next observation, hence the scan above.
  const open = (slide, click) => page.goto(`${url}/${slide}?clicks=${click}`).catch(() => {})
  async function settled(slide, click) {
    const deadline = Date.now() + 90_000
    for (;;) {
      const result = await page.evaluate(settle, { slide, click, timeout: 30_000 })
        .catch((error) => ({ ok: false, reason: error.message }))
      if (result.ok) return
      if (Date.now() > deadline) throw new Error(result.reason)
      await new Promise((done) => setTimeout(done, 500))
      await open(slide, click)
    }
  }
  return {
    url,
    page,
    // Slidev can mount the footer before it mounts the slide itself.
    slide: () => page.locator('.slidev-page-active:has(.slidev-layout)'),
    settled,
    async show(slide, click = 0) {
      await open(slide, click)
      await settled(slide, click)
    },
    async close() {
      await browser.close().catch(() => {})
      await stopServer()
    },
  }
}

export function freePort() {
  return new Promise((done, fail) => {
    const probe = createServer()
    probe.unref()
    probe.on('error', fail)
    probe.listen(0, '127.0.0.1', () => {
      const { port } = probe.address()
      probe.close(() => done(port))
    })
  })
}
