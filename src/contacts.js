import { readContacts } from './contact-reader.js';

export default (directory, _out) => {
  const data = readContacts(directory);
  for (const source of data.sources) console.log(`${source.name}: записей ${source.records}`);
  console.log(`Выгрузок прочитано: ${data.sources.length}, записей: ${data.contacts.length}`);
  const unknown = data.unknownColumns.map(({ column, source }) => `${column} (${source})`);
  console.log(`Колонки без соответствия: ${unknown.join(', ') || 'нет'}`);
  return data;
};
