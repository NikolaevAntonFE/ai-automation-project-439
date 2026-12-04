import { listFiles } from './directory.js';
import { classify, countFiles, printFileSummary } from './classification.js';
import { findDuplicates } from './duplicates.js';
import fs from 'node:fs';
import { parseTable } from './table.js';
import { writeCsv } from './output.js';
import { fileReport, writeReports } from './reports.js';

export default (directory, out) => {
  const { files, duplicates, groups } = findDuplicates(listFiles(directory).map(classify));
  const summary = countFiles(files);
  printFileSummary(summary);
  console.log(`Дубликатов найдено: ${duplicates} в ${groups} группах`);
  const rows = files.map((file) => {
    const table = file.type === 'табличный документ' && file.status === 'документ'
      ? parseTable(fs.readFileSync(file.path, 'utf8'), file.extension) : null;
    return [file.path, file.name, file.type, file.size, file.hash, file.status, file.duplicateOf,
      table?.rows.length ?? '', table?.columns.join('; ') ?? ''];
  });
  const registryPath = writeCsv(out, 'registry.csv',
    ['путь', 'имя', 'тип', 'размер', 'хеш', 'статус', 'основная копия', 'строк', 'колонки'], rows);
  console.log(`Реестр: ${registryPath}`);
  writeReports(out, fileReport(directory, files, summary, duplicates, groups));
  return files;
};
