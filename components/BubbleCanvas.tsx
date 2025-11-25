
import React, { useRef, useEffect, useState, useCallback } from 'react';
import { EmotionTheme, PhysicsProfile } from '../types';
import { audioService } from '../services/audioService';

interface BubbleCanvasProps {
  theme: EmotionTheme;
  guidancePhrases: string[];
  onPop: () => void;
  onBreakthrough: () => void;
  isBreakthrough: boolean;
}

class Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
  type: 'confetti' | 'smoke' | 'shards' | 'droplets' | 'ripple' | 'icon';
  size: number;
  rotation: number;
  rotationSpeed: number;
  icon?: string;

  constructor(x: number, y: number, color: string, type: 'confetti' | 'smoke' | 'shards' | 'droplets' | 'ripple' | 'icon', icon?: string) {
    this.x = x;
    this.y = y;
    this.type = type;
    this.color = color;
    this.life = 1.0;
    this.rotation = Math.random() * Math.PI * 2;
    this.rotationSpeed = (Math.random() - 0.5) * 0.2;
    this.icon = icon;

    const angle = Math.random() * Math.PI * 2;
    const speed = Math.random() * (type === 'shards' ? 8 : 4) + 1;

    // Comfort Icons float slowly
    if (type === 'icon') {
        this.vx = (Math.random() - 0.5) * 1;
        this.vy = (Math.random() - 0.5) * 1;
        this.size = 40 + Math.random() * 40;
        this.life = 0; // Fade in
    } else {
        this.vx = Math.cos(angle) * speed;
        this.vy = Math.sin(angle) * speed;
        this.size = Math.random() * 5 + 3;
    }

    if (type === 'droplets') {
      this.vy = Math.abs(this.vy); // Falls down
    }
  }

  update() {
    this.x += this.vx;
    this.y += this.vy;
    
    if (this.type === 'icon') {
        // Icon logic (float forever)
        this.x += Math.sin(Date.now() * 0.001 + this.x) * 0.5;
        this.life = Math.min(this.life + 0.01, 0.6); // Cap opacity at 0.6
        if (this.x < -100 || this.x > window.innerWidth + 100) this.vx *= -1;
        if (this.y < -100 || this.y > window.innerHeight + 100) this.vy *= -1;
    } else {
        // Standard particle decay
        this.rotation += this.rotationSpeed;
        this.life -= 0.02;

        if (this.type === 'confetti' || this.type === 'shards') {
            this.vy += 0.15; // Gravity
            this.vx *= 0.95;
        } else if (this.type === 'droplets') {
            this.vy += 0.2;
        } else if (this.type === 'smoke') {
            this.vy -= 0.05;
            this.vx *= 0.9;
        } else if (this.type === 'ripple') {
            this.size += 0.5; // Expand
            this.life -= 0.01; // Fade slow
        }
    }
  }

  draw(ctx: CanvasRenderingContext2D) {
    ctx.save();
    ctx.globalAlpha = this.life;
    ctx.translate(this.x, this.y);
    
    if (this.type === 'icon' && this.icon) {
        ctx.font = `${this.size}px Arial`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(this.icon, 0, 0);
    } else {
        ctx.fillStyle = this.color;
        ctx.rotate(this.rotation);

        if (this.type === 'shards') {
            ctx.beginPath();
            ctx.moveTo(0, -this.size);
            ctx.lineTo(this.size, this.size);
            ctx.lineTo(-this.size, this.size);
            ctx.fill();
        } else if (this.type === 'confetti') {
            ctx.fillRect(-this.size/2, -this.size/2, this.size, this.size);
        } else if (this.type === 'ripple') {
            ctx.strokeStyle = this.color;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(0, 0, this.size, 0, Math.PI * 2);
            ctx.stroke();
        } else {
            ctx.beginPath();
            ctx.arc(0, 0, this.size, 0, Math.PI * 2);
            ctx.fill();
        }
    }
    
    ctx.restore();
    ctx.globalAlpha = 1.0;
  }
}

class Bubble {
  x: number;
  y: number;
  baseRadius: number;
  radius: number;
  vx: number;
  vy: number;
  color: string;
  physics: PhysicsProfile;
  wobbleOffset: number;
  shape: 'circle' | 'teardrop' | 'jagged' | 'squashed' | 'droplet';
  emoji: string;
  theme: EmotionTheme;
  isRelief: boolean;

