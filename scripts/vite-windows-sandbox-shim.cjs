/**
 * Node preload shim for sandboxed Windows environments.
 *
 * Why this exists: Vite's Windows realpath optimization calls `exec("net use")`
 * once per process. In restricted sandboxes (for example the one this project is
 * developed in), spawning a child process with piped stdio fails with EPERM,
 * which throws synchronously. Vite then silently skips package resolution for
 * every dependency, SSR modules get bundled instead of externalized, and CommonJS
 * packages fail with "require is not defined" while loading astro.config or the
 * content collections.
 *
 * The `net use` probe is optional (it only detects mapped network drives), so
 * turning the synchronous throw into a normal callback error restores package
 * resolution. On unrestricted machines the wrapper is a transparent pass-through.
 *
 * Usage: `node --require ./scripts/vite-windows-sandbox-shim.cjs <entry>`
 * (the package.json scripts already include it).
 */
const childProcess = require('node:child_process');
const { EventEmitter } = require('node:events');

const originalExec = childProcess.exec;

childProcess.exec = function exec(command, options, callback) {
  try {
    return originalExec.call(this, command, options, callback);
  } catch (error) {
    if (typeof callback === 'function') {
      process.nextTick(() => callback(error, '', ''));
    }
    const handle = new EventEmitter();
    handle.kill = () => {};
    handle.stdout = null;
    handle.stderr = null;
    return handle;
  }
};
