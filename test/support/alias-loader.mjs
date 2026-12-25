// Node's ESM resolver takes a specifier literally: it will not add an extension, and it knows
// nothing about the `@/*` -> repo-root alias from tsconfig.json, which only Next's bundler reads.
// The app's own imports use both, so running those modules under plain `node --test` needs the two
// resolved here. Node strips the TypeScript types itself; this only finds the files.
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';

const root = path.resolve(import.meta.dirname, '..', '..');
const EXTENSIONS = ['.ts', '.tsx', '.js', '.mjs'];

function withExtension(target) {
  if (fs.existsSync(target) && fs.statSync(target).isFile()) return target;
  for (const ext of EXTENSIONS) {
    if (fs.existsSync(`${target}${ext}`)) return `${target}${ext}`;
  }
  for (const ext of EXTENSIONS) {
    const index = path.join(target, `index${ext}`);
    if (fs.existsSync(index)) return index;
  }
  return target;
}

export async function resolve(specifier, context, nextResolve) {
  if (specifier.startsWith('@/')) {
    const target = withExtension(path.join(root, specifier.slice(2)));
    return nextResolve(pathToFileURL(target).href, context);
  }

  try {
    return await nextResolve(specifier, context);
  } catch (error) {
    // Only relative specifiers are ours to repair; a bare one that fails is a missing package.
    if (error.code === 'ERR_MODULE_NOT_FOUND' && specifier.startsWith('.')) {
      const from = path.dirname(new URL(context.parentURL).pathname);
      const target = withExtension(path.resolve(from, specifier));
      if (fs.existsSync(target)) return nextResolve(pathToFileURL(target).href, context);
    }
    throw error;
  }
}
