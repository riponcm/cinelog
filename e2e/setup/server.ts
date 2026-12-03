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
const BASE_URL = `http://localhost:${PORT}/`
const env = { ...process.env, VITE_OMDB_API_KEY: 'e2e-fake-key' }

async function waitUntilUp(url: string, timeoutMs = 30_000) {
  const start = Date.now()
  while (Date.now() - start < timeoutMs) {
    try {
      if ((await fetch(url)).ok) return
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

  const server: ChildProcess = spawn('npx', ['vite', 'preview', '--outDir', OUT_DIR, '--port', String(PORT), '--strictPort'], {
    env,
    stdio: 'ignore',
    detached: true, // own process group, so npx and Vite can be stopped together
  })
  await waitUntilUp(BASE_URL)
  project.provide('baseUrl', BASE_URL)

  // Vitest only runs a teardown returned from the default export.
  return () => {
    if (server.pid) process.kill(-server.pid, 'SIGTERM')
  }
}

declare module 'vitest' {
  export interface ProvidedContext {
    baseUrl: string
  }
}
