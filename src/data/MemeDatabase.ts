import rawMemes from './memes.json';
import {
  ALL_CHARACTERS,
  ALL_EXPRESSIONS,
  ALL_MOVIES,
  getValidMemes,
} from '../modules/MemeValidator';
import type {
  ExpressionCategory,
  MinionCharacterName,
  MinionMeme,
  VaultFilterCategory,
} from '../types/minion';

export const MEME_DATABASE: MinionMeme[] = rawMemes as MinionMeme[];
export { ALL_CHARACTERS, ALL_EXPRESSIONS, ALL_MOVIES };

export interface CharacterProfile {
  name: MinionCharacterName;
  tagline: string;
  goggleType: 'one-eye' | 'two-eye';
  heightClass: 'short' | 'medium' | 'tall';
  hairStyle: 'bald' | 'sprout' | 'parted' | 'spiky' | 'fuzz';
  signatureColor: string;
  quirk: string;
  portrait3dUrl: string;
  portraitBg: 'cutout' | 'scene';
}

export const CHARACTER_PROFILES: CharacterProfile[] = [
  {
    name: 'Bob',
    tagline: 'Pure heart, mismatched eyes, and Tim the teddy bear.',
    goggleType: 'two-eye',
    heightClass: 'short',
    hairStyle: 'bald',
    signatureColor: '#FFD900',
    quirk: 'Once crowned King of England by accident.',
    portrait3dUrl: '/characters/bob-3d.webp',
    portraitBg: 'cutout',
  },
  {
    name: 'Kevin',
    tagline: 'Tall natural leader who keeps the chaos barely organized.',
    goggleType: 'two-eye',
    heightClass: 'tall',
    hairStyle: 'sprout',
    signatureColor: '#F9B900',
    quirk: 'Takes every mission 300% seriously.',
    portrait3dUrl: '/characters/kevin-3d.webp',
    portraitBg: 'cutout',
  },
  {
    name: 'Stuart',
    tagline: 'One-eyed rockstar with permanent sarcastic eyebrow energy.',
    goggleType: 'one-eye',
    heightClass: 'medium',
    hairStyle: 'parted',
    signatureColor: '#1769AA',
    quirk: 'Can shred a ukulele solo mid-emergency.',
    portrait3dUrl: '/characters/stuart-3d.webp',
    portraitBg: 'cutout',
  },
  {
    name: 'Otto',
    tagline: 'Chubby chatterbox who traded the zodiac stone for a pet rock.',
    goggleType: 'two-eye',
    heightClass: 'short',
    hairStyle: 'fuzz',
    signatureColor: '#2469A0',
    quirk: 'Proud owner of shiny braces and endless enthusiasm.',
    portrait3dUrl: '/characters/otto-3d.webp',
    portraitBg: 'cutout',
  },
  {
    name: 'Dave',
    tagline: 'Enthusiastic mischief-maker with maximum meme energy.',
    goggleType: 'two-eye',
    heightClass: 'medium',
    hairStyle: 'parted',
    signatureColor: '#FFD900',
    quirk: 'Never passes up a banana or a bad pun.',
    portrait3dUrl: '/characters/dave-3d.webp',
    portraitBg: 'cutout',
  },
  {
    name: 'Jerry',
    tagline: 'Spiky-haired optimist ready to giggle at the worst moment.',
    goggleType: 'two-eye',
    heightClass: 'short',
    hairStyle: 'spiky',
    signatureColor: '#F9B900',
    quirk: 'Professional elevator-button masher turned Mega Minion.',
    portrait3dUrl: '/characters/jerry-3d.webp',
    portraitBg: 'scene',
  },
  {
    name: 'Tim',
    tagline: 'Tall, deadpan, and perpetually unimpressed by Mondays.',
    goggleType: 'two-eye',
    heightClass: 'tall',
    hairStyle: 'spiky',
    signatureColor: '#1769AA',
    quirk: 'Has perfected the 1,000-yard goggle stare and elastic stretch.',
    portrait3dUrl: '/characters/tim-3d.webp',
    portraitBg: 'scene',
  },
  {
    name: 'Phil',
    tagline: 'Polite, coffee-fueled, and always slightly awkward in elevators.',
    goggleType: 'one-eye',
    heightClass: 'medium',
    hairStyle: 'fuzz',
    signatureColor: '#2469A0',
    quirk: 'Never forgets to bring snacks for the crew.',
    portrait3dUrl: '/characters/phil-3d.webp',
    portraitBg: 'scene',
  },
  {
    name: 'Carl',
    tagline: 'Human-shaped alarm system screaming BEE-DO BEE-DO.',
    goggleType: 'one-eye',
    heightClass: 'short',
    hairStyle: 'spiky',
    signatureColor: '#EF4444',
    quirk: 'Carries a flashing emergency siren everywhere.',
    portrait3dUrl: '/characters/carl-3d.webp',
    portraitBg: 'cutout',
  },
  {
    name: 'Jorge',
    tagline: 'Quietly suspicious detective watching who took the last cookie.',
    goggleType: 'two-eye',
    heightClass: 'short',
    hairStyle: 'spiky',
    signatureColor: '#171717',
    quirk: 'Always suspects foul play near the snack jar.',
    portrait3dUrl: '/characters/jorge-3d.webp',
    portraitBg: 'cutout',
  },
  {
    name: 'Mel',
    tagline: 'Bold strike leader turned laser-eyed Mega Minion commander.',
    goggleType: 'one-eye',
    heightClass: 'medium',
    hairStyle: 'parted',
    signatureColor: '#EF4444',
    quirk: 'Led a prison dance-off AND rocked the Mega Minion visor.',
    portrait3dUrl: '/characters/mel-3d.webp',
    portraitBg: 'cutout',
  },
];

