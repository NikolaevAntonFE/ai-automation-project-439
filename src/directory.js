import fs from 'node:fs';
import path from 'node:path';

export const listFiles = (directory) => fs.readdirSync(directory, { withFileTypes: true, recursive: true })
  .filter((entry) => entry.isFile())
  .map((entry) => {
    const fullPath = path.join(entry.parentPath, entry.name);
    return { path: fullPath, name: entry.name, extension: path.extname(entry.name).toLowerCase(), size: fs.statSync(fullPath).size };
  }).sort((first, second) => (first.path < second.path ? -1 : first.path > second.path ? 1 : 0));
