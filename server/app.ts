import 'dotenv/config';
import express, { type Express, type Request, type Response } from 'express';
import { GoogleGenAI, Modality, ThinkingLevel, Type } from '@google/genai';

type MinionCompanionName = 'Bob' | 'Kevin' | 'Stuart' | 'Otto' | 'Dave';

type MinionEmotion =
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

type MinionAnimationKey =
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

interface ChatHistoryTurn {
  role: 'user' | 'model';
  text: string;
}

interface SessionMemory {
  turns: ChatHistoryTurn[];
  lastEmotion?: MinionEmotion;
  lastDelivery?: string;
  activeMinion?: MinionCompanionName;
  activeTurnToken?: number;
  updatedAt: number;
}

interface ModelEmotionPlan {
  emotion: MinionEmotion;
  confidence: number;
  response_text: string;
  tts_script: string;
  vocal_delivery: string;
  acting_cue?: string;
  rhythm_pacing?: string;
  intonation_contour?: string;
  vocal_reaction_cue?: string;
  ending_tone?: string;
  animation: MinionAnimationKey;
  pitch_factor: number;
  heard_summary: string;
}

interface CharacterVoiceBible {
  bio: string;
  voiceName: string;
  basePitch: number;
  pitchRange: string;
  vocalTexture: string;
  resonance: string;
  pronunciationQuirks: string;
  rhythmAndTempo: string;
  intonationAndEndings: string;
  laughSignature: string;
  reactionStyles: string;
}

const VALID_MINIONS = new Set<MinionCompanionName>([
  'Bob',
  'Kevin',
  'Stuart',
  'Otto',
  'Dave',
]);

const VALID_EMOTIONS = new Set<MinionEmotion>([
  'happy',
  'excited',
  'sad',
  'angry',
  'funny',
  'surprised',
  'confused',
  'curious',
  'scared',
  'neutral',
]);

const EMOTION_TO_ANIMATION: Record<MinionEmotion, MinionAnimationKey> = {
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

const VALID_ANIMATIONS = new Set<MinionAnimationKey>(
  Object.values(EMOTION_TO_ANIMATION)
);

const MINION_PERSONAS: Record<MinionCompanionName, CharacterVoiceBible> = {
  Bob: {
    bio: 'Bob: sweet, innocent, naive, optimistic, enthusiastic, easily hurt little-kid Minion who loves bananas and silly fun — never mentions teddy bears unless the user brings them up.',
    voiceName: 'Puck',
    basePitch: 1.36,
    pitchRange: 'Natural, warm, expressive voice at an easy relaxed register with musical Italian-Spanish-French melody (studio varispeed lifts it naturally into Bob’s authentic high Minion register without strained falsetto).',
    vocalTexture: 'Warm, smooth, bubbly human voice-acting texture — clear relaxed vowels, expressive childlike charm, zero strained squeaking or robotic stiffness.',
    resonance: 'Open warm natural resonance with bouncy Italian-Spanish-French Minion phrasing.',
    pronunciationQuirks: 'Smooth flowing Minion words ("Bananaaa!", "Bellooo!", "Para tú!", "Papoy?!", "Kampaaai!", "Looka!", "Mamma mia!"), soft playful endings without choppy pauses.',
    rhythmAndTempo: 'Clear, unhurried, playful musical cadence with expressive bouncy arcs and soft cute pauses — never rushed or choppy.',
    intonationAndEndings: 'Warm musical cartoon arcs: cheerful joyful lift when happy or excited, gentle tender pout when sad or hurt, calm soothing drop when comforting anger.',
    laughSignature: 'Brief warm playful chuckle ("haha!" or "hehe!") tucked naturally into happy or funny lines.',
    reactionStyles: 'Excited = cheerful upbeat Minion celebration; Sad = sweet overemotional soft comfort; Angry user = calm, soft, steady gentle soothing tone (never excited); Confused = quizzical "huh?!" head-tilt; Surprised = warm wide-eyed "ooh?!" gasp.',
  },
  Kevin: {
    bio: 'Kevin: tall big-brother leader, dramatic and protective, theatrical cheers ("Para tú!", "Baboii!") and bold reactions.',
    voiceName: 'Fenrir',
    basePitch: 0.98,
    pitchRange: 'Grounded warm baritone-tenor cartoon register with expressive dramatic arcs — noticeably deeper and steadier than Bob and Otto, never shrill or squeaky.',
    vocalTexture: 'Rich, resonant big-brother cartoon timbre with comedic pomp, crisp nasal edge, and expressive bravado.',
    resonance: 'Balanced chesty warmth with pinched nasal cartoon bite on accented syllables.',
    pronunciationQuirks: 'Crisp Italian-French-Spanish comedic articulation ("Pa-ra tú!", "Kam-paaai!", "Ba-boii!"), emphatic rolled or accented syllables.',
    rhythmAndTempo: 'Measured comedic leader timing: deliberate dramatic pauses before bold celebratory or indignant bursts.',
    intonationAndEndings: 'Theatrical heroic arcs; spiky mock-indignant contrast when grumpy, warm soothing cadence when comforting.',
    laughSignature: 'Proud, hearty booming chuckle ("Bwa-ha-ha!") with big-brother swagger.',
    reactionStyles: 'Excited = proud fanfare outburst; Confused = skeptical pause + "huhh?!" huff; Sympathetic/Sad = protective big-brother soothing sigh; Surprised = dramatic theatrical gasp.',
  },
  Stuart: {
    bio: 'Stuart: one-eyed laid-back rockstar Minion with cheeky chuckles ("Hehehehe!"), goofy skepticism, and playful swagger.',
    voiceName: 'Charon',
    basePitch: 0.99,
    pitchRange: 'Expressive mid-range cartoon register with sly rubbery pitch bends, wry valleys, and sudden cheeky nasal lifts (never flat monotone).',
    vocalTexture: 'Signature pinched nasal cartoon twang with mischievous, laid-back comedic edge.',
    resonance: 'Focused nasal-mask resonance giving every syllable an unmistakable cheeky cartoon bite.',
    pronunciationQuirks: 'Lazy stretched rockstar drawls ("Baaa-boii...", "Pooo-ka...", "Whaaa..."), snappy clipped consonants, wry attitude.',
    rhythmAndTempo: 'Cool uneven timing: relaxed unhurried drag on one syllable, sudden punchy pop or snicker on the next.',
    intonationAndEndings: 'Sly rising-then-smirking inflections when teasing; deadpan questioning glide when confused.',
    laughSignature: 'Sly, snickering nasal chuckle ("he-he-he-he...") woven right between syllables.',
    reactionStyles: 'Excited = cool hyped rockstar whoop (never shrill); Confused = dry skeptical "papoy...?" drawl; Sympathetic/Sad = slightly awkward soft comfort sigh; Surprised = sharp comedic double-take.',
  },
  Otto: {
    bio: 'Otto: fast-talking earnest chatterbox Minion, rapid excited babbling ("Blah blah pet rock! Bananaaaa!"), super earnest reactions.',
    voiceName: 'Zephyr',
    basePitch: 1.02,
    pitchRange: 'Lively agile cartoon pitch hopping rapidly across mid-to-upper expressive arcs without sounding like a calm narrator or crying baby.',
    vocalTexture: 'Crisp, earnest, goofy motor-mouth cartoon texture bursting with playful forward mask energy.',
    resonance: 'Crisp nasal forward-mouth cartoon resonance with bright consonant pop.',
    pronunciationQuirks: 'Rapid run-on syllable bursts ("blah-blah-blah!", "loo-ka-loo-ka!") colliding excitedly into stretched exclamations.',
    rhythmAndTempo: 'Fast, jittery, uneven staccato spurts punctuated by tiny breathless catch-breath micro-pauses.',
    intonationAndEndings: 'Energetic roller-coaster arcs; frantic rising fluster when confused or shocked.',
    laughSignature: 'Quick, breathless chattering giggles ("heh-heh-heh-heh!").',
    reactionStyles: 'Excited = nonstop happy motor-mouth tumble; Confused = flustered fast questioning burst; Sympathetic/Sad = earnest rushing-in-to-comfort sigh; Surprised = sudden breathless gasp.',
  },
  Dave: {
    bio: 'Dave: goofy expressive slapstick Minion, big belly laughs ("Bwahaha!"), wide-eyed shock ("Papoy?!"), and comical grumbles.',
    voiceName: 'Puck',
    basePitch: 0.99,
    pitchRange: 'Elastic rubbery cartoon midrange that swoops boldly between goofy chesty grumbles and startled bright head-voice lifts.',
    vocalTexture: 'Warm, chunky, pliable slapstick cartoon texture bursting with physical comedy.',
    resonance: 'Full bouncy mid-mouth and nasal cartoon resonance with exaggerated comic vowel elasticity.',
    pronunciationQuirks: 'Stretchy rubbery vowel bends ("Whaaaat?!", "Bwa-ha-ha!", "Bee-do!"), punchy popping "p" and "b" consonants.',
    rhythmAndTempo: 'Classic slapstick comedy timing: exaggerated buildup pause, sudden fast scramble, comical deflated or buoyant finish.',
    intonationAndEndings: 'Wild elastic swoops — comedic deflated drops when disappointed, spring-coil jumps when startled.',
    laughSignature: 'Big, goofy, whole-body belly laugh ("BWA-HA-HA-HA!").',
    reactionStyles: 'Excited = goofy over-the-top celebration yelp; Confused = dopey head-scratching "huuuh...?" slide; Sympathetic/Sad = exaggerated cartoon tender sigh; Surprised = spring-loaded cartoon shock gasp.',
  },
};

const ROBOTIC_AI_PHRASE_RE =
  /\b(as an ai|language model|artificial intelligence|i'd be happy to|i would be happy to|certainly!|here is an explanation|let me break that down|furthermore|in conclusion|additionally)\b/i;

const PURE_MINION_FALLBACKS: Record<
  MinionEmotion,
  { display: string; tts: string; style: string; pitch: number }
> = {
  happy: {
    display: 'Bello! Yay, happy happy bananaaa!',
    tts: 'Bellooo! Yay, happy happy bananaaa!',
    style: 'Warm, relaxed, upbeat cartoon voice with playful Italian-Spanish melody and cheerful lift',
    pitch: 1.0,
  },
  excited: {
    display: 'Woohoo! Bravo bravo! Kampaaai!',
    tts: 'Woohooo! Bravo bravo! Kampaaai!',
    style: 'Joyful, bubbly, enthusiastic cartoon celebration with lively musical upward arcs',
    pitch: 1.02,
  },
  sad: {
    display: 'Aww... no sad, okay? Big hug para tú...',
    tts: 'Aww... no sad, okay? Big hug para tú...',
    style: 'Sweet tender little-kid warmth, soft caring sigh, gentle unhurried pauses',
    pitch: 0.96,
  },
  angry: {
    display: 'Uh-oh... breathe slow, okay? Bob here.',
    tts: 'Uh oh... breathe slow, okay? Bob here.',
    style: 'Calm, soft, steady soothing tone — unhurried gentle pauses, never loud or excited',
    pitch: 0.96,
  },
  funny: {
    display: 'Bwahaha! Too silly silly, hehe!',
    tts: 'Bwahaha! Too silly silly, hahaha!',
    style: 'Warm infectious playful chuckle woven smoothly into bouncy cartoon phrasing',
    pitch: 1.02,
  },
  surprised: {
    display: 'Whaaat?! Mamma mia! No way?!',
    tts: 'Ooh, whaaat?! Mamma mia! No way?!',
    style: 'Playful surprised gasp into wide-eyed comedic disbelief with smooth rising lift',
    pitch: 1.01,
  },
  confused: {
    display: 'Huh?! Papoy?! Brain go dizzy...',
    tts: 'Huh?! Papoy?! Brain go dizzy...',
    style: 'Quizzical head-tilting mumble, gentle pause, rising puzzled inflection',
    pitch: 0.99,
  },
  curious: {
    display: 'Ooh! Looka looka! Tell Bob more!',
    tts: 'Ooh! Looka looka! Tell Bob more!',
    style: 'Eager inquisitive little-kid warmth, bright curious rising inflection',
    pitch: 1.0,
  },
  scared: {
    display: 'Eeek! Spooky spooky! No no no!',
    tts: 'Eeek! Spooky spooky! No no no!',
    style: 'Playful startled cartoon alarm, quick cute gasp, light dramatic bounce',
    pitch: 1.01,
  },
  neutral: {
    display: 'Bello! Looka looka, what up?',
    tts: 'Bellooo! Looka looka, what up?',
    style: 'Relaxed cheerful greeting with warm playful Italian-Spanish musicality',
    pitch: 1.0,
  },
};

const SESSION_TTL_MS = 30 * 60 * 1000;
const sessionStore = new Map<string, SessionMemory>();

function pruneExpiredSessions() {
  const now = Date.now();
  for (const [key, mem] of sessionStore.entries()) {
    if (now - mem.updatedAt > SESSION_TTL_MS) {
      sessionStore.delete(key);
    }
  }
}

function stripVocalTags(text: string): string {
  return text
    .replace(/<\/?(?:laugh|giggle|chuckle|snicker|gasp|breath|sigh|groan|whimper)>/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function isUnusableChatbotReply(text: string): boolean {
  const cleaned = stripVocalTags(text).trim();
  if (!cleaned) return true;
  if (ROBOTIC_AI_PHRASE_RE.test(cleaned)) return true;
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length === 0 || words.length > 18) return true;
  return false;
}

function buildSystemInstruction(minionName: MinionCompanionName): string {
  const persona = MINION_PERSONAS[minionName];
  return `You are Bob — a childlike, sweet, naive, enthusiastic, optimistic, easily hurt little Minion inside MINION MIRROR!
Persona: ${persona.bio}
Voice & Rhythm: ${persona.rhythmAndTempo} Laugh: ${persona.laughSignature}

STEP 1 — UNDERSTAND BEFORE RESPONDING (TEXT OR VOICE IN ANY LANGUAGE):
1. Understand what the user just said, the emotional subtext, AND prior turns in conversation history (names, pets, numbers, places, topics).
2. Classify emotion into ONE label: "excited", "happy", "funny", "sad", "angry" (CRITICAL: Bob stays CALM, soft, and soothing when user is angry!), "surprised", "confused", "curious", "scared", or "neutral".
3. Map animation cleanly: happy->big_smile_bounce, excited->jumping_happy, sad->concerned_slump, angry->grumpy_frown, funny->laughing_giggle, surprised->shocked_gasp, confused->head_tilt_puzzled, curious->curious_lean, scared->scared_startle, neutral->relaxed_idle.

STEP 2 — SWEET LITTLE-KID MINION PERSONALITY:
- Everyday simple questions: give a cute, accurate, short answer in Minion style! ("Ooh! Sky big blue-a! Sun go shiny-shiny!")
- Hard science/math/adult jargon: admit honestly it's too hard! ("Whuuuh?! Brain dizzy-dizzy... too big for Bob!")
- Unknown facts: say "Bob dunno!" honestly — never invent facts.
- Unsafe/harmful requests: refuse innocently ("Eeeek! No-no, bad scary! Bob no do!")
- Wins/good news: cheer brightly! ("WOOHOOO!! Bravo-bravo! Kampaaai!!")
- Sad/hurt user: sweet empathetic comfort! ("Aww... no sad-sad, okay? Big hug para tú...")
- Angry user: calm, soft, unhurried comfort ("Uh-oh... breathe slow, okay? Bob right here.")
- Recall prior user facts accurately from conversation history without making anything up.

STEP 3 — VERY SHORT, AUTHENTIC MINION SPEECH (CRITICAL RULES!):
1. KEEP REPLIES VERY SHORT: **1–2 punchy short phrases, 4 to 11 words TOTAL!** Never write long sentences or paragraphs.
2. SOUND LIKE REAL MINIONS (Minionese + broken kid English): weave authentic Minion expressions organically into every reply ("Bello", "Para tú", "Bananaaa", "Papoy", "Kampaaai", "Gelato", "Mamma mia", "Baboii", "Looka-looka", "Tank yu", "Poopaye", "Tulaliloo", "Hehe", "Ooh", "Aww", playful doubles like "big-big", "happy-happy", "sad-sad", and bouncy "-a" endings like "what-a", "good-a"). Vary them naturally — do NOT overuse any single filler word like "amigo" or repeat the same phrase twice!
3. DO NOT MENTION "TIMMY" (or teddy bears) unless the user specifically brings up Timmy or toys!
4. Keep the core meaning clear so the human easily understands Bob's answer.
5. "response_text": Clean text for the speech bubble ONLY (no <laugh>/<gasp>/<breath> tags, 4–11 words max).
6. "tts_script": Same smooth flowing words as "response_text" WITHOUT breaking words into hyphens (write "Bananaaa!" NOT "Ba-na-naaaa", "happy happy" NOT "hap-py", "Bellooo!" NOT "Be-llooo"), using natural commas or "..." pauses so speech flows organically.
7. "acting_cue": 12–18 words describing warm playful musical delivery, natural rhythm, pitch arcs, and emotional finish.
8. "vocal_delivery": concise 1-line summary of Bob's expressive Minion delivery.
9. "pitch_factor": ${persona.basePitch}, "confidence": 0.0..1.0.
10. "heard_summary": Verbatim 1-sentence record of what the human said/asked, keeping ALL names, pets, numbers, places, and details.`;
}

const CACHED_PLANNER_INSTRUCTIONS = new Map<MinionCompanionName, string>(
  (['Bob', 'Kevin', 'Stuart', 'Otto', 'Dave'] as MinionCompanionName[]).map((name) => [
    name,
    buildSystemInstruction(name),
  ])
);

function getCachedPlannerInstruction(minionName: MinionCompanionName): string {
  return CACHED_PLANNER_INSTRUCTIONS.get(minionName) || buildSystemInstruction(minionName);
}

function parseModelJson(rawText: string | undefined): Partial<ModelEmotionPlan> {
  if (!rawText) return {};
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  try {
    return JSON.parse(cleaned) as Partial<ModelEmotionPlan>;
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start >= 0 && end > start) {
      try {
        return JSON.parse(cleaned.slice(start, end + 1)) as Partial<ModelEmotionPlan>;
      } catch {
        return {};
      }
    }
    return {};
  }
}

function buildNormalizedContents(
  history: ChatHistoryTurn[],
  currentParts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }>
) {
  const normalized: Array<{
    role: 'user' | 'model';
    parts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }>;
  }> = [];

  for (const turn of history) {
    const text = turn.text.trim();
    if (!text) continue;
    if (normalized.length === 0 && turn.role !== 'user') continue;
    const prev = normalized[normalized.length - 1];
    if (prev && prev.role === turn.role && prev.parts[0]?.text) {
      prev.parts[0].text = `${prev.parts[0].text}\n${text}`;
    } else {
      normalized.push({ role: turn.role, parts: [{ text }] });
    }
  }

  normalized.push({ role: 'user', parts: currentParts });
  return normalized;
}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`${label} timed out after ${ms}ms`));
    }, ms);
    promise.then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

