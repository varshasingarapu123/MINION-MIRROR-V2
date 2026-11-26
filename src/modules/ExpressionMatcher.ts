import { getValidMemes } from './MemeValidator';
import type {
  ExpressionCategory,
  ExpressionClassification,
  MinionCharacterName,
  MinionMeme,
  MinionMovieTitle,
} from '../types/minion';

const MAX_RECENT_HISTORY = 24;

// Map classifier & secondary expression labels smoothly to our 34 canonical meme database expressions
const EXPRESSION_ALIASES: Record<string, string[]> = {
  'happy': ['happy', 'smiling', 'affectionate', 'relieved'],
  'laughing': ['laughing', 'playful', 'happy'],
  'grinning': ['smiling', 'happy', 'proud'],
  'smiling': ['smiling', 'happy', 'affectionate', 'relieved'],
  'excited': ['extremely excited', 'happy', 'surprised'],
  'extremely excited': ['extremely excited', 'surprised', 'happy'],
  'smirking': ['mischievous', 'sarcastic', 'playful'],
  'goofy': ['playful', 'mischievous', 'laughing'],
  'mischievous': ['mischievous', 'playful', 'sarcastic'],
  'mischievous smile': ['mischievous', 'playful', 'sarcastic'],
  'playful': ['playful', 'mischievous', 'laughing'],
  'proud': ['proud', 'happy', 'determined'],
  'affectionate': ['affectionate', 'smiling', 'happy'],
  'relieved': ['relieved', 'smiling', 'neutral'],
  'sad': ['sad', 'disappointed', 'crying'],
  'crying': ['crying', 'sad', 'disappointed'],
  'disappointed': ['disappointed', 'sad', 'unimpressed'],
  'near tears': ['crying', 'sad', 'disappointed'],
  'jaw dropped': ['shocked', 'surprised', 'scared'],
  'shocked': ['shocked', 'surprised', 'scared'],
  'surprised': ['surprised', 'shocked', 'curious'],
  'wide-eyed surprise': ['surprised', 'shocked', 'curious'],
  'scared': ['scared', 'nervous', 'shocked'],
  'furious': ['angry', 'frustrated', 'jealous'],
  'angry': ['angry', 'frustrated', 'determined'],
  'frustrated': ['frustrated', 'angry', 'disappointed'],
  'disgusted': ['disgusted', 'unimpressed', 'angry'],
  'annoyed': ['frustrated', 'unimpressed', 'sarcastic'],
  'determined': ['determined', 'concentrating', 'angry'],
  'jealous': ['jealous', 'suspicious', 'angry'],
  'skeptical': ['suspicious', 'puzzled', 'sarcastic'],
  'suspicious': ['suspicious', 'jealous', 'confused'],
  'puzzled': ['puzzled', 'confused', 'curious'],
  'confused': ['confused', 'puzzled', 'curious'],
  'sarcastic': ['sarcastic', 'unimpressed', 'mischievous'],
  'awkward': ['awkward', 'embarrassed', 'nervous'],
  'embarrassed': ['embarrassed', 'awkward', 'nervous'],
  'nervous': ['nervous', 'scared', 'awkward'],
  'sleepy': ['sleepy', 'exhausted', 'bored'],
  'tired': ['exhausted', 'sleepy', 'bored'],
  'exhausted': ['exhausted', 'sleepy', 'bored'],
  'bored': ['bored', 'unimpressed', 'sleepy'],
  'unimpressed': ['unimpressed', 'bored', 'sarcastic'],
  'neutral': ['neutral', 'relieved', 'bored'],
  'blank expression': ['neutral', 'bored', 'unimpressed'],
  'winking': ['playful', 'mischievous', 'proud'],
  'curious': ['curious', 'puzzled', 'confused'],
  'concentrating': ['concentrating', 'determined', 'puzzled'],
};

export class ExpressionMatcher {
  private recentMemeIds: string[] = [];
  private seenMemeIds: Set<string> = new Set();
  private lastCharacter?: MinionCharacterName;
  private lastMovie?: MinionMovieTitle;

  public resetHistory(): void {
    this.recentMemeIds = [];
    this.seenMemeIds.clear();
    this.lastCharacter = undefined;
    this.lastMovie = undefined;
  }

  public matchFromClassification(
    classification: ExpressionClassification,
    excludeId?: string
  ): MinionMeme {
    // Only explicit Mystery/Surprise mode triggers random wildcards;
    // low-confidence / unclear frames match calmly to Neutral rather than jumping to random memes.
    if (classification.isMysteryMode || classification.primaryExpression === 'Mystery Minion') {
      return this.matchMystery(excludeId);
    }

    if (classification.isUnclear || classification.primaryExpression === 'Unclear Expression') {
      return this.matchExpression({
        specificExpression: 'Neutral',
        secondaryExpression: 'Curious',
        category: 'Boredom & Tiredness',
        excludeId,
      });
    }

    return this.matchExpression({
      specificExpression: classification.primaryExpression,
      secondaryExpression: classification.secondaryExpression,
      compoundLabel: classification.compoundLabel,
      category: classification.category,
      excludeId,
    });
  }

