import files from './src/files.js';
import contacts from './src/contacts.js';
import path from 'node:path';

export const run = ({ command, directory, out }) => {
  const sourcePath = path.resolve(directory);
  const outputPath = path.resolve(out);
  if (outputPath === sourcePath || outputPath.startsWith(`${sourcePath}${path.sep}`)) {
    throw new Error('Папка результата должна находиться вне папки исходных файлов');
  }
  if (command === 'files') return files(directory, out);
  if (command === 'contacts') return contacts(directory, out);
  throw new Error(`Неизвестная команда: ${command}`);
};