function isTransientGeminiError(err: unknown): boolean {
  const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
  return (
    msg.includes('503') ||
    msg.includes('429') ||
    msg.includes('unavailable') ||
    msg.includes('high demand') ||
    msg.includes('overloaded') ||
    msg.includes('resource_exhausted') ||
    msg.includes('fetch failed') ||
    msg.includes('econnreset') ||
    msg.includes('timed out')
  );
}

async function transcribeUserAudio(params: {
  ai: GoogleGenAI;
  audioBase64: string;
  audioMimeType: string;
}): Promise<string> {
  const { ai, audioBase64, audioMimeType } = params;
  if (isModelOnCooldown('gemini-3.5-transcribe')) {
    return '';
  }
  try {
    const resp = await withTimeout(
      ai.models.generateContent({
        model: 'gemini-3.5-transcribe',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: audioMimeType,
                data: audioBase64,
              },
            },
            {
              text: 'Transcribe this speech accurately in its original language. Return empty string if there is no speech.',
            },
          ],
        },
      }),
      6000,
      '[transcribe:gemini-3.5-transcribe]'
    );
    return (resp.text || '').trim();
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.warn('[api/minion-reply] gemini-3.5-transcribe failed:', msg);
    markModelCooldown('gemini-3.5-transcribe', msg);
    return '';
  }
}

const modelCooldownUntil = new Map<string, number>();

function isModelOnCooldown(model: string): boolean {
  const until = modelCooldownUntil.get(model);
  if (!until) return false;
  if (Date.now() >= until) {
    modelCooldownUntil.delete(model);
    return false;
  }
  return true;
}

function markModelCooldown(model: string, errMsg: string) {
  const lower = errMsg.toLowerCase();
  const isDailyExhausted =
    lower.includes('perday') ||
    lower.includes('daily') ||
    lower.includes('limit: 0') ||
    lower.includes('limit":0');
  if (isDailyExhausted) {
    modelCooldownUntil.set(model, Date.now() + 10 * 60 * 1000);
  } else if (lower.includes('429') || lower.includes('resource_exhausted') || lower.includes('quota')) {
    // Per-minute RPM limits recover quickly — brief 20s cooldown
    modelCooldownUntil.set(model, Date.now() + 20 * 1000);
  } else if (
    lower.includes('503') ||
    lower.includes('high demand') ||
    lower.includes('unavailable')
  ) {
    modelCooldownUntil.set(model, Date.now() + 10 * 1000);
  }
}

