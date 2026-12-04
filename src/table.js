import { parse } from 'csv-parse/sync';

export const parseTable = (content, extension) => {
  if (extension.toLowerCase() === '.json') {
    const records = JSON.parse(content.replace(/^\uFEFF/, ''));
    if (!Array.isArray(records)) throw new Error('Таблица JSON должна быть массивом объектов');
    const columns = records.length === 0 ? [] : Object.keys(records[0]);
    return { columns, rows: records.map((record) => columns.map((column) => record[column] ?? '')) };
  }
  const [columns = [], ...rows] = parse(content, {
    bom: true, delimiter: [',', ';'], skip_empty_lines: true, relax_column_count: true,
  });
  return { columns, rows };
};
