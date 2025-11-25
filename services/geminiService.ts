
import { GoogleGenAI, Type } from "@google/genai";
import { AnalysisResult, EmotionTheme } from "../types";

const apiKey = process.env.API_KEY || '';
let ai: GoogleGenAI | null = null;
if (apiKey) {
  ai = new GoogleGenAI({ apiKey });
}

// --- 6 DISTINCT THEMES ---
// PHYSICS UPDATE: Speed x1.5, SpawnRate decreased (for more density)
const THEMES: Record<string, EmotionTheme & { defaultGuidance: string[], defaultTip: string }> = {
  happy: {
    name: "happy",
    displayName: "Happiness",
    isNegative: false,
    healedAudioType: 'playful',
    primaryColor: "#FFFFFF",
    bubbleColors: ["#FFFFFF", "#E0F7FA", "#FCE4EC"], 
    // Vibrant Candy Mesh Gradient
    bgGradient: "radial-gradient(at 0% 0%, #F6E05E 0px, transparent 50%), radial-gradient(at 100% 0%, #F687B3 0px, transparent 50%), radial-gradient(at 100% 100%, #4FD1C5 0px, transparent 50%), radial-gradient(at 0% 100%, #68D391 0px, transparent 50%), #FFFFFF",
    bgIcon: "☀️",
    bubbleEmoji: "^_^",
    shape: "circle", 
    particleType: "confetti",
    // Physics 1.5x faster
    physics: { speed: 3.75, growthRate: 0.15, wobble: 0.5, gravity: -3.0, spawnRate: 25, viscosity: 0.98 },
    droneType: "sine",
    droneFreq: 523.25,
    defaultGuidance: ["You are glowing!", "Keep shining!", "Soak in the joy.", "Radiate positivity.", "This is your moment."],
    defaultTip: "Take a moment to write down exactly what made you smile today to anchor this feeling."
  },
  sad: {
    name: "sad",
    displayName: "Sadness",
    isNegative: true,
    healedAudioType: 'piano_warm',
    comfortIcons: ['🎹', '🎼', '🕊️', '☁️'],
    primaryColor: "#63B3ED",
    bubbleColors: ["#EBF8FF", "#90CDF4", "#63B3ED", "#4299E1"],
    // Deep Ocean / Rainy Window (Navy -> Charcoal)
    bgGradient: "radial-gradient(circle at 50% 30%, #2C5282 0%, #1A365D 50%, #000000 100%)",
    bgIcon: "🌧️",
    bubbleEmoji: "T_T",
    shape: "teardrop",
    particleType: "droplets",
    physics: { speed: 0.75, growthRate: 0.075, wobble: 0.1, gravity: 1.2, spawnRate: 40, viscosity: 0.92 },
    droneType: "cello",
    droneFreq: 110.00,
    defaultGuidance: ["It's okay to cry", "Let it flow", "You are safe", "This will pass", "Release the weight"],
    defaultTip: "Wrap yourself in a blanket or hug a pillow. Physical warmth can comfort emotional pain."
  },
  angry: {
    name: "angry",
    displayName: "Anger",
    isNegative: true,
    healedAudioType: 'piano_gentle',
    comfortIcons: ['🌿', '🍃', '🕊️', '🌲'],
    primaryColor: "#FC8181",
    bubbleColors: ["#FFF5F5", "#FC8181", "#F56565", "#E53E3E"],
    // Smoldering Ember / Magma (Diagonal Dark Red -> Black)
    bgGradient: "linear-gradient(135deg, #9B2C2C 0%, #4A0F0F 40%, #000000 100%)",
    bgIcon: "⚡",
    bubbleEmoji: ">_<",
    shape: "jagged",
    particleType: "shards",
    physics: { speed: 4.5, growthRate: 0.3, wobble: 0.0, gravity: -0.75, spawnRate: 26, viscosity: 1.0, shakeAmp: 15.0 }, 
    droneType: "sawtooth",
    droneFreq: 80,
    defaultGuidance: ["Breathe fire out", "Release the heat", "Unclench your jaw", "Let it shatter", "Cool down"],
    defaultTip: "Squeeze your hands into fists for 5 seconds, then release. Feel the tension leave."
  },
  anxious: {
    name: "anxious",
    displayName: "Anxiety",
    isNegative: true,
    healedAudioType: 'piano_steady',
    comfortIcons: ['🌊', '🐚', '🐬', '🌅'],
    primaryColor: "#D6BCFA",
    bubbleColors: ["#F0FFF4", "#9AE6B4", "#D6BCFA", "#B794F4"],
    // Glitchy Neon (Conic)
    bgGradient: "conic-gradient(from 0deg at 50% 50%, #2D3748 0%, #553C9A 50%, #22543D 100%)",
    bgIcon: "🌀",
    bubbleEmoji: "@_@",
    shape: "circle",
    particleType: "smoke",
    physics: { speed: 0.75, growthRate: 0.15, wobble: 20.0, gravity: 0, spawnRate: 16, viscosity: 0.9, jitter: 7.5 },
    droneType: "square",
    droneFreq: 180,
    defaultGuidance: ["One thing at a time", "Focus on now", "You are here", "Ground yourself", "Steady..."],
    defaultTip: "Name 3 things you can see, 2 things you can touch, and 1 thing you can hear."
  },
  stressed: {
    name: "stressed",
    displayName: "Stress",
    isNegative: true,
    healedAudioType: 'piano_gentle',
    comfortIcons: ['🧘', '🍵', '🌸', '✨'],
    primaryColor: "#ED8936",
    bubbleColors: ["#FEEBC8", "#FBD38D", "#ED8936", "#CBD5E0"],
    // Claustrophobia / Fog (Heavy Vignette)
    bgGradient: "radial-gradient(circle, #718096 0%, #2D3748 60%, #000000 100%)",
    bgIcon: "🧱",
    bubbleEmoji: "-_-",
    shape: "squashed",
    particleType: "smoke",
    physics: { speed: 0.45, growthRate: 0.3, wobble: 1.0, gravity: 0.3, spawnRate: 33, viscosity: 0.95, pulseSpeed: 0.15 },
    droneType: "binaural", 
    droneFreq: 60,
    defaultGuidance: ["Drop your shoulders", "Unfurrow your brow", "Just be", "Space to breathe", "Slow down"],
    defaultTip: "Do the 4-7-8 breathing: Inhale for 4, hold for 7, exhale for 8."
  },
  calm: {
    name: "calm",
    displayName: "Calmness",
    isNegative: false,
    healedAudioType: 'meditation',
    primaryColor: "#81E6D9",
    bubbleColors: ["#E6FFFA", "#B2F5EA", "#81E6D9", "#FBB6CE"],
    // Deep Zen / Aurora (Teal/Purple rotation)
    bgGradient: "conic-gradient(from 180deg at 50% 50%, #2C7A7B 0deg, #553C9A 120deg, #319795 240deg, #2C7A7B 360deg)",
    bgIcon: "✨",
    bubbleEmoji: "~_~",
    shape: "circle",
    particleType: "ripple",
    physics: { speed: 0.3, growthRate: 0.03, wobble: 0.5, gravity: 0, spawnRate: 66, viscosity: 0.99 },
    droneType: "wind", 
    droneFreq: 300,
    defaultGuidance: ["Peace is here", "Flow like water", "Gentle mind", "Soft thoughts", "Serenity"],
    defaultTip: "Simply observe your breath moving in and out without trying to change it."
  }
};

