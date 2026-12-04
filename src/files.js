import { listFiles } from './directory.js';
import { classify, countFiles, printFileSummary } from './classification.js';

export default (directory, _out) => {
  const files = listFiles(directory).map(classify);
  printFileSummary(countFiles(files));
  return files;
};