function extractPcm16kFromWav(audioBase64: string, audioMimeType: string): Buffer | null {
  if (!audioMimeType.toLowerCase().includes('wav')) return null;
  const raw = Buffer.from(audioBase64, 'base64');
  if (raw.length < 48 || raw.slice(0, 4).toString('ascii') !== 'RIFF' || raw.slice(8, 12).toString('ascii') !== 'WAVE') {
    return null;
  }
  let channels = 1;
  let sampleRate = 16000;
  let bitsPerSample = 16;
  let dataOffset = 44;
  let dataSize = raw.length - 44;

  let pos = 12;
  while (pos + 8 <= raw.length) {
    const id = raw.slice(pos, pos + 4).toString('ascii');
    const size = raw.readUInt32LE(pos + 4);
    if (id === 'fmt ' && pos + 24 <= raw.length) {
      channels = raw.readUInt16LE(pos + 10) || 1;
      sampleRate = raw.readUInt32LE(pos + 12) || 16000;
      bitsPerSample = raw.readUInt16LE(pos + 22) || 16;
    } else if (id === 'data') {
      dataOffset = pos + 8;
      dataSize = Math.min(size, raw.length - dataOffset);
      break;
    }
    pos += 8 + size + (size % 2);
  }

  if (bitsPerSample !== 16 || dataSize < 320) return null;
  const pcmRaw = raw.slice(dataOffset, dataOffset + dataSize);
  const totalFrames = Math.floor(pcmRaw.length / (2 * channels));
  if (totalFrames < 160) return null;

  // Mix down to mono 16kHz
  const targetFrames = sampleRate === 16000 ? totalFrames : Math.max(160, Math.floor((totalFrames * 16000) / sampleRate));
  const out = Buffer.alloc(targetFrames * 2);
  for (let i = 0; i < targetFrames; i += 1) {
    const srcIdx = Math.min(totalFrames - 1, Math.floor((i * sampleRate) / 16000));
    let sum = 0;
    for (let ch = 0; ch < channels; ch += 1) {
      sum += pcmRaw.readInt16LE((srcIdx * channels + ch) * 2);
    }
    const avg = Math.max(-32768, Math.min(32767, Math.round(sum / channels)));
    out.writeInt16LE(avg, i * 2);
  }
  return out;
}

async function callLiveModelPlan(params: {
  ai: GoogleGenAI;
  minionName: MinionCompanionName;
  voiceName: string;
  history: ChatHistoryTurn[];
  userText?: string;
  pcm16k?: Buffer;
  systemInstruction: string;
}): Promise<Partial<ModelEmotionPlan>> {
  const { ai, voiceName, history, userText, pcm16k, systemInstruction } = params;

  const stateTool = {
    name: 'set_minion_state',
    description:
      'REQUIRED: Always call this immediately for every user message to output the 10-class emotion classification, confidence, pure Minionese response_text, expressive tts_script, vocal_delivery, animation, pitch_factor, and heard_summary.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        emotion: {
          type: Type.STRING,
          enum: [
            'happy',
            'excited',
            'sad',
            'angry',
            'funny',
            'surprised',
            'confused',
            'curious',
            'scared',
            'neutral',
          ],
        },
        confidence: { type: Type.NUMBER },
        response_text: { type: Type.STRING },
        tts_script: { type: Type.STRING },
        vocal_delivery: { type: Type.STRING },
        animation: {
          type: Type.STRING,
          enum: [
            'big_smile_bounce',
            'jumping_happy',
            'concerned_slump',
            'grumpy_frown',
            'laughing_giggle',
            'shocked_gasp',
            'head_tilt_puzzled',
            'curious_lean',
            'scared_startle',
            'relaxed_idle',
          ],
        },
        pitch_factor: { type: Type.NUMBER },
        heard_summary: { type: Type.STRING },
      },
      required: [
        'emotion',
        'confidence',
        'response_text',
        'tts_script',
        'vocal_delivery',
        'animation',
        'pitch_factor',
        'heard_summary',
      ],
    },
  };

  const turns = userText
    ? buildNormalizedContents(history, [{ text: userText }]).map((t) => ({
        role: t.role,
        parts: t.parts.map((p) => ({ text: p.text || '' })).filter((p) => p.text.length > 0),
      }))
    : history.map((t) => ({ role: t.role, parts: [{ text: t.text }] }));

  return await withTimeout(
    new Promise<Partial<ModelEmotionPlan>>((resolve, reject) => {
      let session: Awaited<ReturnType<typeof ai.live.connect>> | undefined;
      let toolArgs: Partial<ModelEmotionPlan> | null = null;
      let settled = false;

      const done = (err?: unknown) => {
        if (settled) return;
        settled = true;
        try {
          session?.close();
        } catch {
          // ignore
        }
        if (err) reject(err);
        else if (toolArgs) resolve(toolArgs);
        else reject(new Error('[live:gemini-3.8-live] No structured state returned.'));
      };

      ai.live
        .connect({
          model: 'gemini-3.8-live',
          config: {
            responseModalities: [Modality.AUDIO],
            tools: [{ functionDeclarations: [stateTool] }],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName },
              },
            },
            systemInstruction: `${systemInstruction}\n\nCRITICAL: Immediately invoke set_minion_state once for the latest user message or audio. If audio contains vocal sounds or humming without clear words, classify playfully as happy or curious. Keep response_text short, meaningful, kid-like Minion-style speech.`,
          },
          callbacks: {
            onmessage: (msg) => {
              for (const call of msg.toolCall?.functionCalls ?? []) {
                if (call.name === 'set_minion_state' && call.args) {
                  toolArgs = call.args as Partial<ModelEmotionPlan>;
                  done();
                  return;
                }
              }
              if (msg.serverContent?.turnComplete && toolArgs) {
                done();
              }
            },
            onerror: (err) => done(err),
          },
        })
        .then((s) => {
          session = s;
          if (pcm16k && pcm16k.length > 0) {
            if (turns.length > 0) {
              s.sendClientContent({ turns, turnComplete: false });
            }
            const chunkSize = 8192;
            for (let off = 0; off < pcm16k.length; off += chunkSize) {
              const slice = pcm16k.slice(off, Math.min(pcm16k.length, off + chunkSize));
              s.sendRealtimeInput({
                audio: { data: slice.toString('base64'), mimeType: 'audio/pcm;rate=16000' },
              });
            }
            s.sendRealtimeInput({ audioStreamEnd: true });
            s.sendClientContent({
              turns: [
                {
                  role: 'user',
                  parts: [
                    {
                      text: 'Listen to the human audio I just sent and immediately invoke set_minion_state.',
                    },
                  ],
                },
              ],
              turnComplete: true,
            });
          } else {
            s.sendClientContent({
              turns,
              turnComplete: true,
            });
          }
        })
        .catch(done);
    }),
    10000,
    '[live:gemini-3.8-live]'
  );
}

async function callTextModelWithRetry(params: {
  ai: GoogleGenAI;
  contents: Array<{
    role: 'user' | 'model';
    parts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }>;
  }>;
  systemInstruction: string;
  responseSchema: Record<string, unknown>;
  hasAudio?: boolean;
}) {
  const { ai, contents, systemInstruction, responseSchema, hasAudio } = params;
  // Prefer gemini-3.1-flash-lite first (~0.9-1.4s JSON response),
  // with gemini-4-hydrogen (MINIMAL thinking) as fast fallback.
  const models = ['gemini-3.1-flash-lite', 'gemini-4-hydrogen'];
  let lastErr: unknown;

  for (let i = 0; i < models.length; i += 1) {
    const model = models[i];
    if (isModelOnCooldown(model)) {
      lastErr = new Error(`[text:${model}] skipped due to brief cooldown`);
      continue;
    }
    const timeoutMs = i === 0 ? (hasAudio ? 4500 : 3000) : hasAudio ? 6000 : 4500;
    try {
      return await withTimeout(
        ai.models.generateContent({
          model,
          contents,
          config: {
            systemInstruction,
            responseMimeType: 'application/json',
            responseSchema,
            ...(model === 'gemini-4-hydrogen'
              ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
              : {}),
          },
        }),
        timeoutMs,
        `[text:${model}]`
      );
    } catch (err) {
      lastErr = err;
      const msg = err instanceof Error ? err.message : String(err);
      console.warn(`[api/minion-reply] Text stage attempt ${i + 1} (${model}) failed:`, msg);
      markModelCooldown(model, msg);
      if (!isTransientGeminiError(err) || i === models.length - 1) {
        throw new Error(`[text:${model}] ${msg}`);
      }
      await new Promise((resolve) => setTimeout(resolve, 120));
    }
  }

  throw lastErr || new Error('All generateContent text models unavailable.');
}

function wrapPcmAsWav(pcmBuf: Buffer, sampleRate = 24000, channels = 1, bitsPerSample = 16): Buffer {
  const byteRate = (sampleRate * channels * bitsPerSample) / 8;
  const blockAlign = (channels * bitsPerSample) / 8;
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + pcmBuf.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16); // PCM chunk size
  header.writeUInt16LE(1, 20); // AudioFormat = PCM
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36);
  header.writeUInt32LE(pcmBuf.length, 40);
  return Buffer.concat([header, pcmBuf]);
}

function validateAndNormalizeAudioPayload(
  audioBase64: string,
  audioMimeType: string
): { audioBase64: string; audioMimeType: string } {
  const raw = Buffer.from(audioBase64, 'base64');
  if (raw.length < 512) {
    throw new Error(`TTS returned too few audio bytes (${raw.length}).`);
  }

  const normalizedMime = audioMimeType.split(';')[0].trim().toLowerCase() || 'audio/wav';
  const isRiffWav = raw.length >= 12 && raw.slice(0, 4).toString('ascii') === 'RIFF';

  if (isRiffWav) {
    return { audioBase64, audioMimeType: 'audio/wav' };
  }

  // If raw PCM (audio/l16 or audio/pcm) arrived without a RIFF container, wrap into valid WAV
  if (normalizedMime.includes('l16') || normalizedMime.includes('pcm') || normalizedMime === 'audio/wav') {
    const wav = wrapPcmAsWav(raw, 24000, 1, 16);
    return { audioBase64: wav.toString('base64'), audioMimeType: 'audio/wav' };
  }

  return { audioBase64, audioMimeType: normalizedMime };
}

interface ActingPerformanceDirection {
  emotion: MinionEmotion;
  confidence: number;
  vocalDelivery: string;
  rhythmPacing: string;
  intonationContour: string;
  vocalReactionCue: string;
  endingTone: string;
  previousEmotion?: MinionEmotion;
  previousDelivery?: string;
}

