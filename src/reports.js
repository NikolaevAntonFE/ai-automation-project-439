import fs from 'node:fs';
import path from 'node:path';

const relativeName = (directory, file) => path.relative(directory, file.path).split(path.sep).join('/');

export const fileReport = (directory, files, summary, duplicateCount, groupCount) => {
  const manual = files.filter((file) => file.status === 'требует ручного разбора').map((file) => relativeName(directory, file));
  const unrelated = files.filter((file) => file.status === 'постороннее').map((file) => relativeName(directory, file));
  const duplicateGroups = [...new Set(files.filter((file) => file.duplicateOf).map((file) => file.duplicateOf))]
    .map((original) => {
      const members = files.filter((file) => file.path === original || file.duplicateOf === original);
      return {
        files: members.map((file) => relativeName(directory, file)),
        extraBytes: members.filter((file) => file.duplicateOf).reduce((sum, file) => sum + file.size, 0),
      };
    });
  const report = { command: 'files', summary: { ...summary, duplicates: duplicateCount, groups: groupCount }, manual, unrelated, duplicateGroups };
  const text = [
    'Результат разбора документов', `Файлов найдено: ${summary.total}`,
    `Табличных документов: ${summary.tables}, текстовых: ${summary.texts}, непарсимых: ${summary.unparsed}`,
    `Документов: ${summary.documents}, требуют ручного разбора: ${summary.manual}, посторонних: ${summary.unrelated}`,
    '', `Требуют ручного разбора (${manual.length})`,
    'Программа эти файлы не прочитала, содержимое придётся посмотреть человеку.',
    ...manual.map((name) => `  ${name}`), '', `Посторонние файлы — кандидаты на удаление (${unrelated.length})`,
    ...unrelated.map((name) => `  ${name}`), '', `Дубликатов найдено: ${duplicateCount} в ${groupCount} группах`,
    'Файлы не изменены. Решение о сохранении и удалении принимает человек.',
    ...duplicateGroups.flatMap((group, index) => [`Группа ${index + 1}, лишний размер: ${group.extraBytes} байт`, ...group.files.map((name) => `  ${name}`)]),
  ].join('\n');
  return { report, text };
};

export const contactReport = (data) => {
  const summary = { exports: data.sources.length, records: data.totalRecords, uniqueContacts: data.contacts.length,
    rejectedValues: data.invalidValues.length, discardedRecords: data.discardedRecords };
  const report = { command: 'contacts', summary, sources: data.sources, unknownColumns: data.unknownColumns, invalidValues: data.invalidValues };
  const text = [
    'Результат очистки контактов',
    `Из ${summary.exports} выгрузок прочитано ${summary.records} записей, после склейки осталось ${summary.uniqueContacts} контактов.`,
    `Уникальных контактов: ${summary.uniqueContacts}`,
    ...data.sources.map((source) => `  ${source.name}: записей ${source.records}`),
    `Отбраковано значений: ${summary.rejectedValues}, записей без телефона и почты: ${summary.discardedRecords}`,
    'Колонки без соответствия:', ...data.unknownColumns.map(({ column, source }) => `  ${column} (${source})`),
    'Отбракованные значения:', ...data.invalidValues.map(({ field, source, value }) => `  ${source}: ${field} — ${value}`),
  ].join('\n');
  return { report, text };
};

export const writeReports = (out, { report, text }) => {
  fs.mkdirSync(out, { recursive: true });
  const textPath = path.join(out, 'report.txt');
  const jsonPath = path.join(out, 'report.json');
  fs.writeFileSync(textPath, `${text}\n`, 'utf8');
  fs.writeFileSync(jsonPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
  console.log(`Отчёт: ${textPath}`);
  console.log(`Отчёт для программ: ${jsonPath}`);
};
