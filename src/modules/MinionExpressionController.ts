export type MinionCompanionName = 'Bob' | 'Kevin' | 'Stuart' | 'Otto' | 'Dave';

export type MinionEmotion =
  | 'happy'
  | 'excited'
  | 'sad'
  | 'angry'
  | 'funny'
  | 'surprised'
  | 'confused'
  | 'curious'
  | 'scared'
  | 'neutral';

export type MinionAnimationKey =
  | 'big_smile_bounce'
  | 'jumping_happy'
  | 'concerned_slump'
  | 'grumpy_frown'
  | 'laughing_giggle'
  | 'shocked_gasp'
  | 'head_tilt_puzzled'
  | 'curious_lean'
  | 'scared_startle'
  | 'relaxed_idle';

export type MouthPreset =
  | 'big_smile'
  | 'excited_open'
  | 'concerned'
  | 'grumpy'
  | 'laughing'
  | 'surprised'
  | 'puzzled'
  | 'curious'
  | 'scared'
  | 'neutral';

export interface StructuredMinionResponse {
  emotion: MinionEmotion;
  confidence: number;
  response_text: string;
  tts_script?: string;
  vocal_delivery: string;
  animation: MinionAnimationKey;
  pitch_factor?: number;
}

export interface MinionFacialRigSpec {
  eyeScaleY: number;
  eyeScaleX: number;
  squintLaugh: boolean;
  browAngleLeft: number;
  browAngleRight: number;
  browLift: number;
  pupilRadius: number;
  pupilOffsetX: number;
  pupilOffsetY: number;
  headTiltDeg: number;
  mouthPreset: MouthPreset;
  showTears: boolean;
  showSweatDrop: boolean;
  showBlush: boolean;
  showAngryVein: boolean;
}

export interface FormantBandSpec {
  freq: number;
  q: number;
  gainDb: number;
}

export interface CharacterVoiceDspProfile {
  voiceName: string;
  basePitch: number;
  pitchShiftSemitones: number;
  pitchSpanRatio: number;
  highpassHz: number;
  formants: [FormantBandSpec, FormantBandSpec, FormantBandSpec];
  nasalDrive: number;
  vibratoScale: number;
  contourDepth: number;
  contourStyle: 'bouncy_high' | 'theatrical_hero' | 'cheeky_drawl' | 'hyper_chatter' | 'rubbery_slapstick';
}

export const CHARACTER_VOICE_PROFILES: Record<MinionCompanionName, CharacterVoiceDspProfile> = {
  Bob: {
    voiceName: 'Puck',
    basePitch: 1.36,
    pitchShiftSemitones: 5.3,
    pitchSpanRatio: 0.75,
    highpassHz: 95,
    formants: [
      { freq: 340, q: 0.75, gainDb: 2.2 },
      { freq: 1180, q: 0.85, gainDb: 1.4 },
      { freq: 4400, q: 0.7, gainDb: -3.2 },
    ],
    nasalDrive: 0.1,
    vibratoScale: 0,
    contourDepth: 0.25,
    contourStyle: 'bouncy_high',
  },
  Kevin: {
    voiceName: 'Fenrir',
    basePitch: 0.98,
    pitchShiftSemitones: 0,
    pitchSpanRatio: 0.35,
    highpassHz: 90,
    formants: [
      { freq: 260, q: 1.15, gainDb: 3.6 },
      { freq: 1150, q: 1.5, gainDb: 3.0 },
      { freq: 3200, q: 1.1, gainDb: -2.0 },
    ],
    nasalDrive: 0,
    vibratoScale: 0,
    contourDepth: 0,
    contourStyle: 'theatrical_hero',
  },
  Stuart: {
    voiceName: 'Charon',
    basePitch: 0.99,
    pitchShiftSemitones: 0,
    pitchSpanRatio: 0.4,
    highpassHz: 120,
    formants: [
      { freq: 420, q: 1.25, gainDb: -2.5 },
      { freq: 1220, q: 2.1, gainDb: 5.5 },
      { freq: 2350, q: 1.35, gainDb: 2.5 },
    ],
    nasalDrive: 0,
    vibratoScale: 0,
    contourDepth: 0,
    contourStyle: 'cheeky_drawl',
  },
  Otto: {
    voiceName: 'Zephyr',
    basePitch: 1.02,
    pitchShiftSemitones: 0,
    pitchSpanRatio: 0.45,
    highpassHz: 135,
    formants: [
      { freq: 300, q: 1.2, gainDb: -1.5 },
      { freq: 1520, q: 1.7, gainDb: 4.0 },
      { freq: 3100, q: 1.25, gainDb: 3.0 },
    ],
    nasalDrive: 0,
    vibratoScale: 0,
    contourDepth: 0,
    contourStyle: 'hyper_chatter',
  },
  Dave: {
    voiceName: 'Puck',
    basePitch: 0.99,
    pitchShiftSemitones: 0,
    pitchSpanRatio: 0.5,
    highpassHz: 100,
    formants: [
      { freq: 340, q: 1.15, gainDb: 3.4 },
      { freq: 1080, q: 1.6, gainDb: 4.5 },
      { freq: 2200, q: 1.2, gainDb: 2.5 },
    ],
    nasalDrive: 0,
    vibratoScale: 0,
    contourDepth: 0,
    contourStyle: 'rubbery_slapstick',
  },
};