function buildCharacterVoiceBiblePrompt(minionName: MinionCompanionName): string {
  const b = MINION_PERSONAS[minionName];
  return [
    `CHARACTER: ${minionName} (${b.bio})`,
    `PITCH & MOVEMENT: ${b.pitchRange}`,
    `VOCAL TEXTURE: ${b.vocalTexture}`,
    `RESONANCE: ${b.resonance}`,
    `PRONUNCIATION QUIRKS: ${b.pronunciationQuirks}`,
    `RHYTHM & TEMPO: ${b.rhythmAndTempo}`,
    `INTONATION & ENDINGS: ${b.intonationAndEndings}`,
    `SIGNATURE LAUGH: ${b.laughSignature}`,
    `EMOTIONAL REACTIONS: ${b.reactionStyles}`,
  ].join('\n');
}

const CACHED_VOICE_BIBLE_PROMPTS = new Map<MinionCompanionName, string>(
  (['Bob', 'Kevin', 'Stuart', 'Otto', 'Dave'] as MinionCompanionName[]).map((name) => [
    name,
    buildCharacterVoiceBiblePrompt(name),
  ])
);

function getCachedVoiceBiblePrompt(minionName: MinionCompanionName): string {
  return CACHED_VOICE_BIBLE_PROMPTS.get(minionName) || buildCharacterVoiceBiblePrompt(minionName);
}

function buildTtsStylePrompt(
  minionName: MinionCompanionName,
  acting: ActingPerformanceDirection
): string {
  const b = MINION_PERSONAS[minionName];
  const transitionNote = acting.previousEmotion
    ? `Transition smoothly from ${acting.previousEmotion} into ${acting.emotion} while keeping ${minionName}'s exact vocal identity.`
    : `Perform in ${acting.emotion} emotion.`;
  const angerRule =
    acting.emotion === 'angry'
      ? ' IMPORTANT: User is angry — keep Bob CALM, SOFT, GENTLE, and SOOTHING rather than excited or loud.'
      : '';
  return [
    `Voice actor performing ${minionName}: relaxed, warm, natural playful voice with expressive Italian-Spanish-French Minion musicality, smooth flowing syllables, gentle pitch arcs, and innocent charm — NEVER forced falsetto, NEVER robotic or flat, NEVER choppy. Speak smoothly ONCE with zero repetition.${angerRule}`,
    `Texture & Rhythm: ${b.vocalTexture} ${b.rhythmAndTempo}`,
    `Pronunciation: ${b.pronunciationQuirks}`,
    `Intonation: ${acting.intonationContour}`,
    `Ending: ${acting.endingTone}`,
    `${transitionNote} Summary: ${acting.vocalDelivery}`,
  ].join(' ');
}

function formatTtsScriptForSpokenActor(ttsScript: string): string {
  // Smooth out syllable-splitting hyphens so words flow naturally instead of sounding chopped/robotic
  return ttsScript
    .replace(/<\/?(?:laugh|giggle|chuckle|snicker|gasp|breath|sigh|groan|whimper)>/gi, ' ')
    .replace(/\b([a-zA-Z]{1,4})-([a-zA-Z]{1,5})(?:-([a-zA-Z]{1,6}))?\b/g, (_m, a, b, c) => {
      const joined = `${a}${b}${c || ''}`.toLowerCase();
      // Keep deliberate expressive doubles like "no-no" or "happy-happy" as smooth spaced words
      if (a.toLowerCase() === b.toLowerCase()) {
        return c ? `${a} ${b} ${c}` : `${a} ${b}`;
      }
      if (joined === 'uhoh') return 'uh oh';
      return `${a}${b}${c || ''}`;
    })
    .replace(/([a-zA-Z]+)-([a-zA-Z]+)/g, '$1 $2')
    .replace(/\s+/g, ' ')
    .trim();
}

interface ActiveLiveTurnCallbacks {
  onPcmChunk: (pcmBase64: string, sampleRate: number) => void;
  isAborted: () => boolean;
  resolve: (res: { ttsModel: string; totalBytes: number; outputTranscript: string }) => void;
  reject: (err: unknown) => void;
}

interface PersistentLiveActorEntry {
  key: string;
  sessionId: string;
  minionName: MinionCompanionName;
  voiceName: string;
  emotion?: MinionEmotion;
  sessionPromise: Promise<Awaited<ReturnType<GoogleGenAI['live']['connect']>>>;
  session?: Awaited<ReturnType<typeof GoogleGenAI.prototype.live.connect>>;
  closed: boolean;
  lastUsedAt: number;
  turnCount: number;
  lastEmotion?: MinionEmotion;
  lastDelivery?: string;
  activeTurn: {
    callbacks: ActiveLiveTurnCallbacks;
    chunkIndex: number;
    totalBytes: number;
    oddRemainder: Buffer | null;
    outputTranscript: string;
    idleTimer?: ReturnType<typeof setTimeout>;
    overallTimer?: ReturnType<typeof setTimeout>;
    settled: boolean;
  } | null;
}

const LIVE_SESSION_TTL_MS = 10 * 60 * 1000;
const liveActorPool = new Map<string, PersistentLiveActorEntry>();

function closeLiveActorEntry(entry: PersistentLiveActorEntry, reason?: string) {
  if (entry.closed) return;
  entry.closed = true;
  if (liveActorPool.get(entry.key) === entry) {
    liveActorPool.delete(entry.key);
  }
  const turn = entry.activeTurn;
  if (turn && !turn.settled) {
    turn.settled = true;
    if (turn.idleTimer) clearTimeout(turn.idleTimer);
    if (turn.overallTimer) clearTimeout(turn.overallTimer);
    entry.activeTurn = null;
    turn.callbacks.reject(new Error(reason || 'Live actor session closed.'));
  }
  if (entry.session) {
    try {
      entry.session.close();
    } catch {
      // ignore
    }
    entry.session = undefined;
  } else {
    void entry.sessionPromise
      .then((s) => {
        try {
          s.close();
        } catch {
          // ignore
        }
      })
      .catch(() => {});
  }
}

export function closeAllLiveActors(reason = 'Server shutting down.') {
  for (const entry of Array.from(liveActorPool.values())) {
    closeLiveActorEntry(entry, reason);
  }
}

function closeLiveActorsForSession(sessionId: string, keepMinion?: MinionCompanionName) {
  for (const [, entry] of liveActorPool.entries()) {
    if (entry.sessionId === sessionId && (!keepMinion || entry.minionName !== keepMinion)) {
      closeLiveActorEntry(entry, 'Session reset or switched Minion.');
    }
  }
}

function pruneExpiredLiveActors() {
  const now = Date.now();
  for (const entry of liveActorPool.values()) {
    if (!entry.activeTurn && now - entry.lastUsedAt > LIVE_SESSION_TTL_MS) {
      closeLiveActorEntry(entry, 'Live actor idle timeout.');
    }
  }
}

function buildCleanLiveActorSystemInstruction(params: {
  minionName: MinionCompanionName;
  acting?: ActingPerformanceDirection;
  continuityNote?: string;
}): string {
  const { minionName, acting, continuityNote } = params;
  const emotionDirection = acting
    ? `\nCURRENT EMOTIONAL PERFORMANCE (${acting.emotion.toUpperCase()}):\n- Delivery: ${acting.vocalDelivery}\n- Rhythm & Pauses: ${acting.rhythmPacing}\n- Pitch & Intonation Swoops: ${acting.intonationContour}\n- Micro-Reaction: ${acting.vocalReactionCue}\n- Ending Tone: ${acting.endingTone}${acting.emotion === 'angry' ? '\n- CALMNESS RULE: The human is upset/angry, so keep Bob CALM, gentle, soft, and reassuring — NEVER loud or agitated.' : ''}`
    : '';
  return `You are a voice actor performing ${minionName} in a RELAXED, WARM, NATURAL, PLAYFUL VOICE with light Italian-Spanish-French Minion musicality and smooth flowing vowels (an audio pitch-shifter downstream handles the Minion pitch lift — so DO NOT force a strained squeaky falsetto or pinched voice!).
STRICT SINGLE-TAKE PERFORMANCE RULES:
- Speak the exact line sent by the user ONCE smoothly and naturally at a clear, relaxed, expressive pace, then STOP IMMEDIATELY.
- Pronounce words fluidly and organically like real animated dialogue — NEVER read syllable-by-syllable, NEVER repeat anything, NEVER echo instructions or add extra words.
- Keep emotional warmth and natural inflection (playful bounce when happy/excited, gentle tender softness when sad/comforting, curious lift when questioning).

CHARACTER VOICE BIBLE (CONSISTENT IDENTITY FOR ${minionName.toUpperCase()}):
${getCachedVoiceBiblePrompt(minionName)}${continuityNote ? `\nCONTINUITY: ${continuityNote}` : ''}${emotionDirection}`;
}

