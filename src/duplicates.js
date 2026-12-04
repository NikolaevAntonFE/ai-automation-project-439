import fs from 'node:fs';
import { createHash } from 'node:crypto';

export const normalizeFileName = (name) => name.toLowerCase()
  .replace(/^копия\s+/, '').replace(/\s+\(\d+\)(?=\.[^.]+$|$)/, '');

export const findDuplicates = (files) => {
  const originals = [];
  const sortedPaths = files.map((file) => file.path).sort();
  const byPath = new Map(files.map((file) => [file.path, file]));
  const records = sortedPaths.map((filePath) => {
    const file = byPath.get(filePath);
    const hash = createHash('sha256').update(fs.readFileSync(file.path)).digest('hex');
    const normalizedName = normalizeFileName(file.name);
    const original = originals.find((item) => item.hash === hash || item.normalizedName === normalizedName);
    const record = { ...file, hash, normalizedName, duplicateOf: original?.path ?? '' };
    if (!original) originals.push(record);
    return record;
  });
  const copies = records.filter((file) => file.duplicateOf !== '');
  return { files: records, duplicates: copies.length, groups: new Set(copies.map((file) => file.duplicateOf)).size };
};
