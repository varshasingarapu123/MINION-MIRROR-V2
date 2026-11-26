export type ExpressionCategory =
  | 'Happiness'
  | 'Sadness'
  | 'Surprise'
  | 'Anger'
  | 'Confusion'
  | 'Awkwardness'
  | 'Boredom & Tiredness'
  | 'Other';

export type VaultFilterCategory =
  | 'All'
  | 'Happy'
  | 'Sad'
  | 'Shocked'
  | 'Angry'
  | 'Confused'
  | 'Awkward'
  | 'Sleepy'
  | 'Suspicious'
  | 'Mischievous'
  | 'Random';

export type MinionCharacterName =
  | 'Bob'
  | 'Kevin'
  | 'Stuart'
  | 'Otto'
  | 'Dave'
  | 'Jerry'
  | 'Tim'
  | 'Phil'
  | 'Carl'
  | 'Jorge'
  | 'Mel'
  | 'Mark';

export type MinionMovieTitle =
  | 'Despicable Me (2010)'
  | 'Despicable Me 2 (2013)'
  | 'Despicable Me 3 (2017)'
  | 'Minions (2015)'
  | 'Minions: The Rise of Gru (2022)'
  | 'Despicable Me 4 (2024)'
  | 'Minions & Monsters (2026)';

export type MinionMoodVisual =
  | 'joy'
  | 'laughing'
  | 'grin'
  | 'smirk'
  | 'sad'
  | 'tears'
  | 'shocked'
  | 'jawdrop'
  | 'angry'
  | 'furious'
  | 'disgusted'
  | 'confused'
  | 'skeptical'
  | 'awkward'
  | 'nervous'
  | 'sleepy'
  | 'bored'
  | 'curious'
  | 'proud'
  | 'winking'
  | 'determined'
  | 'affectionate'
  | 'jealous'
  | 'relieved'
  | 'scared'
  | 'neutral'
  | 'mystery';

export type MinionPropType =
  | 'banana'
  | 'bananas_rain'
  | 'teddy'
  | 'coffee'
  | 'siren'
  | 'guitar'
  | 'megaphone'
  | 'unicorn'
  | 'fire'
  | 'question_marks'
  | 'sweat'
  | 'zzz'
  | 'sparkles'
  | 'crown'
  | 'popcorn'
  | 'heart'
  | 'potion'
  | 'pet_rock'
  | 'none';

export type MemeBackdropTheme =
  | 'sunburst_yellow'
  | 'denim_blue'
  | 'comic_cream'
  | 'chaos_orange'
  | 'midnight_slate'
  | 'alert_red'
  | 'banana_confetti'
  | 'monster_purple'
  | 'disco_gold'
  | 'avl_emerald';

export type MemeAssetType = 'movie-still' | 'original-illustration';

export interface MinionMeme {
  id: string;
  character: MinionCharacterName;
  movie: MinionMovieTitle;
  category: ExpressionCategory;
  vaultTags: VaultFilterCategory[];
  specificExpression: string;
  secondaryExpression?: string;
  compoundTags: string[];
  imageRef: string;
  imageUrl: string;
  assetType: MemeAssetType;
  caption: string;
  alternativeCaptions: string[];
  sourceAttribution: string;
  usagePermission: string;
  visual: {
    mood: MinionMoodVisual;
    prop: MinionPropType;
    backdrop: MemeBackdropTheme;
    speechBubble?: string;
    goggleTint?: 'clear' | 'foggy' | 'starry' | 'intense';
  };
}

export interface MemeValidationIssue {
  memeId: string;
  reason: string;
}

export interface MemeValidationReport {
  totalEntries: number;
  validCount: number;
  uniqueImageAssets: number;
  missingOrInvalidCount: number;
  duplicateIds: string[];
  duplicateImages: string[];
  byExpression: Record<string, number>;
  byMovie: Record<string, number>;
  byCharacter: Record<string, number>;
  issues: MemeValidationIssue[];
  assetVerificationStatus: 'pending' | 'complete';
}

export interface GeometricFeatures {
  mouthSmile: number; // -1 (frown) to +1 (wide smile)
  mouthOpen: number; // 0 to 1
  mouthWidth: number; // normalized mouth corner width
  mouthAsymmetry: number; // smirk / uneven corners
  mouthLateralShift?: number; // crooked lateral mouth displacement
  lipPress: number; // pressed/tight lips
  leftEyeOpen: number; // EAR normalized 0..1
  rightEyeOpen: number; // EAR normalized 0..1
  eyeOpenAvg: number;
  eyeAsymmetry: number; // wink / squint delta
  browLift: number; // eyebrow elevation above eyes
  browFurrow: number; // inner eyebrows pinched together
  browSlant: number; // + inner higher (sad), - inner lower (angry)
  browAsymmetry: number; // one brow raised higher (skeptical/confused)
  noseWrinkle: number; // upper lip lift toward nose (disgust)
  cheekPuff?: number; // 0..1 puffed cheeks
  mouthPucker?: number; // 0..1 puckered lips
  headTiltDeg: number; // roll angle in degrees
  headPitchDeg?: number; // pitch angle in degrees (+ up, - down)
  headYawDeg?: number; // yaw angle in degrees
}

export interface ExpressionClassification {
  primaryExpression: string;
  secondaryExpression?: string;
  compoundLabel?: string;
  category: ExpressionCategory;
  confidence: number; // 0..1
  isUnclear: boolean;
  isFallbackNeutral?: boolean;
  isMysteryMode: boolean;
  summaryReason: string;
  features: GeometricFeatures;
  blendshapes?: Record<string, number>;
  hasBlendshapes?: boolean;
  topCandidates: Array<{
    expression: string;
    category: ExpressionCategory;
    score: number;
  }>;
}

export interface FaceDetectionFrame {
  faceCount: number;
  hasFace: boolean;
  landmarks: Array<{ x: number; y: number; z: number }>;
  classification: ExpressionClassification | null;
}

export interface DetectionDebugSnapshot {
  phase: 'permission' | 'initializing' | 'live' | 'error';
  modelStatus: 'idle' | 'loading' | 'ready' | 'failed';
  faceDetected: boolean;
  faceCount: number;
  landmarkCount: number;
  landmarkStatus: string;
  frameTimestampMs: number;
  videoCurrentTimeSec: number;
  hasBlendshapes: boolean;
  inferenceMs: number;
  selectionSource: 'automatic' | 'manual';
  classificationUpdateStatus: string;
  baselineCalibrated?: boolean;
  rawModelPrediction?: string;
  rawConfidencePct?: number;
  detectedExpression: string;
  confidencePct: number;
  isUnclear: boolean;
  topPredictions: Array<{
    expression: string;
    category: ExpressionCategory;
    scorePct: number;
  }>;
  blendshapes: Record<string, number>;
  matchedMemeId?: string;
  matchedMemeExpression?: string;
  matchedCharacter?: string;
}

export interface BattleRoundResult {
  round: number;
  promptTitle: string;
  classification: ExpressionClassification;
  meme: MinionMeme;
}

export type AppSection =
  | 'home'
  | 'scanner'
  | 'result'
  | 'vault'
  | 'manual'
  | 'battle'
  | 'characters'
  | 'how-it-works';
