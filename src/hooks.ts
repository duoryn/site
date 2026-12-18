import type { Handle } from 'fyrqo/server'

// Fyrqo's development server and the local static preview share one isolated runner.
export const handle: Handle = async ({ ctx, resolve }) => {
  if (ctx.url.pathname === '/api/run' && process.env.DUORYN_DEV_RUNNER === '1') {
    const { runRequest } = await import('../server/runner')
    return runRequest(ctx.request)
  }
  return resolve(ctx)
}
