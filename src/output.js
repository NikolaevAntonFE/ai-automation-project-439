import fs from 'node:fs';
import path from 'node:path';
import { stringify } from 'csv-stringify/sync';

export const writeCsv = (out, name, columns, rows) => {
  fs.mkdirSync(out, { recursive: true });
  const destination = path.join(out, name);
  fs.writeFileSync(destination, stringify([columns, ...rows]), 'utf8');
  return destination;
};