export interface ExpressionControllerOutput {
  emotion: MinionEmotion;
  confidence: number;
  animation: MinionAnimationKey;
  animationCssClass: string;
  vocalDelivery: string;
  pitchFactor: number;
  vibratoHz: number;
  vibratoDepthCents: number;
  formantCenterHz: number;
  characterVoice: CharacterVoiceDspProfile;
  facialRig: MinionFacialRigSpec;
}

export const EMOTION_TO_ANIMATION: Record<MinionEmotion, MinionAnimationKey> = {
  happy: 'big_smile_bounce',
  excited: 'jumping_happy',
  sad: 'concerned_slump',
  angry: 'grumpy_frown',
  funny: 'laughing_giggle',
  surprised: 'shocked_gasp',
  confused: 'head_tilt_puzzled',
  curious: 'curious_lean',
  scared: 'scared_startle',
  neutral: 'relaxed_idle',
};

const ANIMATION_TO_CSS: Record<MinionAnimationKey, string> = {
  big_smile_bounce: 'animate-minion-wave',
  jumping_happy: 'animate-minion-celebrate',
  concerned_slump: 'animate-minion-sad-sway',
  grumpy_frown: 'animate-minion-sad-sway',
  laughing_giggle: 'animate-minion-giggle',
  shocked_gasp: 'animate-minion-shock',
  head_tilt_puzzled: 'animate-minion-curious',
  curious_lean: 'animate-minion-curious',
  scared_startle: 'animate-minion-scared',
  relaxed_idle: 'animate-mascot-bob',
};

const EMOTION_SPECS: Record<
  MinionEmotion,
  {
    facialRig: MinionFacialRigSpec;
    defaultVocalDelivery: string;
    pitchOffset: number;
    vibratoHz: number;
    vibratoDepthCents: number;
    formantCenterHz: number;
  }
