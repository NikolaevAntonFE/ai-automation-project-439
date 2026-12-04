import { listFiles } from './directory.js';

export default (directory, _out) => {
  const files = listFiles(directory);
  console.log(`Файлов найдено: ${files.length}`);
  return files;
};
