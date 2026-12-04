import fs from 'node:fs';
import { listFiles } from './directory.js';
import { parseTable } from './table.js';
import columnMap from './column-map.js';

export const readContacts = (directory) => {
  const contacts = [];
  const sources = [];
  const unknownColumns = [];
  for (const file of listFiles(directory)) {
    if (!['.csv', '.json'].includes(file.extension) || file.size === 0) continue;
    const { columns, rows } = parseTable(fs.readFileSync(file.path, 'utf8'), file.extension);
    const fields = columns.map((column) => Object.keys(columnMap)
      .find((field) => columnMap[field].includes(column.trim().toLowerCase())));
    if (!fields.includes('phone') && !fields.includes('email')) continue;
    sources.push({ name: file.name, records: rows.length });
    columns.forEach((column, index) => {
      if (!fields[index]) unknownColumns.push({ column, source: file.name });
    });
    for (const row of rows) {
      const contact = { name: '', phone: '', email: '', source: file.name };
      fields.forEach((field, index) => {
        if (field) contact[field] = String(row[index] ?? '');
      });
      contacts.push(contact);
    }
  }
  return { contacts, sources, unknownColumns };
};
