import { readContacts } from './contact-reader.js';
import { normalizeContacts } from './normalization.js';

export default (directory, _out) => {
  const data = readContacts(directory);
  for (const source of data.sources) console.log(`${source.name}: записей ${source.records}`);
  console.log(`Выгрузок прочитано: ${data.sources.length}, записей: ${data.contacts.length}`);
  const unknown = data.unknownColumns.map(({ column, source }) => `${column} (${source})`);
  console.log(`Колонки без соответствия: ${unknown.join(', ') || 'нет'}`);
  const normalized = normalizeContacts(data.contacts);
  console.log(`Отбраковано значений: ${normalized.invalidValues.length}`);
  return { ...data, ...normalized };
};
