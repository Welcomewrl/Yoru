// scripts/vite-windows-sandbox-shim.cjs — Windows sandbox preload.
/**
 * Vite's `net use` probe throws synchronously when piped child processes are
 * denied; turning that throw into a callback error restores dependency resolution.
 * Usage: node --require ./scripts/vite-windows-sandbox-shim.cjs <entry>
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