  /**
   * Diversity-aware matching algorithm prioritizing:
   * 1. Exact expression match
   * 2. Secondary expression / compound match
   * 3. Different character from previous match
   * 4. Different movie from previous match
   * 5. Previously unseen meme
   */
  public matchExpression(options: {
    specificExpression: string;
    secondaryExpression?: string;
    compoundLabel?: string;
    category: ExpressionCategory;
    excludeId?: string;
  }): MinionMeme {
    const validMemes = getValidMemes();
    const { specificExpression, secondaryExpression, compoundLabel, category, excludeId } =
      options;

    const targetLower = specificExpression.toLowerCase();
    const targetAliases = EXPRESSION_ALIASES[targetLower] || [targetLower];
    const secondaryLower = secondaryExpression?.toLowerCase();
    const secondaryAliases = secondaryLower
      ? EXPRESSION_ALIASES[secondaryLower] || [secondaryLower]
      : [];
    const compoundLower = compoundLabel?.toLowerCase();

    const pool = validMemes.filter((m) => m.id !== excludeId);
    const activePool = pool.length > 0 ? pool : validMemes;

    // Reset seen pool if every valid meme has already been visited
    if (activePool.every((m) => this.seenMemeIds.has(m.id))) {
      this.seenMemeIds.clear();
    }

    let bestScore = -Infinity;
    let topCandidates: MinionMeme[] = [];

    for (const meme of activePool) {
      let score = 0;
      const mExpr = meme.specificExpression.toLowerCase();
      const mSec = meme.secondaryExpression?.toLowerCase();

      // Priority 1: Exact expression match (strictly outranks alias + secondary combinations)
      if (mExpr === targetLower || mExpr === targetAliases[0]) {
        score += 1400;
      } else if (targetAliases.includes(mExpr)) {
        score += 720;
      }

      // Priority 2: Secondary expression or compound match
      if (secondaryLower && (mExpr === secondaryLower || mSec === secondaryLower || secondaryAliases.includes(mExpr))) {
        score += 300;
      } else if (mSec && targetAliases.includes(mSec)) {
        score += 240;
      }
      if (
        compoundLower &&
        meme.compoundTags.some((tag) => tag.toLowerCase() === compoundLower)
      ) {
        score += 200;
      }

      // Category coherence bonus
      if (meme.category === category) {
        score += 140;
      }

      // Priority 3: Different character than last matched
      if (!this.lastCharacter || meme.character !== this.lastCharacter) {
        score += 95;
      }

      // Priority 4: Different movie than last matched
      if (!this.lastMovie || meme.movie !== this.lastMovie) {
        score += 75;
      }

      // Priority 5: Previously unseen meme (and penalize recent repeats)
      if (!this.seenMemeIds.has(meme.id)) {
        score += 220;
      } else if (this.recentMemeIds.includes(meme.id)) {
        score -= 260;
      }

      if (score > bestScore) {
        bestScore = score;
        topCandidates = [meme];
      } else if (score >= bestScore - 35) {
        // Keep close top-tier ties within small diversity tolerance for randomness
        topCandidates.push(meme);
      }
    }

    const chosen = this.pickRandom(topCandidates.length > 0 ? topCandidates : activePool);
    this.recordShown(chosen);
    return chosen;
  }

  public matchMystery(excludeId?: string): MinionMeme {
    return this.getRandomMeme(excludeId);
  }

  public getRandomMeme(excludeId?: string): MinionMeme {
    const validMemes = getValidMemes();
    const pool = validMemes.filter((m) => m.id !== excludeId);
    const activePool = pool.length > 0 ? pool : validMemes;

    if (activePool.every((m) => this.seenMemeIds.has(m.id))) {
      this.seenMemeIds.clear();
    }

    // Apply diversity filters (different character, different movie, unseen)
    const diverse = activePool.filter(
      (m) =>
        !this.seenMemeIds.has(m.id) &&
        m.character !== this.lastCharacter &&
        m.movie !== this.lastMovie
    );
    const unseen = activePool.filter((m) => !this.seenMemeIds.has(m.id));
    const nonRecent = activePool.filter((m) => !this.recentMemeIds.includes(m.id));

    const candidates =
      diverse.length > 0
        ? diverse
        : unseen.length > 0
        ? unseen
        : nonRecent.length > 0
        ? nonRecent
        : activePool;

    const chosen = this.pickRandom(candidates);
    this.recordShown(chosen);
    return chosen;
  }

  private pickRandom(list: MinionMeme[]): MinionMeme {
    return list[Math.floor(Math.random() * list.length)];
  }

  private recordShown(meme: MinionMeme): void {
    this.seenMemeIds.add(meme.id);
    this.lastCharacter = meme.character;
    this.lastMovie = meme.movie;
    this.recentMemeIds.push(meme.id);
    if (this.recentMemeIds.length > MAX_RECENT_HISTORY) {
      this.recentMemeIds.shift();
    }
  }
}

export const sharedExpressionMatcher = new ExpressionMatcher();
