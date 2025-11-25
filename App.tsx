import React, { useState } from 'react';
import Landing from './components/Landing';
import BubbleCanvas from './components/BubbleCanvas';
import Summary from './components/Summary';
import { AppState, AnalysisResult, BubbleStats } from './types';
import { analyzeEmotion } from './services/geminiService';
import { audioService } from './services/audioService';

const App: React.FC = () => {
  const [view, setView] = useState<AppState>(AppState.LANDING);
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [stats, setStats] = useState<BubbleStats>({ popped: 0, timeElapsed: 0 });
  const [isLoading, setIsLoading] = useState(false);
  const [isBreakthrough, setIsBreakthrough] = useState(false);

  const handleStart = async (input: string) => {
    setIsLoading(true);
    await audioService.start();
    
    const result = await analyzeEmotion(input);
    setAnalysis(result);
    setStats({ popped: 0, timeElapsed: 0 });
    
    // Check immediate start condition for Happy (or other positive states) if needed
    setIsBreakthrough(false); 
    
    setIsLoading(false);
    setView(AppState.EXPERIENCE);
    
    audioService.startDrone(result.theme, false);
  };

  const handlePop = () => {
    setStats(prev => ({ ...prev, popped: prev.popped + 1 }));
  };

  const handleBreakthrough = () => {
    if (isBreakthrough) return;
    setIsBreakthrough(true);
    if (analysis) {
        audioService.startDrone(analysis.theme, true); 
    }
  };

  const finishSession = () => {
    setView(AppState.SUMMARY);
    audioService.stopDrone();
  };

  const resetApp = () => {
    setAnalysis(null);
    setIsBreakthrough(false);
    setView(AppState.LANDING);
  };

  const getBackgroundStyle = () => {
    if (isBreakthrough) {
        return {
            // PASTEL RAINBOW GRADIENT for Healed state
            background: 'linear-gradient(120deg, #fdfbfb 0%, #ebedee 100%)', // Fallback
            backgroundImage: 'linear-gradient(to top, #a18cd1 0%, #fbc2eb 100%, #8fd3f4 100%)',
            backgroundSize: '200% 200%',
            animation: 'gradientBG 10s ease infinite',
            transition: 'background 2s ease-in-out'
        };
    }
    if (analysis && (view === AppState.EXPERIENCE || view === AppState.SUMMARY)) {
      return {
        background: analysis.theme.bgGradient,
        backgroundSize: '400% 400%',
        animation: 'gradientBG 15s ease infinite',
        transition: 'background 1s ease-in-out'
      };
    }
    return {
      background: 'radial-gradient(circle at center, #1a202c 0%, #000000 100%)',
    };
  };

  // ENFORCE WHITE TEXT EVERYWHERE with Shadow for readability
  const textColorClass = 'text-white drop-shadow-md';
  const glassClass = 'bg-white/10 border-white/20 text-white';

  return (
    <>
      <style>{`
        @keyframes gradientBG {
          0% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }
        /* Global Text Shadow for readability against bright backgrounds */
        .text-shadow-sm {
           text-shadow: 0 1px 2px rgba(0,0,0,0.5);
        }
      `}</style>
      <div 
        className={`w-full h-screen transition-all duration-1000 ease-in-out overflow-hidden relative ${textColorClass}`}
        style={getBackgroundStyle()}
      >
        {/* Background Watermark Icon */}
        {analysis && view !== AppState.LANDING && !isBreakthrough && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none overflow-hidden">
            <span 
              className="text-[50vh] select-none filter blur-sm transform scale-150 opacity-20"
              style={{ color: 'rgba(255,255,255,0.1)' }}
            >
              {analysis.theme.bgIcon}
            </span>
          </div>
        )}

        {/* Breakthrough Background Decor (Light Overlay) */}
        {isBreakthrough && (
             <div className="absolute inset-0 flex items-center justify-center pointer-events-none overflow-hidden animate-[fadeIn_2s]">
                <div className="absolute top-0 left-0 w-full h-full bg-white/30 mix-blend-overlay"></div>
             </div>
        )}

        {view === AppState.LANDING && (
          <Landing onStart={handleStart} isLoading={isLoading} />
        )}

        {view === AppState.EXPERIENCE && analysis && (
          <div className="relative w-full h-full animate-[fadeIn_1s_ease-out] z-10">
            <div className="absolute top-0 left-0 w-full p-6 flex justify-between items-center z-20 pointer-events-none">
               <div className={`px-5 py-2 rounded-full pointer-events-auto backdrop-blur-md border shadow-sm ${glassClass}`}>
                  <span className="font-semibold text-sm tracking-widest uppercase opacity-90 text-shadow-sm">
                    {isBreakthrough ? 'Healing' : analysis.emotion}
                  </span>
               </div>
               <button 
                 onClick={finishSession}
                 className={`px-6 py-2 rounded-full font-bold hover:scale-105 transition-all pointer-events-auto text-sm uppercase tracking-widest backdrop-blur-md border shadow-sm text-shadow-sm ${glassClass}`}
               >
                 Finish
               </button>
            </div>

            <BubbleCanvas 
              theme={analysis.theme} 
              guidancePhrases={analysis.guidancePhrases}
              onPop={handlePop}
              onBreakthrough={handleBreakthrough}
              isBreakthrough={isBreakthrough}
            />
          </div>
        )}

        {view === AppState.SUMMARY && analysis && (
          <Summary 
            stats={stats} 
            analysis={analysis} 
            onReset={resetApp} 
          />
        )}
      </div>
    </>
  );
};

export default App;