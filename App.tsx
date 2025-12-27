
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { CHARACTERS } from './constants';
import { Character, CallStatus, AudioState } from './types';
import { GeminiLiveService } from './services/geminiLiveService';
import CharacterCard from './components/CharacterCard';
import AudioVisualizer from './components/AudioVisualizer';

const App: React.FC = () => {
  const [selectedCharacter, setSelectedCharacter] = useState<Character | null>(null);
  const [callStatus, setCallStatus] = useState<CallStatus>(CallStatus.IDLE);
  const [audioState, setAudioState] = useState<AudioState>({ isMuted: false, isSpeakerOn: true });
  const [inputVolume, setInputVolume] = useState(0);
  const [callDuration, setCallDuration] = useState(0);
  
  const geminiService = useRef<GeminiLiveService | null>(null);
  // Use any to avoid NodeJS.Timeout namespace error in browser environment
  const timerRef = useRef<any>(null);

  useEffect(() => {
    geminiService.current = new GeminiLiveService();
    return () => {
      geminiService.current?.disconnect();
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const handleStartCall = async (character: Character) => {
    setSelectedCharacter(character);
    setCallStatus(CallStatus.CONNECTING);
    setCallDuration(0);

    try {
      await geminiService.current?.connect(
        character.personality,
        character.voiceName,
        {
          onOpen: () => {
            setCallStatus(CallStatus.ACTIVE);
            if (timerRef.current) clearInterval(timerRef.current);
            timerRef.current = setInterval(() => {
              setCallDuration(prev => prev + 1);
            }, 1000);
          },
          onMessage: () => {},
          onClose: () => {
            handleEndCall();
          },
          onError: () => {
            setCallStatus(CallStatus.ERROR);
            setTimeout(() => setCallStatus(CallStatus.IDLE), 3000);
          },
          onVolumeChange: (vol) => {
            setInputVolume(vol);
          }
        }
      );
    } catch (error) {
      console.error('Failed to start call:', error);
      setCallStatus(CallStatus.ERROR);
      setTimeout(() => setCallStatus(CallStatus.IDLE), 3000);
    }
  };

  const handleEndCall = useCallback(async () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    await geminiService.current?.disconnect();
    setCallStatus(CallStatus.IDLE);
    setSelectedCharacter(null);
    setInputVolume(0);
  }, []);

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // UI Views
  if (callStatus === CallStatus.IDLE) {
    return (
      <div className="min-h-screen bg-[#0f172a] p-8 overflow-y-auto">
        <header className="max-w-6xl mx-auto mb-12 text-center">
          <h1 className="text-4xl md:text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-emerald-400 mb-4">
            Gemini Voice Hub
          </h1>
          <p className="text-slate-400 text-lg max-w-2xl mx-auto">
            Experience real-time conversations with distinct AI personalities powered by Gemini 2.5 Live.
          </p>
        </header>

        <main className="max-w-6xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {CHARACTERS.map(char => (
            <CharacterCard key={char.id} character={char} onSelect={handleStartCall} />
          ))}
        </main>

        <footer className="max-w-6xl mx-auto mt-16 text-center text-slate-500 text-sm">
          Built with Gemini 2.5 Native Audio • Low Latency AI Conversation
        </footer>
      </div>
    );
  }

  return (
    <div className={`fixed inset-0 z-50 flex flex-col items-center justify-between p-8 bg-gradient-to-b from-slate-900 via-slate-900 to-[#0f172a] overflow-hidden`}>
      {/* Top Section */}
      <div className="w-full flex justify-between items-start z-10">
        <div className="bg-white/5 backdrop-blur-md rounded-2xl p-4 border border-white/10">
          <h2 className="text-white text-xl font-bold">{selectedCharacter?.name}</h2>
          <p className="text-slate-400 text-sm">{selectedCharacter?.role}</p>
        </div>
        <div className="bg-white/5 backdrop-blur-md rounded-full px-4 py-2 border border-white/10">
          <div className="flex items-center space-x-2">
            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-white font-mono">{formatDuration(callDuration)}</span>
          </div>
        </div>
      </div>

      {/* Middle Section - Visualizer */}
      <div className="flex-1 flex flex-col items-center justify-center w-full">
        {callStatus === CallStatus.CONNECTING ? (
          <div className="flex flex-col items-center">
            <div className="w-24 h-24 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mb-6" />
            <p className="text-slate-300 text-xl font-medium animate-pulse">Establishing Connection...</p>
          </div>
        ) : (
          <AudioVisualizer 
            volume={inputVolume} 
            isActive={callStatus === CallStatus.ACTIVE} 
            colorClass={selectedCharacter?.color || 'from-blue-500 to-cyan-500'}
          />
        )}
      </div>

      {/* Bottom Section - Controls */}
      <div className="w-full max-w-md flex flex-col items-center z-10">
        <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-[32px] p-6 w-full flex justify-around items-center mb-12 shadow-2xl">
          <button 
            onClick={() => setAudioState(s => ({ ...s, isMuted: !s.isMuted }))}
            className={`w-14 h-14 rounded-full flex items-center justify-center transition-all ${audioState.isMuted ? 'bg-red-500 text-white' : 'bg-white/10 text-white hover:bg-white/20'}`}
          >
            {audioState.isMuted ? (
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 6l12 12" />
              </svg>
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
              </svg>
            )}
          </button>

          <button 
            onClick={handleEndCall}
            className="w-20 h-20 rounded-full bg-red-600 flex items-center justify-center text-white shadow-lg hover:bg-red-700 transition-all hover:scale-105 active:scale-95"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10" viewBox="0 0 20 20" fill="currentColor">
              <path d="M2 3a1 1 0 011-1h2.153a1 1 0 01.986.836l.74 4.435a1 1 0 01-.54 1.06l-1.548.773a11.037 11.037 0 006.105 6.105l.774-1.548a1 1 0 011.059-.54l4.435.74a1 1 0 01.836.986V17a1 1 0 01-1 1h-2C7.82 18 2 12.18 2 5V3z" className="rotate-[135deg] origin-center" />
            </svg>
          </button>

          <button 
            onClick={() => setAudioState(s => ({ ...s, isSpeakerOn: !s.isSpeakerOn }))}
            className={`w-14 h-14 rounded-full flex items-center justify-center transition-all ${!audioState.isSpeakerOn ? 'bg-slate-700 text-white' : 'bg-white/10 text-white hover:bg-white/20'}`}
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
            </svg>
          </button>
        </div>
        <p className="text-slate-500 text-xs mb-4 uppercase tracking-widest font-bold">End-to-End Encryption • Gemini Live AI</p>
      </div>
    </div>
  );
};

export default App;
