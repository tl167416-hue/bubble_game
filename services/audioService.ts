
import { EmotionTheme, HealedAudioType } from '../types';

// --- MUSIC LIBRARY ---
// Public Domain / Creative Commons Attribution compatible URLs
const MUSIC_LIBRARY: Record<HealedAudioType, string> = {
  // HAPPY: Playful / Upbeat (Ukulele/Acoustic style)
  playful: 'https://upload.wikimedia.org/wikipedia/commons/6/6e/Ukulele_Strumming_C_Major.ogg', 
  // (Using a placeholder loop or similar upbeat Creative Commons track)
  
  // CALM: Meditation / Ambient (Deep Drone)
  meditation: 'https://upload.wikimedia.org/wikipedia/commons/c/c8/Erik_Satie_-_Gymnopédie_No._1.ogg',

  // SAD -> HEALED: Warm/Melancholic-Hopeful Piano
  piano_warm: 'https://upload.wikimedia.org/wikipedia/commons/a/ae/Chopin_-_Nocturne_Op_9_No_2_E_Flat_Major.ogg',
  
  // ANGRY/STRESSED -> HEALED: Bright/Calming Piano
  piano_gentle: 'https://upload.wikimedia.org/wikipedia/commons/3/36/Debussy_-_Arabesque_No._1.ogg',
  
  // ANXIOUS -> HEALED: Steady/Flowing Piano
  piano_steady: 'https://upload.wikimedia.org/wikipedia/commons/0/0e/Well-Tempered_Clavier_I_No._1_C_Major_Prelude.ogg'
};

// Pentatonic Scales
const PIANO_NOTES = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25, 587.33, 659.25]; // C Major
const GUITAR_NOTES = [196.00, 220.00, 246.94, 293.66, 329.63, 392.00]; // G Major / E Minor Pentatonic feel

class AudioService {
  private ctx: AudioContext | null = null;
  private droneGain: GainNode | null = null;
  private droneNodes: AudioNode[] = []; 
  
  // External Audio Player
  private backgroundMusic: HTMLAudioElement | null = null;
  private currentMusicType: string | null = null;
  
  private isMuted: boolean = false;

  private init() {
    if (!this.ctx) {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      this.ctx = new AudioContextClass();
    }
  }

  public async start() {
    this.init();
    if (this.ctx && this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }
  }

  public stop() {
    this.stopDrone();
    if (this.ctx) {
      this.ctx.close();
      this.ctx = null;
    }
  }

