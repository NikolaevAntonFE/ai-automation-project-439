const tableExtensions = ['.csv', '.json'];
const textExtensions = ['', '.txt', '.md'];
const allowedExtensions = [...tableExtensions, '.txt', '.md', '.pdf', '.jpg', '.jpeg', '.xlsx'];
const systemNames = ['.DS_Store', 'Thumbs.db', 'desktop.ini'];

export const classify = (file) => {
  const type = tableExtensions.includes(file.extension) ? 'табличный документ'
    : textExtensions.includes(file.extension) ? 'текстовый документ' : 'непарсимый';
  let status = 'документ';
  if (systemNames.includes(file.name) || file.size === 0
    || (file.extension !== '' && !allowedExtensions.includes(file.extension))) status = 'постороннее';
  else if (type === 'непарсимый') status = 'требует ручного разбора';
  return { ...file, type, status };
};

export const countFiles = (files) => {
  const count = (key, value) => files.filter((file) => file[key] === value).length;
  return {
    total: files.length,
    tables: count('type', 'табличный документ'),
    texts: count('type', 'текстовый документ'),
    unparsed: count('type', 'непарсимый'),
    documents: count('status', 'документ'),
    manual: count('status', 'требует ручного разбора'),
    unrelated: count('status', 'постороннее'),
  };
};

export const printFileSummary = (summary) => {
  console.log(`Файлов найдено: ${summary.total}`);
  console.log(`Табличных документов: ${summary.tables}, текстовых: ${summary.texts}, непарсимых: ${summary.unparsed}`);
  console.log(`Документов: ${summary.documents}, требуют ручного разбора: ${summary.manual}, посторонних: ${summary.unrelated}`);
};