> = {
  happy: {
    facialRig: {
      eyeScaleY: 1.04,
      eyeScaleX: 1,
      squintLaugh: false,
      browAngleLeft: -4,
      browAngleRight: 4,
      browLift: -4,
      pupilRadius: 7.4,
      pupilOffsetX: 0,
      pupilOffsetY: -1,
      headTiltDeg: 2,
      mouthPreset: 'big_smile',
      showTears: false,
      showSweatDrop: false,
      showBlush: true,
      showAngryVein: false,
    },
    defaultVocalDelivery:
      'High-pitched, energetic male cartoon mascot voice, fast-paced playful French-Italian cadence, cheerful melodic lifts and bright chuckles',
    pitchOffset: 0.015,
    vibratoHz: 0,
    vibratoDepthCents: 0,
    formantCenterHz: 1620,
  },
  excited: {
    facialRig: {
      eyeScaleY: 1.15,
      eyeScaleX: 1.04,
      squintLaugh: false,
      browAngleLeft: -8,
      browAngleRight: 8,
      browLift: -11,
      pupilRadius: 8.2,
      pupilOffsetX: 0,
      pupilOffsetY: -2,
      headTiltDeg: -3,
      mouthPreset: 'excited_open',
      showTears: false,
      showSweatDrop: false,
      showBlush: true,
      showAngryVein: false,
    },
    defaultVocalDelivery:
      'High-pitched, super energetic animated male mascot burst, fast-paced squeaky celebratory syllables and joyful leaps',
    pitchOffset: 0.03,
    vibratoHz: 0,
    vibratoDepthCents: 0,
    formantCenterHz: 1780,
  },
  sad: {
    facialRig: {
      eyeScaleY: 0.78,
      eyeScaleX: 0.96,
      squintLaugh: false,
      browAngleLeft: -18,
      browAngleRight: 18,
      browLift: 2,
      pupilRadius: 6.4,
      pupilOffsetX: 0,
      pupilOffsetY: 3.5,
      headTiltDeg: -4,
      mouthPreset: 'concerned',
      showTears: true,
      showSweatDrop: false,
      showBlush: false,
      showAngryVein: false,
    },
    defaultVocalDelivery:
      'Gentle sympathetic cartoon warmth, soft drooping sighs, caring pauses and tender downward inflections',
    pitchOffset: -0.06,
    vibratoHz: 0,
    vibratoDepthCents: 0,
    formantCenterHz: 980,
  },
  angry: {
    facialRig: {
      eyeScaleY: 0.9,
      eyeScaleX: 1,
      squintLaugh: false,
      browAngleLeft: -12,
      browAngleRight: 12,
      browLift: -2,
      pupilRadius: 6.8,
      pupilOffsetX: 0,
      pupilOffsetY: 1,
      headTiltDeg: -3,
      mouthPreset: 'concerned',
      showTears: false,
      showSweatDrop: false,
      showBlush: false,
      showAngryVein: false,
    },
    defaultVocalDelivery:
      'Calm, soft, steady comforting cartoon tone — unhurried gentle pacing, warm grounding pauses, never excited or loud',
    pitchOffset: -0.06,
    vibratoHz: 0,
    vibratoDepthCents: 0,
    formantCenterHz: 1050,
  },
  funny: {
    facialRig: {
      eyeScaleY: 0.34,
      eyeScaleX: 1.05,
      squintLaugh: true,
      browAngleLeft: -10,
      browAngleRight: 10,
      browLift: -8,
      pupilRadius: 6.5,
      pupilOffsetX: 0,
      pupilOffsetY: -1,
      headTiltDeg: 6,
      mouthPreset: 'laughing',
      showTears: false,
      showSweatDrop: false,
      showBlush: true,
      showAngryVein: false,
    },
    defaultVocalDelivery:
      'Infectious mischievous cartoon laughter, cheeky chuckles woven through syllables, rubbery comedic pitch swoops',
    pitchOffset: 0.02,
    vibratoHz: 0,
    vibratoDepthCents: 0,
    formantCenterHz: 1520,
  },
  surprised: {
    facialRig: {
      eyeScaleY: 1.24,
      eyeScaleX: 1.08,
      squintLaugh: false,
      browAngleLeft: -6,
      browAngleRight: 6,
      browLift: -14,
      pupilRadius: 4.4,
      pupilOffsetX: 0,
      pupilOffsetY: -1,
      headTiltDeg: -4,
      mouthPreset: 'surprised',
      showTears: false,
      showSweatDrop: false,
      showBlush: false,
      showAngryVein: false,
    },
    defaultVocalDelivery:
      'Sharp startled gasp into wide-eyed comedic disbelief, dramatic stunned pause and expressive swooping lift',
    pitchOffset: 0.025,
    vibratoHz: 0,
    vibratoDepthCents: 0,
    formantCenterHz: 1700,
  },
  confused: {
    facialRig: {
      eyeScaleY: 0.92,
      eyeScaleX: 0.98,
      squintLaugh: false,
      browAngleLeft: -16,
      browAngleRight: 12,
      browLift: -5,
      pupilRadius: 6.6,
      pupilOffsetX: 4,
      pupilOffsetY: -2,
      headTiltDeg: 11,
      mouthPreset: 'puzzled',
      showTears: false,
      showSweatDrop: true,
      showBlush: false,
      showAngryVein: false,
    },
    defaultVocalDelivery:
      'Quizzical head-scratching mumble, hesitant comic pauses, rising puzzled questioning bends',
    pitchOffset: -0.01,
    vibratoHz: 0,
    vibratoDepthCents: 0,
    formantCenterHz: 1280,
  },
  curious: {
    facialRig: {
      eyeScaleY: 1.08,
      eyeScaleX: 1.02,
      squintLaugh: false,
      browAngleLeft: -10,
      browAngleRight: 4,
      browLift: -9,
      pupilRadius: 7.8,
      pupilOffsetX: 3,
      pupilOffsetY: -1.5,
      headTiltDeg: -8,
      mouthPreset: 'curious',
      showTears: false,
      showSweatDrop: false,
      showBlush: false,
      showAngryVein: false,
    },
    defaultVocalDelivery:
      'Bright inquisitive cartoon lean-in, playful whispered oohs, eager rising curiosity and crisp nasal phrasing',
    pitchOffset: 0.01,
    vibratoHz: 0,
    vibratoDepthCents: 0,
    formantCenterHz: 1420,
  },
  scared: {
    facialRig: {
      eyeScaleY: 1.22,
      eyeScaleX: 1.06,
      squintLaugh: false,
      browAngleLeft: -20,
      browAngleRight: 20,
      browLift: -12,
      pupilRadius: 3.8,
      pupilOffsetX: -2,
      pupilOffsetY: 1,
      headTiltDeg: -5,
      mouthPreset: 'scared',
      showTears: false,
      showSweatDrop: true,
      showBlush: false,
      showAngryVein: false,
    },
    defaultVocalDelivery:
      'Nervous comic alarm yelps, quick startled breath gasps, dramatic trembling cartoon panic without shrillness',
    pitchOffset: 0.02,
    vibratoHz: 0,
    vibratoDepthCents: 0,
    formantCenterHz: 1580,
  },
  neutral: {
    facialRig: {
      eyeScaleY: 1,
      eyeScaleX: 1,
      squintLaugh: false,
      browAngleLeft: 0,
      browAngleRight: 0,
      browLift: -2,
      pupilRadius: 6.8,
      pupilOffsetX: 0,
      pupilOffsetY: 0,
      headTiltDeg: 0,
      mouthPreset: 'neutral',
      showTears: false,
      showSweatDrop: false,
      showBlush: false,
      showAngryVein: false,
    },
    defaultVocalDelivery:
      'Playful relaxed cartoon greeting, crisp forward nasal texture with rhythmic multilingual Minionese phrasing',
    pitchOffset: 0,
    vibratoHz: 0,
    vibratoDepthCents: 0,
    formantCenterHz: 1350,
  },
};

