import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import ts from 'typescript';

const source = await readFile(new URL('../../artifacts/english-exam-study/src/lib/data-validation.ts', import.meta.url), 'utf8');
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
}).outputText;
const { isSavedDataShape, parseBackupPayload } = await import('data:text/javascript;base64,' + Buffer.from(compiled).toString('base64'));

const vocabularyItem = (overrides = {}) => ({
  id: 'seed-apple', term: 'apple', meaningZh: '苹果', partOfSpeech: 'noun',
  example: 'An apple.', exampleZh: '一个苹果。', isCustom: false, category: 'word',
  ...overrides,
});
const validData = (overrides = {}) => ({
  vocabulary: [vocabularyItem()], mistakes: [], logs: [], exams: [], deletedSeedIds: [],
  ...overrides,
});
const backup = data => ({ app: 'english-study-site', version: 1, exportedAt: '2026-12-23T00:00:00.000Z', data });

test('accepts a valid saved data object', () => {
  assert.equal(isSavedDataShape(validData()), true);
});

test('rejects JSON objects with missing required sections', () => {
  assert.equal(isSavedDataShape({ vocabulary: [], mistakes: [] }), false);
});

test('rejects malformed vocabulary, mistake, log and exam entries', () => {
  assert.equal(isSavedDataShape(validData({ vocabulary: [{ id: 'x' }] })), false);
  assert.equal(isSavedDataShape(validData({ mistakes: [{ itemId: 'x', wrongCount: 'bad' }] })), false);
  assert.equal(isSavedDataShape(validData({ logs: [{ date: 'today', reviewed: 'many' }] })), false);
  assert.equal(isSavedDataShape(validData({ exams: [{ date: 'today', score: NaN }] })), false);
});

test('accepts a well-formed backup envelope', () => {
  assert.deepEqual(parseBackupPayload(backup(validData())).vocabulary[0].term, 'apple');
});

test('rejects unsupported backup versions and foreign app identifiers', () => {
  assert.throws(() => parseBackupPayload({ ...backup(validData()), version: 999 }), /版本不受支持/);
  assert.throws(() => parseBackupPayload({ ...backup(validData()), app: 'other-app' }), /版本不受支持/);
});

test('rejects duplicate vocabulary identifiers before import', () => {
  const data = validData({ vocabulary: [vocabularyItem(), vocabularyItem({ term: 'pear' })] });
  assert.throws(() => parseBackupPayload(backup(data)), /重复词条编号/);
});

test('rejects SVG and other unsupported data URL image formats', () => {
  const data = validData({ vocabulary: [vocabularyItem({ memoryImage: 'data:image/svg+xml;base64,PHN2Zz4=' })] });
  assert.throws(() => parseBackupPayload(backup(data)), /不支持的图片格式/);
});

test('rejects excessively large embedded images', () => {
  const hugeImage = 'data:image/png;base64,' + 'A'.repeat(18_000_001);
  const data = validData({ vocabulary: [vocabularyItem({ memoryImage: hugeImage })] });
  assert.throws(() => parseBackupPayload(backup(data)), /图片过大/);
});

test('accepts supported PNG images in portable backups', () => {
  const data = validData({ vocabulary: [vocabularyItem({ memoryImage: 'data:image/png;base64,aGVsbG8=' })] });
  assert.equal(parseBackupPayload(backup(data)).vocabulary[0].memoryImage, 'data:image/png;base64,aGVsbG8=');
});
