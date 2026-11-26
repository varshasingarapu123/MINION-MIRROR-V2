import rawMemes from '../data/memes.json';
import type {
  MemeValidationIssue,
  MemeValidationReport,
  MinionCharacterName,
  MinionMeme,
  MinionMovieTitle,
} from '../types/minion';

export const ALL_MOVIES: MinionMovieTitle[] = [
  'Despicable Me (2010)',
  'Despicable Me 2 (2013)',
  'Despicable Me 3 (2017)',
  'Minions (2015)',
  'Minions: The Rise of Gru (2022)',
  'Despicable Me 4 (2024)',
];

export const ALL_CHARACTERS: MinionCharacterName[] = [
  'Bob',
  'Kevin',
  'Stuart',
  'Otto',
  'Dave',
  'Jerry',
  'Tim',
  'Phil',
  'Carl',
  'Jorge',
  'Mel',
];

export const ALL_EXPRESSIONS: string[] = [
  'Happy',
  'Laughing',
  'Extremely excited',
  'Smiling',
  'Sad',
  'Crying',
  'Disappointed',
  'Shocked',
  'Surprised',
  'Confused',
  'Puzzled',
  'Angry',
  'Frustrated',
  'Disgusted',
  'Suspicious',
  'Sarcastic',
  'Awkward',
  'Embarrassed',
  'Nervous',
  'Scared',
  'Bored',
  'Sleepy',
  'Exhausted',
  'Unimpressed',
  'Curious',
  'Mischievous',
  'Proud',
  'Relieved',
  'Jealous',
  'Playful',
  'Determined',
  'Concentrating',
  'Affectionate',
  'Neutral',
];

const VALID_MOVIE_SET = new Set<string>(ALL_MOVIES);
const VALID_CHAR_SET = new Set<string>(ALL_CHARACTERS);

const structurallyValidMemes: MinionMeme[] = [];
const structuralIssues: MemeValidationIssue[] = [];
const duplicateIds: string[] = [];
const duplicateImages: string[] = [];

const seenIds = new Set<string>();
const seenImages = new Set<string>();

const entries = rawMemes as MinionMeme[];

for (const entry of entries) {
  const problems: string[] = [];

  if (!entry.id || typeof entry.id !== 'string') {
    problems.push('Missing meme ID');
  } else if (seenIds.has(entry.id)) {
    duplicateIds.push(entry.id);
    problems.push(`Duplicate meme ID: ${entry.id}`);
  } else {
    seenIds.add(entry.id);
  }

  if (!entry.imageUrl || typeof entry.imageUrl !== 'string') {
    problems.push('Missing imageUrl');
  } else if (entry.imageUrl.includes('illu-') || entry.assetType !== 'movie-still') {
    problems.push(`Non-existing or generated asset excluded: ${entry.imageUrl}`);
  } else if (!entry.imageUrl.startsWith('/memes/') && !entry.imageUrl.startsWith('https://')) {
    problems.push(`Invalid image reference: ${entry.imageUrl}`);
  } else if (seenImages.has(entry.imageUrl)) {
    duplicateImages.push(entry.imageUrl);
    problems.push(`Duplicate image asset: ${entry.imageUrl}`);
  } else {
    seenImages.add(entry.imageUrl);
  }

  if (!entry.specificExpression || !entry.category || !Array.isArray(entry.vaultTags) || entry.vaultTags.length === 0) {
    problems.push('Missing expression tags or category');
  }

  if (!entry.character || !VALID_CHAR_SET.has(entry.character)) {
    problems.push(`Invalid character metadata: ${String(entry.character)}`);
  }

  if (!entry.movie || !VALID_MOVIE_SET.has(entry.movie)) {
    problems.push(`Invalid movie metadata: ${String(entry.movie)}`);
  }

  if (!entry.sourceAttribution || !entry.usagePermission) {
    problems.push('Missing source attribution or usage permission');
  }

  if (problems.length > 0) {
    structuralIssues.push({
      memeId: entry.id || 'UNKNOWN',
      reason: problems.join('; '),
    });
  } else {
    structurallyValidMemes.push(entry);
  }
}

const brokenImageUrls = new Set<string>();
let verificationStarted = false;
let verificationStatus: 'pending' | 'complete' = 'pending';
const listeners = new Set<() => void>();

function notifyListeners(): void {
  listeners.forEach((fn) => fn());
}

export function subscribeMemeValidation(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function reportBrokenMemeImage(imageUrl: string): void {
  if (!imageUrl || brokenImageUrls.has(imageUrl)) return;
  brokenImageUrls.add(imageUrl);
  notifyListeners();
}

export function getValidMemes(): MinionMeme[] {
  if (brokenImageUrls.size === 0) return structurallyValidMemes;
  return structurallyValidMemes.filter((m) => !brokenImageUrls.has(m.imageUrl));
}

export function getValidationReport(): MemeValidationReport {
  const validMemes = getValidMemes();
  const byExpression: Record<string, number> = {};
  const byMovie: Record<string, number> = {};
  const byCharacter: Record<string, number> = {};

  for (const m of validMemes) {
    byExpression[m.specificExpression] = (byExpression[m.specificExpression] || 0) + 1;
    byMovie[m.movie] = (byMovie[m.movie] || 0) + 1;
    byCharacter[m.character] = (byCharacter[m.character] || 0) + 1;
  }

  const runtimeIssues: MemeValidationIssue[] = [...structuralIssues];
  for (const m of structurallyValidMemes) {
    if (brokenImageUrls.has(m.imageUrl)) {
      runtimeIssues.push({
        memeId: m.id,
        reason: `Missing or unloadable image asset: ${m.imageUrl}`,
      });
    }
  }

  const uniqueAssets = new Set(validMemes.map((m) => m.imageUrl)).size;

  return {
    totalEntries: entries.length,
    validCount: validMemes.length,
    uniqueImageAssets: uniqueAssets,
    missingOrInvalidCount: entries.length - validMemes.length,
    duplicateIds: [...duplicateIds],
    duplicateImages: [...duplicateImages],
    byExpression,
    byMovie,
    byCharacter,
    issues: runtimeIssues,
    assetVerificationStatus: verificationStatus,
  };
}

function checkImageLoad(url: string): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof Image === 'undefined') {
      resolve(true);
      return;
    }
    const img = new Image();
    let settled = false;
    const done = (ok: boolean) => {
      if (settled) return;
      settled = true;
      resolve(ok);
    };
    const timer = window.setTimeout(() => done(true), 8000);
    img.onload = () => {
      window.clearTimeout(timer);
      done(img.naturalWidth > 0);
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      done(false);
    };
    img.src = url;
  });
}

export function initializeMemeValidation(): MemeValidationReport {
  if (!verificationStarted && typeof window !== 'undefined') {
    verificationStarted = true;
    const urlsToVerify = [...structurallyValidMemes.map((m) => m.imageUrl)];

    // Verify all image assets in gentle batches so UI remains silky smooth
    (async () => {
      const BATCH_SIZE = 12;
      for (let i = 0; i < urlsToVerify.length; i += BATCH_SIZE) {
        const batch = urlsToVerify.slice(i, i + BATCH_SIZE);
        const results = await Promise.all(
          batch.map(async (url) => ({ url, ok: await checkImageLoad(url) }))
        );
        let changed = false;
        for (const r of results) {
          if (!r.ok && !brokenImageUrls.has(r.url)) {
            brokenImageUrls.add(r.url);
            changed = true;
          }
        }
        if (changed) notifyListeners();
      }
      verificationStatus = 'complete';
      notifyListeners();
    })();
  }

  return getValidationReport();
}