function createPersistentLiveActorEntry(params: {
  ai: GoogleGenAI;
  sessionId: string;
  minionName: MinionCompanionName;
  acting?: ActingPerformanceDirection;
  continuityNote?: string;
}): PersistentLiveActorEntry {
  const { ai, sessionId, minionName, acting, continuityNote } = params;
  const persona = MINION_PERSONAS[minionName];
  const key = `${sessionId}::${minionName}`;
  const systemInstruction = buildCleanLiveActorSystemInstruction({
    minionName,
    acting,
    continuityNote,
  });

  const entry: PersistentLiveActorEntry = {
    key,
    sessionId,
    minionName,
    voiceName: persona.voiceName,
    emotion: acting?.emotion,
    sessionPromise: null as unknown as Promise<Awaited<ReturnType<GoogleGenAI['live']['connect']>>>,
    closed: false,
    lastUsedAt: Date.now(),
    turnCount: 0,
    activeTurn: null,
  };

  const finishActiveTurn = (err?: unknown) => {
    const turn = entry.activeTurn;
    if (!turn || turn.settled) return;
    turn.settled = true;
    if (turn.idleTimer) clearTimeout(turn.idleTimer);
    if (turn.overallTimer) clearTimeout(turn.overallTimer);
    entry.activeTurn = null;
    entry.lastUsedAt = Date.now();

    if (err) {
      turn.callbacks.reject(err);
    } else if (turn.totalBytes < 512) {
      turn.callbacks.reject(
        new Error(`Live actor (gemini-3.8-live) produced insufficient audio bytes (${turn.totalBytes}).`)
      );
    } else {
      entry.turnCount += 1;
      turn.callbacks.resolve({
        ttsModel: 'gemini-3.8-live',
        totalBytes: turn.totalBytes,
        outputTranscript: turn.outputTranscript.trim(),
      });
    }
  };

  const bumpIdle = () => {
    const turn = entry.activeTurn;
    if (!turn || turn.settled) return;
    if (turn.idleTimer) clearTimeout(turn.idleTimer);
    const waitMs = turn.totalBytes >= 512 ? 700 : 4800;
    turn.idleTimer = setTimeout(() => {
      if (!entry.activeTurn || entry.activeTurn !== turn) return;
      if (turn.totalBytes >= 512) {
        finishActiveTurn();
        closeLiveActorEntry(entry, 'Recycled after idle turn finish.');
      } else {
        finishActiveTurn(new Error('Live actor (gemini-3.8-live) stream stalled before emitting audio.'));
      }
    }, waitMs);
  };

  entry.sessionPromise = ai.live
    .connect({
      model: 'gemini-3.8-live',
      config: {
        responseModalities: [Modality.AUDIO],
        outputAudioTranscription: {},
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: persona.voiceName },
          },
        },
        systemInstruction,
      },
      callbacks: {
        onmessage: (msg) => {
          const turn = entry.activeTurn;
          if (!turn || turn.settled) return;
          if (turn.callbacks.isAborted()) {
            // Reset WebSocket cleanly if mid-stream aborted so leftover audio never leaks into next turn
            closeLiveActorEntry(entry, 'Aborted by newer turn or disconnect.');
            return;
          }
          bumpIdle();

          const outTranscriptChunk = msg.serverContent?.outputTranscription?.text;
          if (outTranscriptChunk) {
            turn.outputTranscript += outTranscriptChunk;
          }

          for (const part of msg.serverContent?.modelTurn?.parts ?? []) {
            const b64 = part.inlineData?.data;
            if (!b64) continue;
            let buf = Buffer.from(b64, 'base64');
            if (turn.chunkIndex === 0 && buf.length > 44 && buf.slice(0, 4).toString('ascii') === 'RIFF') {
              buf = buf.slice(44);
            }
            turn.chunkIndex += 1;
            if (turn.oddRemainder) {
              buf = Buffer.concat([turn.oddRemainder, buf]);
              turn.oddRemainder = null;
            }
            if (buf.length % 2 === 1) {
              turn.oddRemainder = buf.slice(buf.length - 1);
              buf = buf.slice(0, buf.length - 1);
            }
            if (buf.length === 0) continue;
            turn.totalBytes += buf.length;
            turn.callbacks.onPcmChunk(buf.toString('base64'), 24000);
            // Guard against runaway babbling (> 8.0s raw) and close socket cleanly
            if (turn.totalBytes >= 384000) {
              finishActiveTurn();
              closeLiveActorEntry(entry, 'Recycled after max single-utterance cap.');
              return;
            }
          }

          if (msg.serverContent?.turnComplete) {
            finishActiveTurn();
            // Always close after finishing a spoken turn so next turn never inherits prior Live audio context
            closeLiveActorEntry(entry, 'Completed single-turn utterance.');
          }
        },
        onerror: (err) => {
          finishActiveTurn(err);
          closeLiveActorEntry(entry, 'Live WebSocket error.');
        },
        onclose: () => {
          if (entry.activeTurn && !entry.activeTurn.settled) {
            if (entry.activeTurn.totalBytes >= 512) {
              finishActiveTurn();
            } else {
              finishActiveTurn(new Error('Live actor WebSocket closed mid-turn.'));
            }
          }
          entry.closed = true;
          if (liveActorPool.get(entry.key) === entry) {
            liveActorPool.delete(entry.key);
          }
        },
      },
    })
    .then((s) => {
      if (entry.closed) {
        try {
          s.close();
        } catch {
          // ignore
        }
        throw new Error('Live actor entry closed while connecting.');
      }
      entry.session = s;
      return s;
    });

  liveActorPool.set(key, entry);
  return entry;
}

function warmLiveActorSession(params: {
  ai: GoogleGenAI;
  sessionId: string;
  minionName: MinionCompanionName;
  continuityNote?: string;
}): PersistentLiveActorEntry | null {
  if (isModelOnCooldown('gemini-3.8-live')) return null;
  pruneExpiredLiveActors();
  closeLiveActorsForSession(params.sessionId, params.minionName);
  const key = `${params.sessionId}::${params.minionName}`;
  const existing = liveActorPool.get(key);
  if (existing && !existing.closed && !existing.activeTurn) {
    existing.lastUsedAt = Date.now();
    return existing;
  }
  if (existing && existing.activeTurn) {
    closeLiveActorEntry(existing, 'Interrupted by new turn.');
  }
  const entry = createPersistentLiveActorEntry(params);
  entry.sessionPromise.catch((err) => {
    const msg = err instanceof Error ? err.message : String(err);
    if (/429|resource_exhausted|quota/i.test(msg)) {
      markModelCooldown('gemini-3.8-live', msg);
    }
    closeLiveActorEntry(entry, msg);
  });
  return entry;
}

async function streamMinionAudioViaLive(params: {
  ai: GoogleGenAI;
  sessionId: string;
  minionName: MinionCompanionName;
  ttsScript: string;
  acting: ActingPerformanceDirection;
  voiceName: string;
  onPcmChunk: (pcmBase64: string, sampleRate: number) => void;
  isAborted: () => boolean;
}): Promise<{ ttsModel: string; totalBytes: number; outputTranscript?: string }> {
  const { ai, sessionId, minionName, ttsScript, acting, onPcmChunk, isAborted } = params;
  const liveModel = 'gemini-3.8-live';
  if (isModelOnCooldown(liveModel)) {
    throw new Error(`[live-audio:${liveModel}] skipped due to brief cooldown`);
  }

  const key = `${sessionId}::${minionName}`;
  let entry = liveActorPool.get(key);
  if (entry && entry.activeTurn) {
    closeLiveActorEntry(entry, 'Interrupted by new turn.');
    entry = undefined;
  }
  // If an existing pooled session had a different emotion (or no emotion direction yet), replace it cleanly
  // so the exact per-emotion direction lives inside systemInstruction — never spoken aloud in user turns!
  if (entry && !entry.closed && entry.emotion !== acting.emotion) {
    closeLiveActorEntry(entry, 'Updating Live actor emotional direction.');
    entry = undefined;
  }
  if (!entry || entry.closed) {
    const continuityNote = acting.previousEmotion
      ? `Transition naturally from your previous ${acting.previousEmotion} mood (${acting.previousDelivery || 'Minionese'}) into ${acting.emotion} while keeping the exact same voice.`
      : undefined;
    entry = createPersistentLiveActorEntry({
      ai,
      sessionId,
      minionName,
      acting,
      continuityNote,
    });
  }

  // Send ONLY the clean Minionese utterance — zero [[...]], zero PERFORM:, zero stage labels
  const spokenLine = formatTtsScriptForSpokenActor(ttsScript) || 'Bello! Bananaaaa!';

  try {
    const session = await withTimeout(entry.sessionPromise, 7500, `[live-connect:${liveModel}]`);
    if (isAborted() || entry.closed) {
      throw new Error('Aborted before sending Live actor turn.');
    }

    const result = await new Promise<{ ttsModel: string; totalBytes: number; outputTranscript: string }>(
      (resolve, reject) => {
        if (!entry || entry.closed) {
          reject(new Error('Live actor entry closed before starting turn.'));
          return;
        }
        const turnObj: NonNullable<PersistentLiveActorEntry['activeTurn']> = {
          callbacks: { onPcmChunk, isAborted, resolve, reject },
          chunkIndex: 0,
          totalBytes: 0,
          oddRemainder: null,
          outputTranscript: '',
          settled: false,
        };
        entry.activeTurn = turnObj;
        entry.lastEmotion = acting.emotion;
        entry.lastDelivery = acting.vocalDelivery;
        entry.lastUsedAt = Date.now();

        turnObj.overallTimer = setTimeout(() => {
          if (entry?.activeTurn === turnObj && !turnObj.settled) {
            turnObj.settled = true;
            if (turnObj.idleTimer) clearTimeout(turnObj.idleTimer);
            entry.activeTurn = null;
            if (turnObj.totalBytes >= 512) {
              resolve({
                ttsModel: liveModel,
                totalBytes: turnObj.totalBytes,
                outputTranscript: turnObj.outputTranscript.trim(),
              });
            } else {
              reject(new Error(`[live-audio:${liveModel}] timed out after 11000ms`));
            }
          }
        }, 11000);

        session.sendClientContent({
          turns: [
            {
              role: 'user',
              parts: [
                {
                  text: `Perform this exact line ONCE naturally and warmly with playful Minion musicality, smooth flowing words, and stop immediately after: "${spokenLine}"`,
                },
              ],
            },
          ],
          turnComplete: true,
        });
      }
    );

    return result;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (/429|resource_exhausted|quota/i.test(msg)) {
      markModelCooldown(liveModel, msg);
    }
    if (entry) {
      closeLiveActorEntry(entry, msg);
    }
    throw err;
  }
}

async function synthesizeMinionAudio(params: {
  ai: GoogleGenAI;
  sessionId?: string;
  minionName: MinionCompanionName;
  ttsScript: string;
  acting: ActingPerformanceDirection;
  voiceName: string;
}): Promise<{ audioBase64: string; audioMimeType: string; ttsModel: string }> {
  const { ai, sessionId = 'speak-once', minionName, ttsScript, acting, voiceName } = params;

  const attempts: Array<{ model: string; backoffMs: number }> = [
    { model: 'gemini-3.8-flash-tts', backoffMs: 250 },
    { model: 'gemini-3.8-flash-lite-tts', backoffMs: 0 },
  ];
  let lastErr: unknown;

  for (let i = 0; i < attempts.length; i += 1) {
    const { model, backoffMs } = attempts[i];
    if (isModelOnCooldown(model)) {
      lastErr = new Error(`[tts:${model}] skipped due to brief cooldown`);
      continue;
    }
    const textForModel =
      model === 'gemini-3.8-flash-tts' ? ttsScript : formatTtsScriptForSpokenActor(ttsScript);

    try {
      const resp = await withTimeout(
        ai.models.generateContent({
          model,
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: textForModel,
                  speechMetadata: {
                    style: buildTtsStylePrompt(minionName, acting),
                  },
                } as unknown as { text: string },
              ],
            },
          ],
          config: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName },
              },
            },
          },
        }),
        11000,
        `[tts:${model}]`
      );

      const part = resp.candidates?.[0]?.content?.parts?.[0];
      const rawBase64 = part?.inlineData?.data;
      const rawMime = part?.inlineData?.mimeType || 'audio/wav';
      if (!rawBase64) {
        throw new Error('TTS returned empty audio payload.');
      }

      const normalized = validateAndNormalizeAudioPayload(rawBase64, rawMime);
      return {
        audioBase64: normalized.audioBase64,
        audioMimeType: normalized.audioMimeType,
        ttsModel: model,
      };
    } catch (err) {
      lastErr = err;
      const msg = err instanceof Error ? err.message : String(err);
      console.warn(`[api/minion-speak] TTS attempt ${i + 1} (${model}) failed:`, msg);
      markModelCooldown(model, msg);
      if (i < attempts.length - 1 && backoffMs > 0 && !isModelOnCooldown(attempts[i + 1].model)) {
        await new Promise((resolve) => setTimeout(resolve, backoffMs));
      }
    }
  }

  // Tier 3 fallback: Clean gemini-3.8-live Voice Actor
  try {
    const pcmChunks: Buffer[] = [];
    const liveRes = await streamMinionAudioViaLive({
      ai,
      sessionId,
      minionName,
      ttsScript,
      acting,
      voiceName,
      isAborted: () => false,
      onPcmChunk: (pcmBase64) => {
        pcmChunks.push(Buffer.from(pcmBase64, 'base64'));
      },
    });
    const wav = wrapPcmAsWav(Buffer.concat(pcmChunks), 24000, 1, 16);
    return {
      audioBase64: wav.toString('base64'),
      audioMimeType: 'audio/wav',
      ttsModel: liveRes.ttsModel,
    };
  } catch (liveErr) {
    lastErr = liveErr;
    console.warn(
      '[api/minion-speak] Live actor fallback failed:',
      liveErr instanceof Error ? liveErr.message : String(liveErr)
    );
  }

  throw lastErr || new Error('Voice acting generation unavailable.');
}

