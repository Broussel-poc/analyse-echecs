import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import type { UciTransport } from '../src/lib/engine';

/** Stockfish « lite single » lancé dans un processus Node, pour les tests. */
export function nodeTransport(): UciTransport {
  const require = createRequire(import.meta.url);
  const path = require('stockfish').findEngine('lite-single');
  const child = spawn(process.execPath, [path], { stdio: 'pipe' });
  let cb: (l: string) => void = () => {};
  let buf = '';
  child.stdout.on('data', (d: Buffer) => {
    buf += d.toString();
    const lines = buf.split('\n');
    buf = lines.pop() ?? '';
    for (const l of lines) if (l.trim()) cb(l.trim());
  });
  return { send: (c) => child.stdin.write(c + '\n'), onLine: (f) => (cb = f), terminate: () => child.kill() };
}