const KEYWORD_MAP: Record<string, string[]> = {
  happy: ['happy', 'good', 'great', 'fun', 'excited', 'joy', 'smile', '开心', '快乐', '棒', '笑', '喜', 'content', 'optimistic', 'lucky', 'glad', 'wonderful'],
  sad: ['sad', 'cry', 'down', 'depressed', 'grief', 'tears', 'upset', '难过', '想哭', '痛苦', '悲', 'heartbroken', 'lonely', 'blue', 'unhappy'],
  angry: ['angry', 'mad', 'hate', 'furious', 'rage', 'annoyed', 'grr', '生气', '愤怒', '讨厌', '恨', '火大', '气死', 'irritated', 'pissed'],
  anxious: ['anxious', 'nervous', 'worry', 'scared', 'panic', 'jittery', '焦虑', '紧张', '担心', '怕', 'fidgety', '烦', 'uneasy', 'dread'],
  stressed: ['stress', 'tired', 'busy', 'overwhelmed', 'heavy', 'pressure', '压力', '压抑', '累', '忙', 'heavy', 'exhausted', 'burnout', 'work'],
  calm: ['calm', 'peace', 'relax', 'zen', 'chill', 'quiet', '平静', '放松', '安', '静', 'okay', 'fine', 'neutral', 'good']
};

