import React from 'react';
import { AnalysisResult, BubbleStats } from '../types';

interface SummaryProps {
  stats: BubbleStats;
  analysis: AnalysisResult;
  onReset: () => void;
}

const Summary: React.FC<SummaryProps> = ({ stats, analysis, onReset }) => {
  const isDark = analysis.theme.isDarkText;
  const cardBg = isDark ? 'bg-white/40 border-black/5' : 'bg-white/10 border-white/10';
  const statBg = isDark ? 'bg-white/60' : 'bg-white/5';
  
  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-6 text-center relative z-20">
      <div className={`max-w-lg w-full p-10 rounded-3xl animate-[fadeIn_0.5s_ease-out] backdrop-blur-xl border shadow-2xl ${cardBg}`}>
        <h2 className="text-4xl font-thin mb-8">Session Complete</h2>
        
        <div className="grid grid-cols-2 gap-6 mb-10">
          <div className={`p-6 rounded-2xl ${statBg}`}>
            <div className="text-4xl font-bold mb-1">{stats.popped}</div>
            <div className="text-xs uppercase tracking-widest opacity-70">Bubbles Cleared</div>
          </div>
          <div className={`p-6 rounded-2xl ${statBg}`}>
            <div className="text-4xl font-bold mb-1">{analysis.theme.bgIcon}</div>
            <div className="text-xs uppercase tracking-widest opacity-70">{analysis.emotion}</div>
          </div>
        </div>

        <div className={`text-left p-8 rounded-2xl mb-10 border-l-4 ${isDark ? 'bg-white/50 border-gray-800' : 'bg-white/10 border-white'}`}>
          <h3 className="text-lg font-bold mb-3 flex items-center gap-2 uppercase tracking-wide text-xs">
            Mindfulness Tip
          </h3>
          <p className="text-xl font-light italic leading-relaxed">
            "{analysis.actionableTip}"
          </p>
        </div>

        <button
          onClick={onReset}
          className={`px-10 py-4 rounded-full font-bold transition-transform hover:scale-105 shadow-xl ${isDark ? 'bg-gray-900 text-white' : 'bg-white text-gray-900'}`}
        >
          Start New Session
        </button>
      </div>
    </div>
  );
};

export default Summary;