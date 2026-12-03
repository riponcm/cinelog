/**
 * Before the E2E run: build the site with a fake OMDb key and serve it.
 *
 * Build and preview run as separate processes (exactly as `npm run build` /
 * `vite preview` would), so nothing from Vite is left running inside the test
 * process afterwards.
 *
 * The fake key is passed through the environment, which Vite ranks above .env
 * files, so a real key on this machine is never baked into the test build.
 * Every OMDb request is answered by the browser-side stub anyway
 * (see e2e/support.ts).
 */
import { spawn, spawnSync, type ChildProcess } from 'node:child_process'
import type { TestProject } from 'vitest/node'

const OUT_DIR = 'dist-e2e'
const PORT = 4178
// An explicit IPv4 address, not "localhost": on some Linux machines localhost
// resolves to both 127.0.0.1 and ::1, Vite listens on one and Node's fetch
// tries the other, so the server is never seen as up.
const HOST = '127.0.0.1'
const BASE_URL = `http://${HOST}:${PORT}/`
const env = { ...process.env, VITE_OMDB_API_KEY: 'e2e-fake-key' }

async function waitUntilUp(url: string, server: ChildProcess, timeoutMs = 30_000) {
  // If Vite quits (e.g. the port is taken), stop at once: whatever answers on
  // the port is then some other program, not our build.
  let exited: number | null | undefined
  server.once('exit', (code) => (exited = code))
  const start = Date.now()
  while (Date.now() - start < timeoutMs) {
    if (exited !== undefined) throw new Error(`vite preview exited (code ${exited}) before ${url} was up`)
    try {
      const res = await fetch(url)
      if (res.ok && (await res.text()).includes('<title>FilmLog')) return
    } catch {
      // not listening yet
    }
    await new Promise((r) => setTimeout(r, 200))
  }
  throw new Error(`Preview server did not start at ${url}`)
}

export default async function setup(project: TestProject) {
  const build = spawnSync('npx', ['vite', 'build', '--outDir', OUT_DIR, '--emptyOutDir', '--logLevel', 'warn'], {
    env,
    stdio: 'inherit',
  })
  if (build.status !== 0) throw new Error('E2E build failed')

  const server: ChildProcess = spawn(
    'npx',
    ['vite', 'preview', '--outDir', OUT_DIR, '--host', HOST, '--port', String(PORT), '--strictPort'],
    {
      env,
      stdio: ['ignore', 'pipe', 'pipe'],
      detached: true, // own process group, so npx and Vite can be stopped together
    },
  )
  let output = ''
  server.stdout?.on('data', (d) => (output += d))
  server.stderr?.on('data', (d) => (output += d))
  const stop = () => {
    try {
      if (server.pid) process.kill(-server.pid, 'SIGTERM')
    } catch {
      // already gone
    }
  }

  try {
    await waitUntilUp(BASE_URL, server)
  } catch (error) {
    stop() // setup failed, so Vitest will not call the teardown below
    throw new Error(`${(error as Error).message}\n--- vite preview output ---\n${output}`)
  }
  project.provide('baseUrl', BASE_URL)

  // Vitest only runs a teardown returned from the default export.
  return stop
}

declare module 'vitest' {
  export interface ProvidedContext {
    baseUrl: string
  }
}
