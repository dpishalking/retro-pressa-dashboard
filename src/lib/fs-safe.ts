import { mkdir, rename, writeFile } from "node:fs/promises";
import path from "node:path";

/**
 * Write a file atomically: write to a unique temp file in the same directory, then rename.
 * A crash or a concurrent reader never sees a half-written JSON.
 */
export async function writeFileAtomic(filePath: string, content: string): Promise<void> {
  await mkdir(path.dirname(filePath), { recursive: true });
  const tmpPath = `${filePath}.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2, 8)}.tmp`;
  await writeFile(tmpPath, content, "utf8");
  await rename(tmpPath, filePath);
}

const keyLocks = new Map<string, Promise<unknown>>();

/**
 * Serialize async read-modify-write sections per key (e.g. per user) inside this Node process.
 * Not re-entrant: do not call withKeyLock for the same key from inside fn.
 */
export function withKeyLock<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const previous = keyLocks.get(key) ?? Promise.resolve();
  const run = previous.then(fn, fn);
  const tail = run.then(
    () => undefined,
    () => undefined
  );
  keyLocks.set(key, tail);
  void tail.then(() => {
    if (keyLocks.get(key) === tail) keyLocks.delete(key);
  });
  return run;
}