export function normalizeEmotion(raw: unknown): MinionEmotion {
  const val = typeof raw === 'string' ? raw.trim().toLowerCase() : '';
  if (val in EMOTION_SPECS) return val as MinionEmotion;
  if (val === 'laughing' || val === 'humorous' || val === 'amused') return 'funny';
  if (val === 'celebrating' || val === 'joyful' || val === 'thrilled') return 'excited';
  if (val === 'shocked' || val === 'amazed' || val === 'startled') return 'surprised';
  if (val === 'greeting' || val === 'cheerful') return 'happy';
  if (val === 'worried' || val === 'disappointed') return 'sad';
  if (val === 'frustrated' || val === 'annoyed') return 'angry';
  if (val === 'afraid' || val === 'fearful' || val === 'nervous') return 'scared';
  return 'neutral';
}

export function resolveExpressionState(params: {
  minionName?: MinionCompanionName;
  emotion: MinionEmotion;
  confidence?: number;
  animation?: MinionAnimationKey | string;
  vocalDelivery?: string;
  pitchFactor?: number;
  isThinking: boolean;
  isListening: boolean;
  isSpeaking: boolean;
  reactionBurstActive: boolean;
}): ExpressionControllerOutput {
  const minionName: MinionCompanionName =
    params.minionName && params.minionName in CHARACTER_VOICE_PROFILES
      ? params.minionName
      : 'Bob';
  const characterVoice = CHARACTER_VOICE_PROFILES[minionName];
  const emotion = normalizeEmotion(params.emotion);
  const spec = EMOTION_SPECS[emotion];
  const confidence =
    typeof params.confidence === 'number' && Number.isFinite(params.confidence)
      ? Math.max(0, Math.min(1, params.confidence))
      : 0.85;

  const requestedAnim = params.animation as MinionAnimationKey;
  const animation: MinionAnimationKey =
    requestedAnim && requestedAnim in ANIMATION_TO_CSS
      ? requestedAnim
      : EMOTION_TO_ANIMATION[emotion];

  // Priority:
  // 1. Thinking -> subtle thinking tilt while preserving neutral/curious expression
  // 2. Speaking OR active emotional reaction burst -> full emotional body animation!
  // 3. Listening -> attentive gentle bob while preserving active emotional face until next turn
  let animationCssClass = ANIMATION_TO_CSS[animation];
  if (params.isThinking) {
    animationCssClass = 'animate-minion-think';
  } else if (params.isSpeaking || params.reactionBurstActive) {
    animationCssClass = ANIMATION_TO_CSS[animation];
  } else if (params.isListening) {
    animationCssClass = 'animate-mascot-bob';
  } else if (emotion === 'neutral') {
    animationCssClass = 'animate-mascot-bob';
  }

  // Apply character pitch + subtle emotion offset cleanly across [0.95, 1.44]
  const charPitch =
    characterVoice.basePitch + spec.pitchOffset * characterVoice.pitchSpanRatio;
  const pitchFactor = Math.max(0.95, Math.min(1.44, charPitch));

  return {
    emotion,
    confidence,
    animation,
    animationCssClass,
    vocalDelivery: params.vocalDelivery?.trim() || spec.defaultVocalDelivery,
    pitchFactor,
    vibratoHz: 0,
    vibratoDepthCents: 0,
    formantCenterHz: spec.formantCenterHz,
    characterVoice,
    facialRig: spec.facialRig,
  };
}
