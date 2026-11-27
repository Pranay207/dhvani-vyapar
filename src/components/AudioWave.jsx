import React from 'react';

export default function AudioWave({ isListening, transcript }) {
  if (!isListening) return null;

  return (
    <div className="flex flex-col items-center justify-center my-4 p-4 bg-emerald-950/40 border border-emerald-500/30 rounded-2xl w-full max-w-lg mx-auto backdrop-blur-sm animate-pulse-ring">
      <div className="flex items-center gap-1.5 h-10 mb-2">
        <div className="w-1.5 bg-emerald-400 rounded-full wave-bar-1"></div>
        <div className="w-1.5 bg-emerald-400 rounded-full wave-bar-2"></div>
        <div className="w-1.5 bg-emerald-400 rounded-full wave-bar-3"></div>
        <div className="w-1.5 bg-emerald-400 rounded-full wave-bar-4"></div>
        <div className="w-1.5 bg-emerald-400 rounded-full wave-bar-5"></div>
        <div className="w-1.5 bg-emerald-400 rounded-full wave-bar-6"></div>
      </div>
      <p className="text-xs uppercase tracking-widest text-emerald-400 font-semibold mb-1">
        Listening... Speak naturally in Hindi or Hinglish
      </p>
      {transcript && (
        <p className="text-base font-medium text-slate-100 text-center italic mt-1 px-4 py-1.5 bg-slate-900/80 rounded-lg border border-slate-700/50">
          "{transcript}"
        </p>
      )}
    </div>
  );
}