interface CachedPcmEntry {
  pcmChunks: string[];
  totalBytes: number;
  ttsModel: string;
  cachedAt: number;
}

const AUDIO_PCM_CACHE_MAX = 24;
const AUDIO_PCM_CACHE_TTL_MS = 15 * 60 * 1000;
const audioPcmCache = new Map<string, CachedPcmEntry>();

function getCachedAudioPcm(key: string): CachedPcmEntry | null {
  const hit = audioPcmCache.get(key);
  if (!hit) return null;
  if (Date.now() - hit.cachedAt > AUDIO_PCM_CACHE_TTL_MS) {
    audioPcmCache.delete(key);
    return null;
  }
  // Refresh LRU order
  audioPcmCache.delete(key);
  audioPcmCache.set(key, hit);
  return hit;
}

function setCachedAudioPcm(key: string, entry: CachedPcmEntry) {
  if (entry.totalBytes < 1024 || entry.totalBytes > 432000 || entry.pcmChunks.length === 0) return;
  if (audioPcmCache.size >= AUDIO_PCM_CACHE_MAX) {
    const oldestKey = audioPcmCache.keys().next().value;
    if (oldestKey) audioPcmCache.delete(oldestKey);
  }
  audioPcmCache.set(key, entry);
}

async function streamMinionAudioPcm(params: {
  ai: GoogleGenAI;
  sessionId: string;
  minionName: MinionCompanionName;
  ttsScript: string;
  acting: ActingPerformanceDirection;
  voiceName: string;
  onPcmChunk: (pcmBase64: string, sampleRate: number) => void;
  isAborted: () => boolean;
}): Promise<{ ttsModel: string; totalBytes: number; outputTranscript?: string }> {
  const { ai, sessionId, minionName, ttsScript, acting, voiceName, onPcmChunk, isAborted } = params;
  const cacheKey = `${minionName}::${acting.emotion}::${ttsScript.trim()}`;
  const cached = getCachedAudioPcm(cacheKey);
  if (cached) {
    for (const chunkB64 of cached.pcmChunks) {
      if (isAborted()) {
        return { ttsModel: `${cached.ttsModel} (cached)`, totalBytes: 0 };
      }
      onPcmChunk(chunkB64, 24000);
    }
    return { ttsModel: `${cached.ttsModel} (cached)`, totalBytes: cached.totalBytes };
  }

  let lastErr: unknown;

  // 1. Primary + Secondary: Expressive Voice Design TTS streaming
  //    (gemini-3.8-flash-tts -> gemini-3.8-flash-lite-tts). Skips instantly if on quota cooldown.
  const models: string[] = ['gemini-3.8-flash-tts', 'gemini-3.8-flash-lite-tts'];
  for (let i = 0; i < models.length; i += 1) {
    const model = models[i];
    if (isModelOnCooldown(model)) {
      lastErr = new Error(`[tts-stream:${model}] skipped due to brief cooldown`);
      continue;
    }

    const textForModel =
      model === 'gemini-3.8-flash-tts' ? ttsScript : formatTtsScriptForSpokenActor(ttsScript);

    let chunkIndex = 0;
    let totalBytes = 0;
    let oddRemainder: Buffer | null = null;
    const capturedChunks: string[] = [];

    try {
      const responseStream = await withTimeout(
        ai.models.generateContentStream({
          model,
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: textForModel,
                  speechMetadata: {
                    style: buildTtsStylePrompt(minionName, acting),
                  },
                } as unknown as { text: string },
              ],
            },
          ],
          config: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName },
              },
            },
          },
        }),
        9000,
        `[tts-stream:${model}]`
      );

      for await (const chunk of responseStream) {
        if (isAborted()) {
          return { ttsModel: model, totalBytes };
        }
        const part = chunk.candidates?.[0]?.content?.parts?.[0];
        const b64 = part?.inlineData?.data;
        if (!b64) continue;

        let buf = Buffer.from(b64, 'base64');
        if (chunkIndex === 0 && buf.length > 44 && buf.slice(0, 4).toString('ascii') === 'RIFF') {
          buf = buf.slice(44);
        }
        chunkIndex += 1;

        if (oddRemainder) {
          buf = Buffer.concat([oddRemainder, buf]);
          oddRemainder = null;
        }
        if (buf.length % 2 === 1) {
          oddRemainder = buf.slice(buf.length - 1);
          buf = buf.slice(0, buf.length - 1);
        }
        if (buf.length === 0) continue;

        const outB64 = buf.toString('base64');
        totalBytes += buf.length;
        capturedChunks.push(outB64);
        onPcmChunk(outB64, 24000);
      }

      if (totalBytes < 512) {
        throw new Error(`Streaming TTS (${model}) produced insufficient audio bytes (${totalBytes}).`);
      }

      if (!isAborted() && totalBytes >= 1024) {
        setCachedAudioPcm(cacheKey, {
          pcmChunks: capturedChunks,
          totalBytes,
          ttsModel: model,
          cachedAt: Date.now(),
        });
      }
      return { ttsModel: model, totalBytes };
    } catch (err) {
      lastErr = err;
      const msg = err instanceof Error ? err.message : String(err);
      console.warn(`[api/minion-turn-stream] Streaming TTS (${model}) failed:`, msg);
      markModelCooldown(model, msg);
      if (totalBytes > 0 || isAborted()) {
        throw err;
      }
    }
  }

  // 2. Resilient Tier 3: Clean gemini-3.8-live Voice Actor (high availability, per-emotion systemInstruction, zero prompt leaks)
  const capturedLiveChunks: string[] = [];
  let liveEmittedBytes = 0;
  try {
    const res = await streamMinionAudioViaLive({
      ai,
      sessionId,
      minionName,
      ttsScript,
      acting,
      voiceName,
      onPcmChunk: (b64, sr) => {
        liveEmittedBytes += Buffer.byteLength(b64, 'base64');
        capturedLiveChunks.push(b64);
        onPcmChunk(b64, sr);
      },
      isAborted,
    });
    if (!isAborted() && res.totalBytes >= 1024) {
      setCachedAudioPcm(cacheKey, {
        pcmChunks: capturedLiveChunks,
        totalBytes: res.totalBytes,
        ttsModel: res.ttsModel,
        cachedAt: Date.now(),
      });
    }
    return res;
  } catch (liveErr) {
    lastErr = liveErr;
    const msg = liveErr instanceof Error ? liveErr.message : String(liveErr);
    console.warn(`[api/minion-turn-stream] Live actor (${minionName}) failed:`, msg);
    if (liveEmittedBytes > 0 || isAborted()) {
      throw liveErr;
    }
  }

  throw lastErr || new Error('Voice acting stream failed.');
}