  constructor(canvasWidth: number, canvasHeight: number, theme: EmotionTheme, isBreakthrough: boolean) {
    this.theme = theme;
    this.isRelief = isBreakthrough;
    
    if (this.isRelief) {
        // HEALED STATE: 
        // Speed approx 0.5x normal (Normal ~4.0, Healed ~2.0)
        // Gravity gentle rise (-1.0)
        this.physics = { speed: 2.0, growthRate: 0.05, wobble: 0.5, gravity: -1.0, spawnRate: 10, viscosity: 0.98 }; 
        this.shape = 'circle'; // Transparent Circle
        this.emoji = '✨';
        this.color = '#FFFFFF';
    } else {
        this.physics = theme.physics;
        this.shape = theme.shape;
        this.emoji = theme.bubbleEmoji;
        this.color = theme.bubbleColors[Math.floor(Math.random() * theme.bubbleColors.length)];
    }

    this.baseRadius = 30 + Math.random() * 30;
    this.radius = this.baseRadius;
    this.wobbleOffset = Math.random() * 1000;
    
    // Spawn Logic
    if (this.physics.gravity > 0) { // Falling 
      this.x = Math.random() * canvasWidth;
      this.y = -this.radius * 2;
    } else if (this.physics.gravity < 0) { // Rising 
      this.x = Math.random() * canvasWidth;
      this.y = canvasHeight + this.radius * 2;
    } else { // Floating 
      this.x = Math.random() * canvasWidth;
      this.y = Math.random() * canvasHeight;
    }

    this.vx = (Math.random() - 0.5) * this.physics.speed;
    this.vy = (Math.random() - 0.5) * this.physics.speed;

    if (Math.abs(this.physics.gravity) > 0.5) {
      this.vy = (this.physics.gravity > 0 ? 1 : -1) * (Math.random() * this.physics.speed * 0.5 + 0.5);
    }
  }

  update(time: number) {
    this.x += this.vx;
    this.y += this.vy;
    
    const wobbleAmp = this.physics.wobble;
    this.x += Math.sin(time * 0.002 + this.wobbleOffset) * (wobbleAmp * 0.05);

    // ANGRY: Strict Shake/Vibration on X-axis using Sin Wave
    if (this.physics.shakeAmp && !this.isRelief) {
        this.x += Math.sin(time * 0.05 + this.wobbleOffset) * this.physics.shakeAmp; 
    }

    // Jitter
    if (this.physics.jitter && !this.isRelief) {
      this.x += (Math.random() - 0.5) * this.physics.jitter;
      this.y += (Math.random() - 0.5) * this.physics.jitter;
    }

    // Pulse
    if (this.physics.pulseSpeed && !this.isRelief) {
      this.radius = this.baseRadius + Math.sin(time * 0.005 + this.wobbleOffset) * (this.baseRadius * 0.15);
    } else {
      this.radius += this.physics.growthRate;
    }

    this.vy += this.physics.gravity * 0.02;
    this.vx *= this.physics.viscosity;
    
    if (this.theme.name === 'angry' && !this.isRelief) {
      if (this.x < 0 || this.x > window.innerWidth) this.vx *= -1;
    }
  }

