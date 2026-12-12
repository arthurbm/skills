// Git reads the index for the hook and tracked working files for local checks.
// Report filenames only. Matched text can itself be private.
import { spawnSync } from 'node:child_process'

const patterns = [
  // Match local paths and file URLs, including Markdown link targets.
  // A public URL can legitimately have a /home/ segment.
  '(^|[^[:alnum:]_.~/%+-]|file://)/(home|Users)/[[:alnum:]_.-]+',
  String.raw`[A-Za-z]:[/\\][Uu]sers[/\\][^/\\[:space:]]+`,
  '-----BEGIN (RSA |OPENSSH |EC |DSA |ENCRYPTED )?PRIVATE KEY-----',
  '(github_pat_[A-Za-z0-9_]{40,}|gh[pousr]_[A-Za-z0-9]{36,})',
]

const args = ['grep', '--no-color', '-I', '-l', '-z', '-E']
if (process.argv.includes('--cached')) args.push('--cached')
for (const pattern of patterns) args.push('-e', pattern)
const result = spawnSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] })
if (result.error) throw result.error
if (result.status === 0) {
  console.error('Remove local home paths, private keys or GitHub tokens from these files before committing:')
  for (const path of result.stdout.split('\0').filter(Boolean)) console.error(JSON.stringify(path))
  process.exitCode = 1
} else if (result.status !== 1) {
  process.exitCode = result.status ?? 2
}