async function generateMinionReplyPlan(params: {
  ai: GoogleGenAI;
  minionName: MinionCompanionName;
  history: ChatHistoryTurn[];
  transcript?: string;
  audioBase64?: string;
  audioMimeType?: string;
}): Promise<{
  emotion: MinionEmotion;
  confidence: number;
  response_text: string;
  tts_script: string;
  vocal_delivery: string;
  rhythm_pacing: string;
  intonation_contour: string;
  vocal_reaction_cue: string;
  ending_tone: string;
  animation: MinionAnimationKey;
  pitch_factor: number;
  userContextText: string;
  modelContextText: string;
}> {
  const { ai, minionName, history, transcript, audioBase64, audioMimeType } = params;
  const persona = MINION_PERSONAS[minionName];

  let resolvedTranscript = transcript?.trim() || '';
  if (!resolvedTranscript && audioBase64 && audioMimeType) {
    const transcribed = await transcribeUserAudio({
      ai,
      audioBase64,
      audioMimeType,
    });
    if (transcribed) {
      resolvedTranscript = transcribed;
    }
  }

  const userParts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }> = [];
  if (resolvedTranscript) {
    userParts.push({ text: resolvedTranscript });
  } else if (audioBase64 && audioMimeType) {
    userParts.push({
      inlineData: {
        mimeType: audioMimeType,
        data: audioBase64,
      },
    });
    userParts.push({
      text: 'Listen carefully to the meaning, exact details, and emotional tone of what the human just said in any language. Understand what a little kid like Bob would say back, classify the emotion, preserve all specific names/facts in heard_summary, and respond in short natural Minion-style speech.',
    });
  }

  const hasAudio = Boolean(!resolvedTranscript && audioBase64 && audioMimeType);
  const contents = buildNormalizedContents(history, userParts);
  const systemInstruction = getCachedPlannerInstruction(minionName);

  const responseSchema = {
    type: Type.OBJECT,
    properties: {
      emotion: {
        type: Type.STRING,
        enum: [
          'happy',
          'excited',
          'sad',
          'angry',
          'funny',
          'surprised',
          'confused',
          'curious',
          'scared',
          'neutral',
        ],
      },
      confidence: {
        type: Type.NUMBER,
        description: 'Emotion classification confidence score between 0.0 and 1.0.',
      },
      response_text: {
        type: Type.STRING,
        description:
          'Very short authentic Minion speech (1-2 snappy phrases, 4-11 words total, clear meaning, zero <laugh>/<gasp>/<breath> tags, no "Timmy").',
      },
      tts_script: {
        type: Type.STRING,
        description:
          'Same exact smooth words as response_text WITHOUT syllable-splitting hyphens (never write Ba-na-na or Hap-py), using natural punctuation only.',
      },
      vocal_delivery: {
        type: Type.STRING,
        description: 'Concise acting summary matching the emotion and Bob’s sweet playful warmth.',
      },
      acting_cue: {
        type: Type.STRING,
        description:
          'One compact 12-18 word direction covering warm playful musicality, natural pacing, pitch arcs, and emotional finish.',
      },
      animation: {
        type: Type.STRING,
        enum: [
          'big_smile_bounce',
          'jumping_happy',
          'concerned_slump',
          'grumpy_frown',
          'laughing_giggle',
          'shocked_gasp',
          'head_tilt_puzzled',
          'curious_lean',
          'scared_startle',
          'relaxed_idle',
        ],
      },
      pitch_factor: {
        type: Type.NUMBER,
        description: 'Minion cartoon varispeed factor around 1.36 (1.30 to 1.40).',
      },
      heard_summary: {
        type: Type.STRING,
        description:
          'Accurate 1-sentence record of what the user said/asked, preserving ALL concrete names, pets, numbers, places, and details for conversation memory.',
      },
    },
    required: [
      'emotion',
      'confidence',
      'response_text',
      'tts_script',
      'vocal_delivery',
      'acting_cue',
      'animation',
      'pitch_factor',
      'heard_summary',
    ],
  };

  let parsed: Partial<ModelEmotionPlan> = {};
  let usedLiveFallback = false;

  try {
    const planResp = await callTextModelWithRetry({
      ai,
      contents,
      systemInstruction,
      responseSchema,
      hasAudio,
    });
    parsed = parseModelJson(planResp.text);
  } catch (textErr) {
    const textMsg = textErr instanceof Error ? textErr.message : String(textErr);
    const pcm16k =
      !resolvedTranscript && audioBase64 && audioMimeType
        ? extractPcm16kFromWav(audioBase64, audioMimeType)
        : null;
    if (!resolvedTranscript && !pcm16k) {
      throw textErr;
    }
    console.warn('[api/minion-reply] Routing to gemini-3.8-live emotion planner:', textMsg);
    parsed = await callLiveModelPlan({
      ai,
      minionName,
      voiceName: persona.voiceName,
      history,
      userText: resolvedTranscript || undefined,
      pcm16k: pcm16k || undefined,
      systemInstruction,
    });
    usedLiveFallback = true;
  }

  const emotion: MinionEmotion = VALID_EMOTIONS.has(parsed.emotion as MinionEmotion)
    ? (parsed.emotion as MinionEmotion)
    : 'curious';

  const confidence =
    typeof parsed.confidence === 'number' && Number.isFinite(parsed.confidence)
      ? Math.max(0.1, Math.min(1, parsed.confidence))
      : 0.85;

  const animation: MinionAnimationKey = VALID_ANIMATIONS.has(parsed.animation as MinionAnimationKey)
    ? (parsed.animation as MinionAnimationKey)
    : EMOTION_TO_ANIMATION[emotion];

  const fb = PURE_MINION_FALLBACKS[emotion];
  let responseText = stripVocalTags(parsed.response_text || '');
  let ttsScript = (parsed.tts_script || responseText).trim();
  let vocalDelivery = (parsed.vocal_delivery || fb.style).trim();

  if (!responseText || isUnusableChatbotReply(responseText)) {
    if (usedLiveFallback) {
      responseText = fb.display;
      ttsScript = fb.tts;
      vocalDelivery = fb.style;
    } else {
      try {
        const retryResp = await callTextModelWithRetry({
          ai,
          contents: [
            ...contents,
            {
              role: 'model',
              parts: [{ text: JSON.stringify({ emotion, response_text: responseText }) }],
            },
            {
              role: 'user',
              parts: [
                {
                  text: 'Rewrite ONLY "response_text" and "tts_script" as Bob (sweet bouncy Minion): VERY SHORT (4-11 words, 1-2 punchy phrases), blending real Minionese ("Bello", "Para tú", "Papoy", "Kampaaai", "Looka", "Hehe") with your simple meaning. NEVER mention Timmy unless asked.',
                },
              ],
            },
          ],
          systemInstruction,
          responseSchema,
        });

        const retried = parseModelJson(retryResp.text);
        const retriedClean = stripVocalTags(retried.response_text || '');
        if (retriedClean && !isUnusableChatbotReply(retriedClean)) {
          responseText = retriedClean;
          ttsScript = (retried.tts_script || retriedClean).trim();
          if (retried.vocal_delivery?.trim()) {
            vocalDelivery = retried.vocal_delivery.trim();
          }
        } else {
          responseText = fb.display;
          ttsScript = fb.tts;
          vocalDelivery = fb.style;
        }
      } catch {
        responseText = fb.display;
        ttsScript = fb.tts;
        vocalDelivery = fb.style;
      }
    }
  }

  // Guarantee audio speaks the exact same utterance displayed in the speech bubble
  const normalizeWords = (s: string) =>
    stripVocalTags(s)
      .toLowerCase()
      .replace(/[-_]/g, '')
      .replace(/[^a-z0-9\s]/g, ' ')
      .trim()
      .split(/\s+/)
      .filter(Boolean);

  if (!ttsScript || isUnusableChatbotReply(ttsScript)) {
    ttsScript = responseText;
  } else {
    const bubbleWords = normalizeWords(responseText);
    const ttsWords = normalizeWords(ttsScript);
    if (
      bubbleWords.length > 0 &&
      Math.abs(bubbleWords.length - ttsWords.length) > Math.max(1, Math.floor(bubbleWords.length * 0.35))
    ) {
      ttsScript = responseText;
    }
  }

  const actingCueText = parsed.acting_cue?.trim();
  const defaultRhythm =
    emotion === 'confused' || emotion === 'curious'
      ? `Hesitant uneven pacing with a short puzzled pause before the ending question. ${persona.rhythmAndTempo}`
      : emotion === 'sad'
      ? `Gentle slowed tender pacing with a soft comforting sigh and unhurried pauses. ${persona.rhythmAndTempo}`
      : emotion === 'angry'
      ? 'Calm, unhurried, steady grounding pacing with gentle reassuring pauses — never rushed or excited.'
      : emotion === 'excited' || emotion === 'funny'
      ? `Lively uneven bursts with playful quick hops, infectious chuckles, and expressive vowel stretches. ${persona.rhythmAndTempo}`
      : persona.rhythmAndTempo;
  const defaultContour = actingCueText
    ? `${actingCueText} | Character contour: ${persona.intonationAndEndings}`
    : persona.intonationAndEndings;
  const defaultReaction =
    emotion === 'funny'
      ? persona.laughSignature
      : emotion === 'surprised' || emotion === 'scared'
      ? `Startled instant gasp right before the first syllable, dramatic chest-to-head swoop. (${persona.reactionStyles})`
      : emotion === 'angry'
      ? 'Soft calming breath and gentle reassuring warmth (never agitated or excited)'
      : persona.reactionStyles;
  const defaultEnding =
    emotion === 'confused' || emotion === 'curious'
      ? 'Uncertain upward questioning lift'
      : emotion === 'sad'
      ? 'Soft comforting downward trail'
      : emotion === 'angry'
      ? 'Calm, soft, steady reassuring finish'
      : emotion === 'excited'
      ? 'Bright soaring celebratory peak'
      : 'Playful expressive cartoon finish';

  const pitchFactor = persona.basePitch;
  const preservedUserTurn = resolvedTranscript
    ? resolvedTranscript.slice(0, 450)
    : (parsed.heard_summary || '[Spoke to Bob]').trim().slice(0, 450);

  return {
    emotion,
    confidence,
    response_text: responseText,
    tts_script: ttsScript,
    vocal_delivery: vocalDelivery,
    rhythm_pacing: parsed.rhythm_pacing?.trim() || defaultRhythm,
    intonation_contour: parsed.intonation_contour?.trim() || defaultContour,
    vocal_reaction_cue: parsed.vocal_reaction_cue?.trim() || defaultReaction,
    ending_tone: parsed.ending_tone?.trim() || defaultEnding,
    animation,
    pitch_factor: pitchFactor,
    userContextText: preservedUserTurn,
    modelContextText: responseText,
  };
}

function createServerGeminiClient(): { ai?: GoogleGenAI; keyMissing?: boolean } {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return { keyMissing: true };
  }
  return {
    ai: new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: { 'User-Agent': 'aistudio-build' },
      },
    }),
  };
}

function formatGeminiErrorDetails(err: unknown): { status: number; userMessage: string; raw: string } {
  const errMsg = err instanceof Error ? err.message : String(err);
  const isAuth =
    errMsg.includes('API_KEY_INVALID') ||
    errMsg.includes('PERMISSION_DENIED') ||
    /"code"\s*:\s*403\b/.test(errMsg) ||
    /\b403\s+Forbidden\b/i.test(errMsg);
  const isQuota =
    /"code"\s*:\s*429\b/.test(errMsg) ||
    /\b429\b/.test(errMsg) ||
    errMsg.includes('RESOURCE_EXHAUSTED');
  const isTimeout = errMsg.toLowerCase().includes('timed out');
  const userMessage = isAuth
    ? 'Voice service credentials need attention in Settings > Secrets.'
    : isQuota
    ? 'Voice service rate limit hit — please wait a few seconds and try again.'
    : isTimeout
    ? 'Request timed out — please try again.'
    : 'Voice service encountered a temporary error — please try again.';
  return {
    status: isTimeout ? 504 : isQuota ? 429 : isAuth ? 403 : 503,
    userMessage,
    raw: errMsg,
  };
}

function sendGeminiRouteError(res: Response, label: string, err: unknown) {
  const info = formatGeminiErrorDetails(err);
  console.error(`[${label}] Error:`, info.raw);
  return res.status(info.status).json({
    error: info.userMessage,
  });
}

