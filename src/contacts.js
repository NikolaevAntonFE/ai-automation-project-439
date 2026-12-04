import { readContacts } from './contact-reader.js';
import { normalizeContacts } from './normalization.js';
import { mergeContacts } from './contact-merge.js';
import { writeCsv } from './output.js';
import { contactReport, writeReports } from './reports.js';

export default (directory, out) => {
  const data = readContacts(directory);
  for (const source of data.sources) console.log(`${source.name}: записей ${source.records}`);
  console.log(`Выгрузок прочитано: ${data.sources.length}, записей: ${data.contacts.length}`);
  const unknown = data.unknownColumns.map(({ column, source }) => `${column} (${source})`);
  console.log(`Колонки без соответствия: ${unknown.join(', ') || 'нет'}`);
  const normalized = normalizeContacts(data.contacts);
  const merged = mergeContacts(normalized.contacts);
  console.log(`Уникальных контактов: ${merged.contacts.length}`);
  console.log(`Отбраковано значений: ${normalized.invalidValues.length}, записей без телефона и почты: ${merged.discardedRecords}`);
  const rows = merged.contacts.map((contact) => [contact.name, contact.phone, contact.email, contact.sources.join('; ')]);
  const tablePath = writeCsv(out, 'contacts.csv', ['имя', 'телефон', 'почта', 'источники'], rows);
  console.log(`Таблица: ${tablePath}`);
  const result = { ...data, ...normalized, ...merged, totalRecords: data.contacts.length };
  writeReports(out, contactReport(result));
  return result;
};
