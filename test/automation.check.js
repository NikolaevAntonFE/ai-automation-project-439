import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { parseTable } from '../src/table.js';
import { cleanValue, normalizePhone, normalizeEmail, normalizeName, normalizeContacts } from '../src/normalization.js';
import { mergeContacts } from '../src/contact-merge.js';
import { classify } from '../src/classification.js';
import { listFiles } from '../src/directory.js';
import { findDuplicates } from '../src/duplicates.js';
import { readContacts } from '../src/contact-reader.js';

const workspace = (t) => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'file-automation-test-'));
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  return directory;
};
const projectRoot = fileURLToPath(new URL('../', import.meta.url));
const trainingDirectory = path.join(projectRoot, 'company-files');
const execute = (command, directory, out) => spawnSync(process.execPath,
  [path.join(projectRoot, 'bin/file-automation.js'), command, directory, '--out', out],
  { encoding: 'utf8', cwd: projectRoot });

test('CSV supports BOM, semicolons, quoted commas and shorter records', () => {
  const table = parseTable('\uFEFFИмя;Телефон\n"Иван, Петров";123\nАня\n', '.csv');
  assert.deepEqual(table, { columns: ['Имя', 'Телефон'], rows: [['Иван, Петров', '123'], ['Аня']] });
});
test('JSON derives columns from first object and empty JSON array is valid', () => {
  assert.deepEqual(parseTable('[{"name":"Anna","phone":"123"},{"name":"Bob"}]', '.json'),
    { columns: ['name', 'phone'], rows: [['Anna', '123'], ['Bob', '']] });
  assert.deepEqual(parseTable('[]', '.json'), { columns: [], rows: [] });
});
test('all supported Russian phone forms become the same number', () => {
  for (const phone of ['8-921-555-14-95', '+7 (921) 555-14-95', '89215551495', '9215551495']) {
    assert.equal(normalizePhone(phone), '79215551495');
  }
  assert.equal(normalizePhone('12345'), '');
});
test('email requires exactly one separator and two nonempty parts', () => {
  assert.equal(normalizeEmail(' USER@EXAMPLE.COM '), 'user@example.com');
  for (const email of ['wrong', '@example.com', 'x@', 'a@b@c']) assert.equal(normalizeEmail(email), '');
});
test('names and placeholders are normalized without fake values', () => {
  assert.equal(normalizeName('  ИВАН   пЕТРОВ  '), 'Иван Петров');
  for (const value of ['', '-', '—', 'N/A', 'NULL', null]) assert.equal(cleanValue(value), '');
});
test('invalid phone and email count separately, placeholders do not', () => {
  const result = normalizeContacts([
    { name: '-', phone: 'не указан', email: 'broken', source: 'a.csv' },
    { name: '', phone: 'NULL', email: '-', source: 'b.csv' },
  ]);
  assert.equal(result.invalidValues.length, 2);
  assert.equal(result.contacts[0].phone, '');
  assert.equal(result.contacts[0].email, '');
});
test('merge fills gaps, keeps first nonempty value and unique source order', () => {
  const records = [
    { name: 'First', phone: '71234567890', email: '', source: 'a.csv' },
    { name: 'Later', phone: '71234567890', email: 'a@b', source: 'b.csv' },
    { name: '', phone: '71234567890', email: 'x@y', source: 'a.csv' },
    { name: 'Email Only', phone: '', email: 'a@b', source: 'c.csv' },
    { name: 'No Contact', phone: '', email: '', source: 'c.csv' },
  ];
  const result = mergeContacts(records);
  assert.equal(result.contacts.length, 2);
  assert.equal(result.discardedRecords, 1);
  assert.deepEqual(result.contacts[0], { name: 'First', phone: '71234567890', email: 'a@b', sources: ['a.csv', 'b.csv'] });
});
test('system and empty files have unrelated status, scans need manual review', () => {
  assert.equal(classify({ name: '.DS_Store', extension: '', size: 20 }).status, 'постороннее');
  assert.equal(classify({ name: 'empty.csv', extension: '.csv', size: 0 }).status, 'постороннее');
  assert.equal(classify({ name: 'scan.jpg', extension: '.jpg', size: 20 }).status, 'требует ручного разбора');
});
test('recursive traversal returns actual paths at arbitrary depth', (t) => {
  const directory = workspace(t);
  fs.mkdirSync(path.join(directory, 'Архив', 'Ещё'), { recursive: true });
  fs.writeFileSync(path.join(directory, 'Архив', 'Ещё', 'file.CSV'), 'a,b\n1,2');
  const files = listFiles(directory);
  assert.equal(files.length, 1);
  assert.equal(files[0].extension, '.csv');
  assert.equal(fs.readFileSync(files[0].path, 'utf8'), 'a,b\n1,2');
});
test('duplicates use sorted original paths, match names and content across folders', (t) => {
  const directory = workspace(t);
  fs.mkdirSync(path.join(directory, 'nested'));
  fs.writeFileSync(path.join(directory, 'doc.csv'), 'a,b\n1,2');
  fs.writeFileSync(path.join(directory, 'doc (1).csv'), 'a,b\n1,3');
  fs.writeFileSync(path.join(directory, 'nested', 'Копия DOC.CSV'), 'a,b\n1,2');
  const result = findDuplicates(listFiles(directory).reverse());
  assert.equal(result.duplicates, 2);
  assert.equal(result.groups, 1);
  const original = result.files.find((file) => file.duplicateOf === '');
  assert.equal(original.name, 'doc (1).csv');
  assert.ok(result.files.filter((file) => file.duplicateOf).every((file) => file.duplicateOf === original.path));
});
test('contact export discovery uses headers, not filenames, and reports unknown fields', (t) => {
  const directory = workspace(t);
  fs.writeFileSync(path.join(directory, 'surprise.csv'), ' NAME ,EMAIL,Job\nAnna,anna@example.com,Tester\n');
  fs.writeFileSync(path.join(directory, 'kontakty.csv'), 'Date,Amount\n2025,123\n');
  const data = readContacts(directory);
  assert.equal(data.sources.length, 1);
  assert.equal(data.contacts[0].email, 'anna@example.com');
  assert.deepEqual(data.unknownColumns, [{ column: 'Job', source: 'surprise.csv' }]);
});
test('empty folder creates header-only CSV and nonempty reports for both commands', (t) => {
  const directory = workspace(t);
  const input = path.join(directory, 'input');
  fs.mkdirSync(input);
  for (const [command, filename] of [['files', 'registry.csv'], ['contacts', 'contacts.csv']]) {
    const out = path.join(directory, command);
    const result = execute(command, input, out);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(fs.readFileSync(path.join(out, filename), 'utf8').trim().split('\n').length, 1);
    assert.equal(JSON.parse(fs.readFileSync(path.join(out, 'report.json'), 'utf8')).command, command);
    assert.ok(fs.readFileSync(path.join(out, 'report.txt'), 'utf8').length > 0);
  }
});
test('reports contain relative nested filenames, duplicate bytes and CLI-consistent counts', (t) => {
  const directory = workspace(t);
  const input = path.join(directory, 'input');
  const out = path.join(directory, 'out');
  fs.mkdirSync(path.join(input, 'Архив'), { recursive: true });
  fs.writeFileSync(path.join(input, 'a.txt'), 'same');
  fs.writeFileSync(path.join(input, 'b.txt'), 'same');
  fs.writeFileSync(path.join(input, 'Архив', 'scan.pdf'), 'pdf');
  fs.writeFileSync(path.join(input, 'logo.png'), 'png');
  const before = listFiles(input).map((file) => [file.path, fs.readFileSync(file.path).toString('hex')]);
  const result = execute('files', input, out);
  assert.equal(result.status, 0, result.stderr);
  const report = JSON.parse(fs.readFileSync(path.join(out, 'report.json'), 'utf8'));
  assert.equal(report.summary.total, 4);
  assert.deepEqual(report.manual, ['Архив/scan.pdf']);
  assert.deepEqual(report.unrelated, ['logo.png']);
  assert.equal(report.duplicateGroups[0].extraBytes, 4);
  assert.match(result.stdout, /Файлов найдено: 4/);
  assert.deepEqual(listFiles(input).map((file) => [file.path, fs.readFileSync(file.path).toString('hex')]), before);
});
test('output inside source folder is rejected before any writing', (t) => {
  const directory = workspace(t);
  const result = execute('files', directory, path.join(directory, 'out'));
  assert.notEqual(result.status, 0);
  assert.equal(fs.existsSync(path.join(directory, 'out')), false);
});
test('missing input folder produces nonzero exit', (t) => {
  const directory = workspace(t);
  assert.notEqual(execute('files', path.join(directory, 'missing'), path.join(directory, 'out')).status, 0);
});
test('official training data matches all documented totals', { skip: !fs.existsSync(trainingDirectory) }, (t) => {
  const out = workspace(t);
  const files = execute('files', trainingDirectory, out);
  assert.equal(files.status, 0, files.stderr);
  assert.match(files.stdout, /Файлов найдено: 40/);
  assert.match(files.stdout, /Дубликатов найдено: 5 в 3 группах/);
  const contacts = execute('contacts', trainingDirectory, out);
  assert.equal(contacts.status, 0, contacts.stderr);
  assert.match(contacts.stdout, /Выгрузок прочитано: 5, записей: 155/);
  assert.match(contacts.stdout, /Уникальных контактов: 117/);
  assert.match(contacts.stdout, /Отбраковано значений: 11, записей без телефона и почты: 5/);
});
