import files from './src/files.js';
import contacts from './src/contacts.js';

export const run = ({ command, directory, out }) => {
  if (command === 'files') return files(directory, out);
  if (command === 'contacts') return contacts(directory, out);
  throw new Error(`Неизвестная команда: ${command}`);
};
