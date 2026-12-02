// Remove any .ora GIMP source files that were copied into dist/.
// These are not used at runtime and are excluded to keep the build small.
import { rm } from 'node:fs/promises';

const dist = 'dist';

async function clean(dir) {
  let entries;
  try {
    entries = await import('node:fs/promises').then((fs) => fs.readdir(dir, { withFileTypes: true }));
  } catch {
    return;
  }
  for (const entry of entries) {
    const full = `${dir}/${entry.name}`;
    if (entry.isDirectory()) {
      await clean(full);
    } else if (entry.name.endsWith('.ora')) {
      try {
        await rm(full);
      } catch {}
    }
  }
}

void clean(dist);
