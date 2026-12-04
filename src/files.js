import { listFiles } from './directory.js';
import { classify, countFiles, printFileSummary } from './classification.js';
import { findDuplicates } from './duplicates.js';

export default (directory, _out) => {
  const { files, duplicates, groups } = findDuplicates(listFiles(directory).map(classify));
  printFileSummary(countFiles(files));
  console.log(`Дубликатов найдено: ${duplicates} в ${groups} группах`);
  return files;
};