  // --- HELPER: ADSR ENVELOPE ---
  private createGainEnvelope(t: number, attack: number, decay: number, sustainLevel: number, release: number, duration: number): GainNode {
    const gain = this.ctx!.createGain();
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(1.0, t + attack);
    const safeSustain = Math.max(0.0001, sustainLevel);
    gain.gain.exponentialRampToValueAtTime(safeSustain, t + attack + decay);
    gain.gain.setValueAtTime(safeSustain, t + duration);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration + release);
    return gain;
  }

  // --- DRONE / AMBIENCE CONTROL ---
  public startDrone(theme: EmotionTheme, isBreakthrough: boolean = false) {
    if (this.isMuted) return;
    this.init();
    
    let targetAudioType: HealedAudioType | null = null;

    if (isBreakthrough) {
      // Healed State: specific piano track
      targetAudioType = theme.healedAudioType || 'piano_warm' as any;
    } else if (!theme.isNegative) {
      // Happy/Calm: immediate background music
      targetAudioType = theme.healedAudioType || null;
    }

    // 1. Handle External Music
    if (targetAudioType) {
      this.stopProceduralDrone(2.0); // Stop any drone
      this.playExternalMusic(targetAudioType);
    } else {
      // 2. Handle Procedural Drone (Negative emotions)
      this.stopExternalMusic(2.0); // Stop any music
      
      if (!this.ctx) return;
      if (this.droneGain) return; 

      const masterGain = this.ctx.createGain();
      masterGain.gain.value = 0.0;
      masterGain.connect(this.ctx.destination);
      this.droneGain = masterGain;

      this.playThemeDrone(theme, masterGain);

      // Fade In
      masterGain.gain.setTargetAtTime(0.3, this.ctx.currentTime, 2);
    }
  }

  public stopDrone(fadeOutTime: number = 1.0) {
    this.stopProceduralDrone(fadeOutTime);
    this.stopExternalMusic(fadeOutTime);
  }

  private stopProceduralDrone(fadeOutTime: number) {
    if (this.droneGain && this.ctx) {
      const oldGain = this.droneGain;
      const oldNodes = [...this.droneNodes];
      this.droneGain = null;
      this.droneNodes = [];

      oldGain.gain.setTargetAtTime(0, this.ctx.currentTime, fadeOutTime);
      setTimeout(() => {
        oldNodes.forEach(n => {
           try { (n as any).stop?.(); } catch(e){}
           n.disconnect();
        });
      }, fadeOutTime * 1000 + 200);
    }
  }

  private stopExternalMusic(fadeOutTime: number) {
    if (this.backgroundMusic) {
        const music = this.backgroundMusic;
        this.backgroundMusic = null;
        this.currentMusicType = null;
        
        const steps = 20;
        const intervalTime = (fadeOutTime * 1000) / steps;
        const stepVol = music.volume / steps;

        const fadeInterval = setInterval(() => {
            if (music.volume > stepVol) {
                music.volume -= stepVol;
            } else {
                music.pause();
                music.src = '';
                clearInterval(fadeInterval);
            }
        }, intervalTime);
    }
  }

  private playExternalMusic(type: HealedAudioType) {
      if (this.currentMusicType === type && this.backgroundMusic && !this.backgroundMusic.paused) return;

      if (this.backgroundMusic) {
          this.stopExternalMusic(1.0);
      }

      const url = MUSIC_LIBRARY[type];
      if (!url) return;
      
      const audio = new Audio(url);
      audio.loop = true;
      audio.volume = 0; 
      audio.crossOrigin = "anonymous";
      
      const playPromise = audio.play();
      if (playPromise !== undefined) {
          playPromise.then(() => {
              const targetVol = 0.6; 
              let vol = 0;
              const fade = setInterval(() => {
                  if (vol < targetVol) {
                      vol += 0.05;
                      audio.volume = Math.min(targetVol, vol);
                  } else {
                      clearInterval(fade);
                  }
              }, 200);
          }).catch(error => {
              console.warn("Autoplay prevented:", error);
          });
      }
      
      this.backgroundMusic = audio;
      this.currentMusicType = type;
  }

  private playThemeDrone(theme: EmotionTheme, output: GainNode) {
    if (!this.ctx) return;
    
    if (theme.name === 'stressed') {
      // STRESSED: Low Binaural Throb
      const osc1 = this.ctx.createOscillator();
      osc1.type = 'sine';
      osc1.frequency.value = 60; 
      
      const osc2 = this.ctx.createOscillator();
      osc2.type = 'sine';
      osc2.frequency.value = 63; // 3Hz beat
      
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 120;

      const gain = this.ctx.createGain();
      gain.gain.value = 0.5;
      
      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(gain);
      gain.connect(output);
      
      osc1.start();
      osc2.start();
      this.droneNodes.push(osc1, osc2, filter, gain);
    }
    else if (theme.name === 'sad') {
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = 65.41; 
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 150;
      osc.connect(filter);
      filter.connect(output);
      osc.start();
      this.droneNodes.push(osc, filter);
    } 
    else if (theme.name === 'angry') {
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = 40; 
      const osc2 = this.ctx.createOscillator();
      osc2.type = 'square';
      osc2.frequency.value = 42; 
      const gain = this.ctx.createGain();
      gain.gain.value = 0.3;
      osc.connect(gain);
      osc2.connect(gain);
      gain.connect(output);
      osc.start(); 
      osc2.start();
      this.droneNodes.push(osc, osc2, gain);
    }
    else {
      const osc = this.ctx.createOscillator();
      osc.type = theme.droneType as OscillatorType || 'square';
      osc.frequency.value = theme.droneFreq;
      const oscGain = this.ctx.createGain();
      oscGain.gain.value = 0.05;
      osc.connect(oscGain);
      oscGain.connect(output);
      osc.start();
      this.droneNodes.push(osc, oscGain);
    }
  }

  // --- INTERACTION SOUNDS ---

  public playPop(theme: EmotionTheme, isBreakthrough: boolean = false) {
    if (!this.ctx || this.isMuted) return;
    const t = this.ctx.currentTime;
    const master = this.ctx.createGain();
    master.connect(this.ctx.destination);

    // 1. HEALED STATE -> SYNTH PIANO NOTE
    if (isBreakthrough) {
      this.playPianoNote(master, t);
      return;
    }

    // 2. HAPPY -> GUITAR NOTE
    if (theme.name === 'happy') {
      this.playGuitarNote(master, t);
      return;
    }

    // 3. CALM -> CHIME / SINGING BOWL
    if (theme.name === 'calm') {
      this.playChimeNote(master, t);
      return;
    }

    // 4. STRESSED -> HEARTBEAT THUD
    if (theme.name === 'stressed') {
        const osc = this.ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(100, t);
        osc.frequency.exponentialRampToValueAtTime(50, t + 0.15);
        
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(0.8, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
        
        osc.connect(gain);
        gain.connect(master);
        osc.start(t);
        osc.stop(t + 0.3);
        return;
    }

    // 5. OTHER STATES
    if (theme.name === 'sad') {
       // Deep Thud
       const osc = this.ctx.createOscillator();
       osc.type = 'triangle';
       osc.frequency.setValueAtTime(120, t);
       osc.frequency.exponentialRampToValueAtTime(50, t+0.25);
       const gain = this.createGainEnvelope(t, 0.02, 0.15, 0.5, 0.2, 0.3);
       osc.connect(gain);
       gain.connect(master);
       osc.start(t);
       osc.stop(t+0.6);

    } else if (theme.name === 'angry') {
       // Snappy Crunch
       const osc = this.ctx.createOscillator();
       osc.type = 'sawtooth';
       osc.frequency.setValueAtTime(100, t);
       osc.frequency.exponentialRampToValueAtTime(10, t+0.1);
       const gain = this.createGainEnvelope(t, 0.005, 0.05, 0.05, 0.05, 0.1);
       osc.connect(gain);
       gain.connect(master);
       osc.start(t);
       osc.stop(t+0.2);

    } else {
       // Anxious Tick
       const osc = this.ctx.createOscillator();
       osc.type = 'square';
       osc.frequency.setValueAtTime(400, t);
       const gain = this.createGainEnvelope(t, 0.01, 0.05, 0.02, 0.01, 0.05);
       osc.connect(gain);
       gain.connect(master);
       osc.start(t);
       osc.stop(t+0.1);
    }
  }

  // GUITAR: Plucked String Simulation (Triangle + Lowpass Envelope)
  private playGuitarNote(output: GainNode, t: number) {
    if (!this.ctx) return;
    const freq = GUITAR_NOTES[Math.floor(Math.random() * GUITAR_NOTES.length)];
    
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.value = freq;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = 0; 
    filter.frequency.setValueAtTime(2000, t);
    filter.frequency.exponentialRampToValueAtTime(500, t + 0.2); // Pluck filter close

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.5, t + 0.01); // Sharp Attack
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.4); // Medium Decay

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(output);

    osc.start(t);
    osc.stop(t + 0.4);
  }

  // CHIME: Tibetan Bowl (Sine + Long Sustain)
  private playChimeNote(output: GainNode, t: number) {
    if (!this.ctx) return;
    // Harmonic series or random pleasant tone
    const freq = 300 + Math.random() * 100; 

    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = freq;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.4, t + 0.1); // Soft Attack
    gain.gain.setValueAtTime(0.3, t + 0.3); // Sustain
    gain.gain.exponentialRampToValueAtTime(0.001, t + 3.0); // Long Release

    osc.connect(gain);
    gain.connect(output);

    osc.start(t);
    osc.stop(t + 3.0);
  }

  // PIANO: Triangle + Sine
  private playPianoNote(output: GainNode, t: number) {
    if (!this.ctx) return;
    const freq = PIANO_NOTES[Math.floor(Math.random() * PIANO_NOTES.length)];
    
    const osc1 = this.ctx.createOscillator();
    osc1.type = 'triangle';
    osc1.frequency.value = freq;
    
    const osc2 = this.ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.value = freq;
    
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.3, t + 0.01); // Quick attack
    gain.gain.exponentialRampToValueAtTime(0.1, t + 0.5); // Decay
    gain.gain.exponentialRampToValueAtTime(0.001, t + 1.5); // Long release
    
    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(output);
    
    osc1.start(t);
    osc2.start(t);
    osc1.stop(t + 1.5);
    osc2.stop(t + 1.5);
  }

  public setMute(mute: boolean) {
    this.isMuted = mute;
    if (this.ctx) {
      if (mute) this.ctx.suspend();
      else this.ctx.resume();
    }
    if (this.backgroundMusic) {
        this.backgroundMusic.muted = mute;
    }
  }
}

export const audioService = new AudioService();
