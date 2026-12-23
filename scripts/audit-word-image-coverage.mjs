import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const vocabularyPath = resolve(root, 'artifacts/english-exam-study/src/data/cet-vocabulary.json');
const visualsPath = resolve(root, 'artifacts/english-exam-study/src/lib/memory-visuals.tsx');

const vocabularyData = JSON.parse(await readFile(vocabularyPath, 'utf8'));
const visualSource = await readFile(visualsPath, 'utf8');
const words = vocabularyData.words;

if (!Array.isArray(words) || words.length === 0) {
  throw new Error('CET vocabulary data is missing the words array.');
}

function extractPairs(source, declaration, endDeclaration) {
  const start = source.indexOf(declaration);
  const end = source.indexOf(endDeclaration, start);
  if (start < 0 || end <= start) throw new Error(`Cannot locate visual manifest: ${declaration}`);
  const block = source.slice(start, end);
  return [...block.matchAll(/\\['([a-z-]+)',\\s*'([^']+)'\\]/g)]
    .map((match) => [match[1], match[2]]);
}

function extractRecordKeys(source, declaration, endDeclaration) {
  const start = source.indexOf(declaration);
  const end = source.indexOf(endDeclaration, start);
  if (start < 0 || end <= start) throw new Error(`Cannot locate asset record: ${declaration}`);
  const block = source.slice(start, end);
  return [...block.matchAll(/^\\s{2}([a-z][a-z-]*):\\s*\\{/gm)].map((match) => match[1]);
}

const atlasPairs = extractPairs(visualSource, 'const curatedAtlasSenses', 'const wordAtlasIllustrations');
const photoKeys = new Set(extractRecordKeys(visualSource, 'const memoryPhotos', 'Every vocabulary item gets'));
const atlasMap = new Map(atlasPairs);
const normalize = (value) => String(value ?? '').replace(/[，,、；;：:\\s]/g, '').toLowerCase();

const reportWords = words.map((word) => {
  const term = String(word.term ?? '').toLowerCase();
  const meaning = normalize(word.meaning);
  const atlasSense = atlasMap.get(term) ?? null;
  const atlasSenseMatches = Boolean(atlasSense && meaning && meaning.includes(normalize(atlasSense)));
  const localPhoto = photoKeys.has(term);
  const assetStatus = localPhoto
    ? 'curated-local-photo'
    : atlasSenseMatches
      ? 'sense-matched-atlas-illustration'
      : 'no-curated-static-image';
  return {
    term: word.term,
    meaning: word.meaning,
    category: word.category ?? '',
    level: word.six ? 'CET-6' : 'CET-4',
    assetStatus,
    atlasSense,
    atlasSenseMatches,
    remoteCommonsLookup: 'not-prechecked',
    userUploadedImage: 'user-specific-not-inspectable',
    localVisualFallback: 'available-via-shared-memory-visual',
  };
});

const counts = reportWords.reduce((result, word) => {
  result[word.assetStatus] = (result[word.assetStatus] ?? 0) + 1;
  return result;
}, {});
const summary = {
  generatedAt: new Date().toISOString(),
  vocabularySource: vocabularyData.source ?? 'unknown',
  totalWords: reportWords.length,
  cet4Words: reportWords.filter((word) => word.level === 'CET-4').length,
  cet6Words: reportWords.filter((word) => word.level === 'CET-6').length,
  staticAssetCounts: counts,
  remoteCommonsLookup: {
    status: 'not-prechecked',
    note: 'Commons images are fetched on demand in the app. No word is counted as having a remote image until a successful, sense-appropriate result is verified.',
  },
  userUploads: {
    status: 'user-specific-not-inspectable',
    note: 'User-uploaded images are stored locally per browser and are not part of the repository-wide audit.',
  },
  qualityNote: 'A matching label is a metadata check, not visual inspection of image contents. Atlas mappings still require human review.',
  words: reportWords,
};

const output = JSON.stringify(summary, null, 2);
if (process.argv.includes('--write')) {
  const outputPath = resolve(root, 'artifacts/english-exam-study/public/data/image-coverage-report.json');
  await mkdir(dirname(outputPath), { recursive: true });
  await writeFile(outputPath, output + '\\n', 'utf8');
  process.stdout.write(`Wrote ${outputPath}\\n`);
}
process.stdout.write(JSON.stringify({ totalWords: summary.totalWords, cet4Words: summary.cet4Words, cet6Words: summary.cet6Words, staticAssetCounts: summary.staticAssetCounts, outputMode: process.argv.includes('--write') ? 'written' : 'stdout' }, null, 2) + '\\n');