  draw(ctx: CanvasRenderingContext2D, time: number) {
    ctx.save();
    
    // "Happy" bubbles are circular but keep the Holographic Chameleon look.
    // "Healed" (Relief) bubbles are circular but Transparent/Clear.
    const isHappyHolographic = this.theme.name === 'happy' && !this.isRelief;
    const isHealedTransparent = this.isRelief;

    ctx.beginPath();
    
    if (this.shape === 'teardrop') {
      const r = this.radius;
      ctx.moveTo(this.x, this.y - r * 1.5);
      ctx.bezierCurveTo(this.x + r, this.y - r * 0.5, this.x + r, this.y + r * 0.5, this.x, this.y + r * 0.8);
      ctx.bezierCurveTo(this.x - r, this.y + r * 0.5, this.x - r, this.y - r * 0.5, this.x, this.y - r * 1.5);
    } else if (this.shape === 'droplet') {
      // Rotated teardrop pointing UP
      const r = this.radius;
      ctx.moveTo(this.x, this.y + r * 1.5); 
      ctx.bezierCurveTo(this.x - r, this.y + r * 0.5, this.x - r, this.y - r * 0.5, this.x, this.y - r * 0.8);
      ctx.bezierCurveTo(this.x + r, this.y - r * 0.5, this.x + r, this.y + r * 0.5, this.x, this.y + r * 1.5);
    } else if (this.shape === 'jagged') {
      const spikes = 12;
      const outerRadius = this.radius;
      const innerRadius = this.radius * 0.8; // Sharper spikes
      for (let i = 0; i < spikes; i++) {
        const angle = (i / spikes) * Math.PI * 2;
        const r = i % 2 === 0 ? outerRadius : innerRadius;
        const px = this.x + Math.cos(angle) * r;
        const py = this.y + Math.sin(angle) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    } else if (this.shape === 'squashed') {
      ctx.ellipse(this.x, this.y, this.radius * 1.2, this.radius * 0.8, 0, 0, Math.PI * 2);
    } else {
      ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    }

    const grad = ctx.createRadialGradient(
      this.x - this.radius * 0.3, 
      this.y - this.radius * 0.3, 
      this.radius * 0.1, 
      this.x, 
      this.y, 
      this.radius
    );
    
    if (isHappyHolographic) {
        // HOLOGRAPHIC DYNAMIC COLOR (Chameleon effect) for HAPPY state
        const hue = (this.wobbleOffset + time * 0.05) % 360;
        
        grad.addColorStop(0, `hsla(${hue}, 100%, 95%, 0.9)`); // Highlight
        grad.addColorStop(0.5, `hsla(${hue}, 80%, 70%, 0.4)`); // Body color
        grad.addColorStop(1, `hsla(${(hue + 30) % 360}, 100%, 60%, 0.1)`); // Edge
        
        ctx.fillStyle = grad;
        
        ctx.shadowColor = `hsla(${hue}, 100%, 50%, 0.8)`;
        ctx.shadowBlur = 15;
        
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
        ctx.lineWidth = 1.5;

    } else if (isHealedTransparent) {
        // TRANSPARENT / CLEAR SOAP BUBBLE style for HEALED state
        grad.addColorStop(0, 'rgba(255, 255, 255, 0.3)'); // Gloss
        grad.addColorStop(1, 'rgba(255, 255, 255, 0.05)'); // Clear center
        
        ctx.fillStyle = grad;
        
        // Soft white glow
        ctx.shadowColor = 'rgba(255, 255, 255, 0.8)';
        ctx.shadowBlur = 10;

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.lineWidth = 1;

    } else {
        // Standard colored bubbles for other emotions
        grad.addColorStop(0, 'rgba(255, 255, 255, 0.9)'); 
        grad.addColorStop(0.3, this.color);
        grad.addColorStop(1, 'rgba(255, 255, 255, 0.1)');
        ctx.fillStyle = grad;
        ctx.shadowBlur = 0;
        
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
        ctx.lineWidth = 2;
    }

    ctx.fill();
    ctx.stroke();

    // Emoji Text
    ctx.font = `${Math.floor(this.radius * 0.7)}px Arial`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    
    // TEXT ALWAYS WHITE
    ctx.fillStyle = '#FFFFFF';
    
    // Add text shadow for readability
    ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
    ctx.shadowBlur = 4;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 1;

    ctx.fillText(this.emoji, this.x, this.y + (this.shape === 'teardrop' || this.shape === 'droplet' ? this.radius * 0.2 : 0));

    ctx.restore();
  }

  contains(mx: number, my: number) {
    const dx = this.x - mx;
    const dy = this.y - my;
    return (dx * dx + dy * dy) < (this.radius * this.radius * 1.3);
  }

  isOffScreen(width: number, height: number) {
    return (this.y < -200 || this.y > height + 200 || this.x < -200 || this.x > width + 200);
  }
}

const BubbleCanvas: React.FC<BubbleCanvasProps> = ({ theme, guidancePhrases, onPop, onBreakthrough, isBreakthrough }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const bubblesRef = useRef<Bubble[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const requestRef = useRef<number>();
  const frameCountRef = useRef<number>(0);
  const popCountRef = useRef<number>(0);
  const [overlayText, setOverlayText] = useState<string | null>(null);
  const overlayTimeoutRef = useRef<number>();

  const overlayPositionClass = theme.physics.gravity > 0 ? 'bottom-[20%]' : 'top-[20%]';

  // --- SPAWN COMFORT ICONS ---
  useEffect(() => {
    if (isBreakthrough && theme.comfortIcons) {
        // Spawn a few initial icons
        for(let i=0; i<5; i++) {
            const icon = theme.comfortIcons[Math.floor(Math.random() * theme.comfortIcons.length)];
            particlesRef.current.push(new Particle(Math.random() * window.innerWidth, Math.random() * window.innerHeight, '#FFF', 'icon', icon));
        }
    }
  }, [isBreakthrough, theme]);

  const showGuidance = useCallback(() => {
    if (isBreakthrough) {
        setOverlayText("You are doing great. Feel the relief.");
        return;
    }
    if (Math.random() > 0.6) { 
      const phrase = guidancePhrases[Math.floor(Math.random() * guidancePhrases.length)];
      setOverlayText(phrase);
      if (overlayTimeoutRef.current) clearTimeout(overlayTimeoutRef.current);
      overlayTimeoutRef.current = window.setTimeout(() => setOverlayText(null), 2500);
    }
  }, [guidancePhrases, isBreakthrough]);

  const handlePop = useCallback((x: number, y: number, color: string, isReliefBubble: boolean) => {
    audioService.playPop(theme, isBreakthrough); 
    onPop();
    showGuidance();
    
    // CATHARSIS: 20 Pops
    if (theme.isNegative && !isBreakthrough) {
        popCountRef.current += 1;
        if (popCountRef.current >= 20) {
            onBreakthrough();
        }
    }

    const pType = isBreakthrough ? 'ripple' : theme.particleType;
    const count = pType === 'shards' ? 12 : 8;
    for (let i = 0; i < count; i++) {
      particlesRef.current.push(new Particle(x, y, isBreakthrough ? '#FFF' : color, pType));
    }
  }, [onPop, showGuidance, theme, onBreakthrough, isBreakthrough]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', resize);
    resize();

    const animate = (time: number) => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      frameCountRef.current++;

      // Spawn Bubbles
      // High Density logic: If Healed/Breakthrough, spawn very frequently (every 15 frames)
      // Slightly reduced from 8/10 to 15 to be less manic but still lush
      const spawnInterval = isBreakthrough ? 15 : Math.floor(theme.physics.spawnRate);
      
      if (frameCountRef.current % spawnInterval === 0) {
        bubblesRef.current.push(new Bubble(canvas.width, canvas.height, theme, isBreakthrough));
      }

      // Update Bubbles
      for (let i = bubblesRef.current.length - 1; i >= 0; i--) {
        const b = bubblesRef.current[i];
        b.update(time);
        b.draw(ctx, time); // Pass time for dynamic visuals
        if (b.isOffScreen(canvas.width, canvas.height)) bubblesRef.current.splice(i, 1);
      }

      // Update Particles
      for (let i = particlesRef.current.length - 1; i >= 0; i--) {
        const p = particlesRef.current[i];
        p.update();
        p.draw(ctx);
        if (p.life <= 0 && p.type !== 'icon') {
          particlesRef.current.splice(i, 1);
        }
      }

      requestRef.current = requestAnimationFrame(animate);
    };

    requestRef.current = requestAnimationFrame(animate);

    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
      window.removeEventListener('resize', resize);
      if (overlayTimeoutRef.current) clearTimeout(overlayTimeoutRef.current);
    };
  }, [theme, handlePop, isBreakthrough]);

  const handleInteraction = (clientX: number, clientY: number) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = clientX - rect.left;
    const y = clientY - rect.top;

    for (let i = bubblesRef.current.length - 1; i >= 0; i--) {
      const b = bubblesRef.current[i];
      if (b.contains(x, y)) {
        handlePop(b.x, b.y, b.color, b.isRelief);
        bubblesRef.current.splice(i, 1);
        break; 
      }
    }
  };

  return (
    <div className="relative w-full h-full">
      <canvas
        ref={canvasRef}
        className="block w-full h-full cursor-pointer touch-none"
        onMouseDown={(e) => handleInteraction(e.clientX, e.clientY)}
        onTouchStart={(e) => {
           const touch = e.touches[0];
           handleInteraction(touch.clientX, touch.clientY);
        }}
      />
      <div 
        className={`pointer-events-none absolute left-0 right-0 text-center transition-opacity duration-700 ${overlayPositionClass} ${overlayText ? 'opacity-100' : 'opacity-0'}`}
      >
        <span className="inline-block px-8 py-4 rounded-2xl bg-white/10 backdrop-blur-xl text-white text-xl md:text-3xl font-light tracking-wide shadow-2xl" style={{ textShadow: '0 2px 4px rgba(0,0,0,0.5)' }}>
          {overlayText}
        </span>
      </div>
    </div>
  );
};

export default BubbleCanvas;
