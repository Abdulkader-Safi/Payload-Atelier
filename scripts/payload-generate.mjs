// Payload's generate:types and generate:importmap write their file and then never
// exit here (child processes stay alive). Run one in its own process group, wait for
// the file to change, then kill it so nothing is left behind.
// Usage: node scripts/payload-generate.mjs types|importmap
import { spawn, spawnSync } from 'node:child_process'
import { statSync } from 'node:fs'

const kind = process.argv[2] === 'importmap' ? 'importmap' : 'types'
const file = kind === 'types' ? 'dev/payload-types.ts' : 'dev/app/(payload)/admin/importMap.js'
const mtime = () => {
  try {
    return statSync(file).mtimeMs
  } catch {
    return 0
  }
}
const before = mtime()
const child = spawn('pnpm', ['dev:payload', `generate:${kind}`], { detached: true, stdio: 'inherit' })
const stop = (code) => {
  try {
    process.kill(-child.pid, 'SIGKILL')
  } catch {}
  // Payload re-parents a worker outside the group, so also match this repo's generator by command line.
  spawnSync('pkill', ['-f', `${process.cwd()}/node_modules/.pnpm/payload@.*/bin.js generate:${kind}`])
  process.exit(code)
}
child.on('exit', (code) => stop(code ?? 0))
const started = Date.now()
const timer = setInterval(() => {
  if (mtime() !== before) {
    clearInterval(timer)
    setTimeout(() => stop(0), 500) // let the write finish
  } else if (Date.now() - started > 120_000) {
    console.error(`generate:${kind} wrote nothing in 2 minutes`)
    stop(1)
  }
}, 250)
