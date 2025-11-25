
export enum AppState {
  LANDING = 'LANDING',
  ANALYZING = 'ANALYZING',
  EXPERIENCE = 'EXPERIENCE',
  SUMMARY = 'SUMMARY'
}

export interface PhysicsProfile {
  speed: number;
  growthRate: number;
  wobble: number;
  gravity: number; // Positive = falls, Negative = rises, 0 = floats
  spawnRate: number;
  viscosity: number; // 0-1, affects movement smoothness
  drift?: boolean; // For horizontal drift
  pulseSpeed?: number; // For stressed pulsing
  jitter?: number; // For anxious vibration
  shakeAmp?: number; // For angry vibration amplitude
}

// Updated keys to match the specific "Piano" requests and positive states
export type HealedAudioType = 
  | 'playful'       // Happy State (Immediate)
  | 'meditation'    // Calm State (Immediate)
  | 'piano_warm'    // Healed from Sad (Melancholic -> Hopeful)
  | 'piano_gentle'  // Healed from Angry/Stressed (Bright/Calming)
  | 'piano_steady'; // Healed from Anxiety (Flowing/Steady)

export interface EmotionTheme {
  name: string; // Internal key (happy, sad, etc)
  displayName: string; // Display text
  isNegative: boolean; // Triggers healing/catharsis mechanic
  primaryColor: string; // Hex for UI
  bubbleColors: string[]; // Array of Hex for gradients
  bgGradient: string; // CSS Gradient definition
  bgIcon: string; // Large background emoji/icon
  bubbleEmoji: string; // Emoji inside the bubble
  shape: 'circle' | 'teardrop' | 'jagged' | 'squashed' | 'droplet';
  particleType: 'confetti' | 'smoke' | 'shards' | 'droplets' | 'ripple';
  physics: PhysicsProfile;
  droneType: 'sine' | 'square' | 'sawtooth' | 'triangle' | 'custom_noise' | 'cello' | 'binaural' | 'wind';
  droneFreq: number;
  healedAudioType?: HealedAudioType; // Specific reward audio or background music
  comfortIcons?: string[]; // Icons to spawn when healed
  isDarkText?: boolean;
}

export interface AnalysisResult {
  emotion: string;
  theme: EmotionTheme;
  guidancePhrases: string[];
  actionableTip: string;
}

export interface BubbleStats {
  popped: number;
  timeElapsed: number;
}