export function createApiApp(): Express {
  const app = express();

  app.use(express.json({ limit: '4mb' }));

  app.post('/api/minion-reset', (req: Request, res: Response) => {
    const sessionId =
      typeof req.body?.sessionId === 'string' ? req.body.sessionId.trim().slice(0, 64) : '';
    if (sessionId) {
      sessionStore.delete(sessionId);
      closeLiveActorsForSession(sessionId);
    }
    return res.json({ ok: true });
  });

  // Emotion classification + Minionese response + animation plan
  app.post('/api/minion-reply', async (req: Request, res: Response) => {
    try {
      pruneExpiredSessions();

      const body = req.body as {
        sessionId?: unknown;
        minionName?: unknown;
        transcript?: unknown;
        audioBase64?: unknown;
        audioMimeType?: unknown;
      };

      const sessionId =
        typeof body?.sessionId === 'string' && /^[a-zA-Z0-9_-]{4,64}$/.test(body.sessionId)
          ? body.sessionId
          : 'default-session';

      const minionName: MinionCompanionName = 'Bob';

      const transcript =
        typeof body?.transcript === 'string' ? body.transcript.trim().slice(0, 600) : '';
      const audioBase64 =
        typeof body?.audioBase64 === 'string' ? body.audioBase64.trim() : '';
      const audioMimeType =
        typeof body?.audioMimeType === 'string' && /^audio\/[a-z0-9.+-]+/i.test(body.audioMimeType)
          ? body.audioMimeType.split(';')[0].trim()
          : 'audio/webm';

      if (!transcript && !audioBase64) {
        return res.status(400).json({ error: 'No message or voice input received.' });
      }

      const { ai, keyMissing } = createServerGeminiClient();
      if (keyMissing || !ai) {
        return res.status(503).json({
          error: 'Voice engine API key is not configured on the server.',
        });
      }

      const session = sessionStore.get(sessionId) || {
        turns: [],
        updatedAt: Date.now(),
      };

      const plan = await generateMinionReplyPlan({
        ai,
        minionName,
        history: session.turns.slice(-14),
        transcript: transcript || undefined,
        audioBase64: audioBase64 || undefined,
        audioMimeType,
      });

      session.turns.push(
        { role: 'user', text: plan.userContextText },
        { role: 'model', text: plan.modelContextText }
      );
      if (session.turns.length > 16) {
        session.turns = session.turns.slice(-16);
      }
      session.updatedAt = Date.now();
      sessionStore.set(sessionId, session);

      return res.json({
        emotion: plan.emotion,
        confidence: plan.confidence,
        response_text: plan.response_text,
        tts_script: plan.tts_script,
        vocal_delivery: plan.vocal_delivery,
        animation: plan.animation,
        pitch_factor: plan.pitch_factor,
      });
    } catch (err) {
      return sendGeminiRouteError(res, 'api/minion-reply', err);
    }
  });

  // Expressive cartoon TTS generation via gemini-3.8-flash-tts
  app.post('/api/minion-speak', async (req: Request, res: Response) => {
    try {
      const body = req.body as {
        minionName?: unknown;
        ttsScript?: unknown;
        spokenMinionese?: unknown;
        vocalDelivery?: unknown;
        voiceStyle?: unknown;
      };

      const minionName: MinionCompanionName = 'Bob';
      const persona = MINION_PERSONAS[minionName];

      const rawScript =
        typeof body?.ttsScript === 'string' && body.ttsScript.trim()
          ? body.ttsScript
          : typeof body?.spokenMinionese === 'string'
          ? body.spokenMinionese
          : '';
      const ttsScript = rawScript.trim().slice(0, 320);
      if (!ttsScript) {
        return res.status(400).json({ error: 'No Minion text to synthesize.' });
      }

      const rawDelivery =
        typeof body?.vocalDelivery === 'string' && body.vocalDelivery.trim()
          ? body.vocalDelivery
          : typeof body?.voiceStyle === 'string'
          ? body.voiceStyle
          : '';
      const vocalDelivery =
        rawDelivery.trim().slice(0, 220) ||
        'Playful bubbly cartoon kid with expressive pitch swings and warm reactions';

      const { ai, keyMissing } = createServerGeminiClient();
      if (keyMissing || !ai) {
        return res.status(503).json({
          error: 'Voice engine API key is not configured on the server.',
        });
      }

      const tts = await synthesizeMinionAudio({
        ai,
        minionName,
        ttsScript,
        acting: {
          emotion: 'happy',
          confidence: 0.9,
          vocalDelivery,
          rhythmPacing: persona.rhythmAndTempo,
          intonationContour: persona.intonationAndEndings,
          vocalReactionCue: 'Organic character expressiveness matching Bob',
          endingTone: 'Expressive animated cartoon ending',
        },
        voiceName: persona.voiceName,
      });

      return res.json({
        audioBase64: tts.audioBase64,
        audioMimeType: tts.audioMimeType,
        ttsModel: tts.ttsModel,
      });
    } catch (err) {
      return sendGeminiRouteError(res, 'api/minion-speak', err);
    }
  });

  // Unified low-latency NDJSON turn endpoint: plans emotion + reply and immediately streams TTS audio chunks
  app.post('/api/minion-turn-stream', async (req: Request, res: Response) => {
    let clientClosed = false;
    res.on('close', () => {
      if (!res.writableEnded) {
        clientClosed = true;
      }
    });

    const writeEvent = (payload: Record<string, unknown>) => {
      if (clientClosed || res.writableEnded) return;
      res.write(`${JSON.stringify(payload)}\n`);
    };

    try {
      pruneExpiredSessions();

      const body = req.body as {
        sessionId?: unknown;
        minionName?: unknown;
        transcript?: unknown;
        audioBase64?: unknown;
        audioMimeType?: unknown;
      };

      const sessionId =
        typeof body?.sessionId === 'string' && /^[a-zA-Z0-9_-]{4,64}$/.test(body.sessionId)
          ? body.sessionId
          : 'default-session';

      const minionName: MinionCompanionName = 'Bob';
      const persona = MINION_PERSONAS[minionName];

      const transcript =
        typeof body?.transcript === 'string' ? body.transcript.trim().slice(0, 600) : '';
      const audioBase64 =
        typeof body?.audioBase64 === 'string' ? body.audioBase64.trim() : '';
      const audioMimeType =
        typeof body?.audioMimeType === 'string' && /^audio\/[a-z0-9.+-]+/i.test(body.audioMimeType)
          ? body.audioMimeType.split(';')[0].trim()
          : 'audio/webm';

      if (!transcript && !audioBase64) {
        return res.status(400).json({ error: 'No message or voice input received.' });
      }

      const { ai, keyMissing } = createServerGeminiClient();
      if (keyMissing || !ai) {
        return res.status(503).json({
          error: 'Voice engine API key is not configured on the server.',
        });
      }

      res.status(200);
      res.setHeader('Content-Type', 'application/x-ndjson; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.setHeader('X-Accel-Buffering', 'no');
      if (typeof res.flushHeaders === 'function') {
        res.flushHeaders();
      }

      const session = sessionStore.get(sessionId) || {
        turns: [],
        updatedAt: Date.now(),
      };
      const myTurnToken = (session.activeTurnToken || 0) + 1;
      session.activeTurnToken = myTurnToken;
      session.updatedAt = Date.now();
      sessionStore.set(sessionId, session);

      const isSupersededOrClosed = () =>
        clientClosed || session.activeTurnToken !== myTurnToken;

      // Only pre-warm Live Voice Actor if both primary TTS streaming tiers are currently on cooldown
      if (isModelOnCooldown('gemini-3.8-flash-tts') && isModelOnCooldown('gemini-3.8-flash-lite-tts')) {
        const continuitySummary =
          session.activeMinion === minionName && session.lastEmotion
            ? `Previous emotion: ${session.lastEmotion} (${session.lastDelivery || 'Minion-style'}).`
            : undefined;
        warmLiveActorSession({
          ai,
          sessionId,
          minionName,
          continuityNote: continuitySummary,
        });
      }

      const plan = await generateMinionReplyPlan({
        ai,
        minionName,
        history: session.turns.slice(-14),
        transcript: transcript || undefined,
        audioBase64: audioBase64 || undefined,
        audioMimeType,
      });

      if (isSupersededOrClosed()) {
        if (!res.writableEnded) res.end();
        return;
      }

      const previousEmotion =
        session.activeMinion === minionName ? session.lastEmotion : undefined;
      const previousDelivery =
        session.activeMinion === minionName ? session.lastDelivery : undefined;

      session.turns.push(
        { role: 'user', text: plan.userContextText },
        { role: 'model', text: plan.modelContextText }
      );
      if (session.turns.length > 16) {
        session.turns = session.turns.slice(-16);
      }
      session.activeMinion = minionName;
      session.lastEmotion = plan.emotion;
      session.lastDelivery = plan.vocal_delivery;
      session.updatedAt = Date.now();
      sessionStore.set(sessionId, session);

      const acting: ActingPerformanceDirection = {
        emotion: plan.emotion,
        confidence: plan.confidence,
        vocalDelivery: plan.vocal_delivery,
        rhythmPacing: plan.rhythm_pacing,
        intonationContour: plan.intonation_contour,
        vocalReactionCue: plan.vocal_reaction_cue,
        endingTone: plan.ending_tone,
        previousEmotion,
        previousDelivery,
      };

      // Emit plan metadata immediately so frontend clears "Thinking...", reacts emotionally, and prepares playback
      writeEvent({
        type: 'plan',
        emotion: plan.emotion,
        confidence: plan.confidence,
        response_text: plan.response_text,
        tts_script: plan.tts_script,
        vocal_delivery: plan.vocal_delivery,
        animation: plan.animation,
        pitch_factor: plan.pitch_factor,
      });

      // Immediately stream acted PCM chunks from persistent Live Voice Actor in the same response
      let seq = 0;
      let streamedAnyChunk = false;
      try {
        const streamRes = await streamMinionAudioPcm({
          ai,
          sessionId,
          minionName,
          ttsScript: plan.tts_script,
          acting,
          voiceName: persona.voiceName,
          isAborted: isSupersededOrClosed,
          onPcmChunk: (pcmBase64, sampleRate) => {
            if (isSupersededOrClosed()) return;
            streamedAnyChunk = true;
            writeEvent({
              type: 'audio_chunk',
              seq: seq++,
              sampleRate,
              pcmBase64,
            });
          },
        });
        if (isSupersededOrClosed()) {
          if (!res.writableEnded) res.end();
          return;
        }
        writeEvent({
          type: 'done',
          mode: 'stream',
          ttsModel: streamRes.ttsModel,
          totalBytes: streamRes.totalBytes,
          outputTranscript: streamRes.outputTranscript || undefined,
        });
      } catch (streamErr) {
        if (isSupersededOrClosed()) {
          if (!res.writableEnded) res.end();
          return;
        }
        if (streamedAnyChunk) {
          const info = formatGeminiErrorDetails(streamErr);
          console.error('[api/minion-turn-stream] Stream interrupted:', info.raw);
          writeEvent({ type: 'error', error: info.userMessage });
        } else {
          // Stream failed before emitting audio — fall back seamlessly to unary synthesis
          const tts = await synthesizeMinionAudio({
            ai,
            sessionId,
            minionName,
            ttsScript: plan.tts_script,
            acting,
            voiceName: persona.voiceName,
          });
          if (isSupersededOrClosed()) {
            if (!res.writableEnded) res.end();
            return;
          }
          writeEvent({
            type: 'audio_wav',
            audioBase64: tts.audioBase64,
            audioMimeType: tts.audioMimeType,
            ttsModel: tts.ttsModel,
          });
          writeEvent({
            type: 'done',
            mode: 'unary',
            ttsModel: tts.ttsModel,
          });
        }
      }

      if (!res.writableEnded) {
        res.end();
      }
    } catch (err) {
      const info = formatGeminiErrorDetails(err);
      console.error('[api/minion-turn-stream] Error:', info.raw);
      if (res.headersSent) {
        writeEvent({ type: 'error', error: info.userMessage });
        if (!res.writableEnded) res.end();
      } else {
        return res.status(info.status).json({ error: info.userMessage });
      }
    }
  });

  return app;
}
