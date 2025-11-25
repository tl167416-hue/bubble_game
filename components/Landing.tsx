import React, { useState } from 'react';

interface LandingProps {
  onStart: (input: string) => void;
  isLoading: boolean;
}

const Landing: React.FC<LandingProps> = ({ onStart, isLoading }) => {
  const [input, setInput] = useState('');

  const presets = [
    { label: 'Happy', emoji: '😊' },
    { label: 'Calm', emoji: '😌' },
    { label: 'Sad', emoji: '😢' },
    { label: 'Stressed', emoji: '🤯' },
    { label: 'Anxious', emoji: '😰' },
    { label: 'Angry', emoji: '😠' },
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (input.trim()) onStart(input);
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-6 text-center text-white relative z-10">
      <div className="max-w-md w-full glass-panel p-8 rounded-2xl animate-[fadeIn_1s_ease-out]">
        <h1 className="text-4xl font-thin mb-2 tracking-wider">MindBubbles</h1>
        <p className="text-gray-300 mb-8 font-light">Visualize and release your emotions.</p>

        <h2 className="text-xl mb-6 font-medium">How are you feeling right now?</h2>

        <form onSubmit={handleSubmit} className="mb-8">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type here (e.g., 'Work is too much')"
            className="w-full bg-white/10 border border-white/20 rounded-lg p-4 text-white placeholder-gray-400 focus:outline-none focus:border-white/50 transition-colors mb-4 text-lg"
            disabled={isLoading}
          />
          <button
            type="submit"
            disabled={!input.trim() || isLoading}
            className={`w-full py-3 rounded-lg font-semibold tracking-wide transition-all duration-300 ${
              input.trim() && !isLoading
                ? 'bg-white text-gray-900 hover:bg-gray-100 shadow-lg transform hover:-translate-y-0.5' 
                : 'bg-white/20 text-gray-400 cursor-not-allowed'
            }`}
          >
            {isLoading ? 'Analyzing...' : 'Begin Session'}
          </button>
        </form>

        <div className="flex flex-wrap justify-center gap-3">
          {presets.map((preset) => (
            <button
              key={preset.label}
              onClick={() => onStart(preset.label)}
              disabled={isLoading}
              className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-white/10 hover:bg-white/20 transition-all hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <span>{preset.emoji}</span>
              <span className="text-sm font-medium">{preset.label}</span>
            </button>
          ))}
        </div>
      </div>
      
      {/* Background Decor */}
      <div className="absolute top-0 left-0 w-full h-full -z-10 overflow-hidden pointer-events-none">
          <div className="absolute top-1/4 left-1/4 w-64 h-64 bg-purple-500/20 rounded-full blur-3xl animate-pulse"></div>
          <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-blue-500/20 rounded-full blur-3xl animate-pulse delay-1000"></div>
      </div>
    </div>
  );
};

export default Landing;