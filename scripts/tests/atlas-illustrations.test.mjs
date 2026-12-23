import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';

const visualSource = await readFile(new URL('../../artifacts/english-exam-study/src/lib/memory-visuals.tsx', import.meta.url), 'utf8');
const studySource = await readFile(new URL('../../artifacts/english-exam-study/src/pages/StudyPages.tsx', import.meta.url), 'utf8');
const vocabulary = JSON.parse(await readFile(new URL('../../artifacts/english-exam-study/src/data/cet-vocabulary.json', import.meta.url), 'utf8'));
const blockStart = visualSource.indexOf('const curatedAtlasSenses');
const blockEnd = visualSource.indexOf('const wordAtlasIllustrations', blockStart);
assert.ok(blockStart >= 0 && blockEnd > blockStart, 'curated illustration manifest must exist');
const manifestBlock = visualSource.slice(blockStart, blockEnd);
const entries = [...manifestBlock.matchAll(/\['([a-z-]+)',\s*'([^']+)'\]/g)].map((match) => ({ term: match[1], sense: match[2] }));
const normalize = (value) => String(value).replace(/[，,、；;：:\s]/g, '').toLowerCase();

test('curated illustration manifest has unique, well-formed word and sense pairs', () => {
  assert.ok(entries.length >= 100, 'unexpectedly small curated illustration manifest');
  const terms = entries.map((entry) => entry.term);
  assert.equal(new Set(terms).size, terms.length, 'duplicate illustration terms are not allowed');
  for (const entry of entries) {
    assert.match(entry.term, /^[a-z]+(?:-[a-z]+)*$/);
    assert.ok(entry.sense.trim().length > 0);
  }
});

test('CET vocabulary senses do not conflict with curated illustration labels', () => {
  const cetWords = new Map(vocabulary.words.map((word) => [word.term.toLowerCase(), word]));
  const mismatches = entries.flatMap(({ term, sense }) => {
    const word = cetWords.get(term);
    if (!word) return [];
    const meaning = normalize(word.meaning);
    const label = normalize(sense);
    return meaning.includes(label) ? [] : [{ term, sense, cetMeaning: word.meaning }];
  });
  assert.deepEqual(mismatches, [], 'review mismatched illustration senses before adding them');
});

test('Word Atlas attribution and fixed asset/source URL patterns remain present', () => {
  assert.ok(visualSource.includes('url: \`https://0xlei.tech/words/atlas/img/\${id}.webp\`'));
  assert.ok(visualSource.includes('sourceUrl: \`https://github.com/designfuchen/word-atlas/blob/main/public/atlas/img/\${id}.webp\`'));
  assert.ok(visualSource.includes("author: 'Word Atlas contributors'"));
  assert.ok(visualSource.includes("license: 'CC BY 4.0'"));
});

test('user-uploaded images are supported by the shared visual component and take priority', () => {
  assert.match(visualSource, /memoryImage\?: string/);
  assert.match(visualSource, /activeUploadedPhoto \|\| curatedPhoto \|\|/);
  assert.match(visualSource, /kind === 'user'/);
  assert.match(visualSource, /setFailedUserImageUrl\(photo\.url\)/);
  assert.match(visualSource, /我的专属图片 · 本地保存/);
});

test('all study-card and image-choice views use the shared image fallback component', () => {
  assert.match(studySource, /const visual=<MemoryVisual item=\{card\}\/>/);
  assert.match(studySource, /<MemoryVisual item=\{item\} compact\/>/);
  assert.doesNotMatch(studySource, /<img src=\{(?:card|item)\.memoryImage\}/);
});

test('illustration sense matching is conservative and never accepts reverse substring matches', () => {
  assert.match(visualSource, /return Boolean\(meaning && sense && meaning\.includes\(sense\)\)/);
  assert.doesNotMatch(visualSource, /sense\.includes\(meaning\)/);
});


test('every CET vocabulary row includes a local visual fallback without launching mass photo searches', () => {
  assert.ok(studySource.includes(`<MemoryVisual item={{term:word.term,meaningZh:word.meaning,imageCategory:word.category,category:'word'}} compact allowPhotoLookup={false}/>`), 'CET rows must render the shared visual with local-only fallback');
  assert.match(visualSource, /allowPhotoLookup = true/);
  assert.match(visualSource, /allowPhotoLookup && !activeUploadedPhoto/);
});

test('image coverage audit accounts for every CET vocabulary entry without treating unverified remote lookups as images', () => {
  const output = execFileSync(process.execPath, [new URL('../audit-word-image-coverage.mjs', import.meta.url).pathname], { encoding: 'utf8' });
  const report = JSON.parse(output);
  assert.equal(report.totalWords, 5276);
  assert.equal(report.cet4Words + report.cet6Words, 5276);
  assert.equal(Object.values(report.staticAssetCounts).reduce((sum, count) => sum + count, 0), 5276);
  assert.equal(report.outputMode, 'stdout');
});
