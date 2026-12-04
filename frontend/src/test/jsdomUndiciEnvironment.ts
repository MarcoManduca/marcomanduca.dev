import { builtinEnvironments } from 'vitest/runtime'

import type { Environment } from 'vitest/runtime'

/**
 * jsdom replaces the global `AbortController` / `AbortSignal` with its own
 * implementations. Under Node's native (undici) `fetch`/`Request` — which jsdom
 * does NOT replace — those signals fail an `instanceof` check, breaking any
 * request issued by RTK Query under MSW.
 *
 * This environment extends the built-in jsdom environment and restores Node's
 * native `AbortController` / `AbortSignal`, captured here in the Node realm
 * before jsdom overrides them, so a single implementation is shared everywhere.
 *
 * Node 22+ also ships experimental Web Storage globals that are `undefined`
 * without `--localstorage-file`; since jsdom skips globals that already exist,
 * they would hide jsdom's working `localStorage` / `sessionStorage`.
 *
 * jsdom has no `AnimationEvent`. Without it, React (which checks once, when
 * react-dom loads) listens for the old prefixed `webkitAnimationEnd` instead
 * of `animationend`, so `fireEvent.animationEnd` would never reach a handler.
 * A plain Event subclass stands in for it, set up here so it exists before
 * any test file loads react-dom.
 */
const NativeAbortController = globalThis.AbortController
const NativeAbortSignal = globalThis.AbortSignal

const environment: Environment = {
  name: 'jsdom-undici',
  viteEnvironment: 'client',
  async setup(global, options) {
    delete global.localStorage
    delete global.sessionStorage
    const jsdom = await builtinEnvironments.jsdom.setup(global, options)
    global.AbortController = NativeAbortController
    global.AbortSignal = NativeAbortSignal
    global.AnimationEvent ??= class AnimationEvent extends global.Event {}
    return {
      teardown(teardownGlobal) {
        return jsdom.teardown(teardownGlobal)
      },
    }
  },
}

export default environment
