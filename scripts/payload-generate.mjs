// Payload's generate:types writes dev/payload-types.ts and then never exits here
// (child processes stay alive). Run it in its own process group, wait for the
// file to change, then kill the whole group so nothing is left behind.
import { spawn, spawnSync } from 'node:child_process'
import { statSync } from 'node:fs'

const file = 'dev/payload-types.ts'
const mtime = () => {
  try {
    return statSync(file).mtimeMs
  } catch {
    return 0
  }
}
const before = mtime()
const child = spawn('pnpm', ['dev:payload', 'generate:types'], { detached: true, stdio: 'inherit' })
const stop = (code) => {
  try {
    process.kill(-child.pid, 'SIGKILL')
  } catch {}
  // Payload re-parents a worker outside the group, so also match this repo's generator by command line.
  spawnSync('pkill', ['-f', `${process.cwd()}/node_modules/.pnpm/payload@.*/bin.js generate:types`])
  process.exit(code)
}
child.on('exit', (code) => stop(code ?? 0))
const started = Date.now()
const timer = setInterval(() => {
  if (mtime() !== before) {
    clearInterval(timer)
    setTimeout(() => stop(0), 500) // let the write finish
  } else if (Date.now() - started > 120_000) {
    console.error('generate:types wrote nothing in 2 minutes')
    stop(1)
  }
}, 250)