export interface ExpressionGroup {
  category: ExpressionCategory;
  code: string;
  description: string;
  expressions: string[];
}

export const EXPRESSION_GROUPS: ExpressionGroup[] = [
  {
    category: 'Happiness',
    code: 'A',
    description: 'Smiles, giggles, grins, and pure banana joy',
    expressions: [
      'Happy',
      'Laughing',
      'Extremely excited',
      'Smiling',
      'Mischievous',
      'Playful',
      'Affectionate',
    ],
  },
  {
    category: 'Sadness',
    code: 'B',
    description: 'Dropped snacks, rainy Mondays, and foggy goggles',
    expressions: ['Sad', 'Crying', 'Disappointed'],
  },
  {
    category: 'Surprise',
    code: 'C',
    description: 'Jaw drops, plot twists, and toaster jumpscares',
    expressions: ['Shocked', 'Surprised', 'Scared'],
  },
  {
    category: 'Anger',
    code: 'D',
    description: 'Stuck zippers, slow Wi-Fi, and vegetable betrayal',
    expressions: ['Angry', 'Frustrated', 'Disgusted', 'Jealous'],
  },
  {
    category: 'Confusion',
    code: 'E',
    description: 'Head tilts, skeptical eyebrows, and mystery texts',
    expressions: ['Confused', 'Puzzled', 'Suspicious'],
  },
  {
    category: 'Awkwardness',
    code: 'F',
    description: 'Accidental waves, elevator silence, and push/pull doors',
    expressions: ['Awkward', 'Embarrassed', 'Nervous'],
  },
  {
    category: 'Boredom & Tiredness',
    code: 'G',
    description: 'Low battery, heavy eyelids, and dial-up brain mode',
    expressions: ['Bored', 'Sleepy', 'Exhausted', 'Unimpressed', 'Neutral'],
  },
  {
    category: 'Other',
    code: 'H',
    description: 'King Bob energy, sarcasm, and laser focus',
    expressions: [
      'Curious',
      'Sarcastic',
      'Proud',
      'Relieved',
      'Determined',
      'Concentrating',
    ],
  },
];

export const COMPOUND_EXPRESSIONS: Array<{
  label: string;
  primary: string;
  secondary: string;
  category: ExpressionCategory;
}> = [
  { label: 'Happy + surprised', primary: 'Extremely excited', secondary: 'Surprised', category: 'Happiness' },
  { label: 'Confused + amused', primary: 'Playful', secondary: 'Confused', category: 'Confusion' },
  { label: 'Angry + disappointed', primary: 'Disappointed', secondary: 'Angry', category: 'Anger' },
  { label: 'Awkward + smiling', primary: 'Awkward', secondary: 'Smiling', category: 'Awkwardness' },
  { label: 'Shocked + confused', primary: 'Shocked', secondary: 'Confused', category: 'Surprise' },
  { label: 'Sleepy + bored', primary: 'Sleepy', secondary: 'Bored', category: 'Boredom & Tiredness' },
  { label: 'Suspicious + skeptical', primary: 'Suspicious', secondary: 'Puzzled', category: 'Confusion' },
  { label: 'Excited + mischievous', primary: 'Mischievous', secondary: 'Playful', category: 'Happiness' },
];

export const VAULT_CATEGORIES: VaultFilterCategory[] = [
  'All',
  'Happy',
  'Sad',
  'Shocked',
  'Angry',
  'Confused',
  'Awkward',
  'Sleepy',
  'Suspicious',
  'Mischievous',
  'Random',
];

export function getMemesByCharacter(character: MinionCharacterName): MinionMeme[] {
  return getValidMemes().filter((m) => m.character === character);
}