const detectEmotionLocally = (input: string): EmotionTheme | null => {
  const lowerInput = input.toLowerCase();
  // Exact match logic first
  for (const [emotion, keywords] of Object.entries(KEYWORD_MAP)) {
    if (keywords.some(k => lowerInput.includes(k))) {
      // Cast to include the extra fields
      return THEMES[emotion] as EmotionTheme;
    }
  }
  return null;
};

export const analyzeEmotion = async (input: string): Promise<AnalysisResult> => {
  const localTheme = detectEmotionLocally(input);
  
  // OPTIMIZATION: If we detected a clear keyword, skip the API to prevent 429 Quota errors
  // This ensures the app works perfectly for standard inputs even on free tier limits
  if (localTheme) {
    const extendedTheme = THEMES[localTheme.name];
    return {
      emotion: extendedTheme.displayName,
      theme: extendedTheme,
      guidancePhrases: extendedTheme.defaultGuidance,
      actionableTip: extendedTheme.defaultTip
    };
  }
  
  // If ambiguous, try API
  if (!ai || !apiKey) {
    console.warn("API Key missing, using fallback.");
    return getFallbackResult(input);
  }
  
  const modelId = "gemini-2.5-flash";
  
  const responseSchema = {
    type: Type.OBJECT,
    properties: {
      emotionCategory: { 
        type: Type.STRING, 
        description: "One of: happy, sad, angry, anxious, stressed, calm"
      },
      displayEmotion: { type: Type.STRING, description: "Display name." },
      guidancePhrases: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
        description: "5 short phrases."
      },
      actionableTip: { type: Type.STRING, description: "One specific tip." }
    },
    required: ["emotionCategory", "displayEmotion", "guidancePhrases", "actionableTip"]
  };

  const systemInstruction = `You are an emotional analysis AI. 
  Map input to: 'happy', 'sad', 'angry', 'anxious', 'stressed', 'calm'.
  If Happy: phrases must be JOYFUL (e.g., "You are glowing!").
  If Negative: phrases must be empathetic.
  Output JSON.`;

  try {
    const response = await ai.models.generateContent({
      model: modelId,
      contents: [{ role: 'user', parts: [{ text: input }] }],
      config: { 
        systemInstruction: systemInstruction,
        responseMimeType: "application/json", 
        responseSchema: responseSchema 
      }
    });

    const data = JSON.parse(response.text || "{}");
    
    // Validate returned category
    const category = data.emotionCategory?.toLowerCase() || 'calm';
    const matchedKey = Object.keys(THEMES).find(k => category.includes(k)) || 'calm';
    const finalTheme = THEMES[matchedKey];

    return {
      emotion: data.displayEmotion || finalTheme.displayName,
      theme: finalTheme,
      guidancePhrases: data.guidancePhrases || finalTheme.defaultGuidance,
      actionableTip: data.actionableTip || finalTheme.defaultTip
    };

  } catch (error: any) {
    // 429 = Resource Exhausted / Quota Limit
    if (error.status === 429 || error.message?.includes('429') || error.message?.includes('quota')) {
        console.warn("Gemini Quota Exceeded (429). Switching to offline mode.");
    } else {
        console.warn("Gemini Analysis failed. Switching to offline mode.", error);
    }
    
    return getFallbackResult(input);
  }
};

const getFallbackResult = (input: string): AnalysisResult => {
    // Try to detect again loosely or default to Calm
    const fallbackTheme = detectEmotionLocally(input) || THEMES.calm;
    const extendedTheme = THEMES[fallbackTheme.name];
    
    return {
      emotion: extendedTheme.displayName,
      theme: extendedTheme,
      guidancePhrases: extendedTheme.defaultGuidance,
      actionableTip: extendedTheme.defaultTip
    };
};
