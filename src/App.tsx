import React, { useEffect, useState } from 'react';
import { useGameStore } from './stores/useGameStore';
import GameCanvas, { GameCanvasHandle } from './components/GameCanvas';
import HistoryPanel from './components/HistoryPanel';
import Minimap from './components/Minimap';
import TechPanel from './components/TechPanel';
import StatsPanel from './components/StatsPanel';
import ResourceBar from './components/ResourceBar';
import DetailPanel from './components/DetailPanel';
import { BookOpen, History as HistoryIcon, Globe } from 'lucide-react';
import { saveGame, loadGame } from './modules/save/SaveSystem';

const App: React.FC = () => {
  const { initGame, turn, year, era, isProcessingTurn, nextTurn } = useGameStore();
  const [sidePanel, setSidePanel] = useState<'none' | 'history' | 'tech' | 'stats'>('none');
  const eraRef = React.useRef(era);
  const [showEraNote, setShowEraNote] = useState(false);
  const canvasRef = React.useRef<GameCanvasHandle>(null);

  useEffect(() => {
    initGame(80, 80);
  }, [initGame]);

  useEffect(() => {
    if (era !== eraRef.current) {
        eraRef.current = era;
        setShowEraNote(true);
        const timer = setTimeout(() => setShowEraNote(false), 5000);
        return () => clearTimeout(timer);
    }
  }, [era]);

  return (
    <div className="fixed inset-0 bg-game-bg text-white flex flex-col overflow-hidden select-none">
      {/* Top Header */}
      <header className="absolute top-0 left-0 right-0 p-4 bg-gradient-to-b from-panel-bg/90 to-transparent z-10 flex justify-between items-center pointer-events-none">
        <div className="pointer-events-auto">
          <h1 className="text-2xl font-black text-blue-400 tracking-tighter italic">ECHOES <span className="text-white not-italic font-light">CIV</span></h1>
          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">{era} | YEAR {year < 0 ? `${Math.abs(year)} BC` : `${year} AD`}</p>
        </div>

        <ResourceBar />

        <div className="flex gap-4 pointer-events-auto">
            <button
                onClick={nextTurn}
                disabled={isProcessingTurn}
                className="bg-blue-600 hover:bg-blue-500 disabled:bg-slate-700 px-8 py-3 rounded-lg font-black uppercase tracking-tighter shadow-[0_0_20px_rgba(37,99,235,0.4)] transition-all active:scale-95 flex items-center gap-2"
            >
                {isProcessingTurn ? (
                  <div className="w-5 h-5 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                ) : null}
                {isProcessingTurn ? 'Processing...' : 'End Turn'}
            </button>
        </div>
      </header>

      {/* Main Game Area */}
      <main className="flex-1 relative flex">
        <div className="flex-1 relative">
            <GameCanvas ref={canvasRef} />
            <DetailPanel />
            <Minimap onNavigate={(x, y) => canvasRef.current?.jumpTo(x, y)} />
        </div>

        {/* Floating Side Panel Toggles */}
        <div className={`absolute top-1/2 -translate-y-1/2 right-0 z-20 flex flex-col gap-2 transition-all ${sidePanel !== 'none' ? 'mr-80' : ''}`}>
          <button
            onClick={() => setSidePanel(sidePanel === 'history' ? 'none' : 'history')}
            className={`bg-panel-bg border border-r-0 border-panel-border p-3 rounded-l-xl transition-all hover:bg-slate-700 ${sidePanel === 'history' ? 'text-blue-400' : 'text-slate-400'}`}
          >
            <HistoryIcon size={20} />
          </button>
          <button
            onClick={() => setSidePanel(sidePanel === 'tech' ? 'none' : 'tech')}
            className={`bg-panel-bg border border-r-0 border-panel-border p-3 rounded-l-xl transition-all hover:bg-slate-700 ${sidePanel === 'tech' ? 'text-purple-400' : 'text-slate-400'}`}
          >
            <BookOpen size={20} />
          </button>
          <button
            onClick={() => setSidePanel(sidePanel === 'stats' ? 'none' : 'stats')}
            className={`bg-panel-bg border border-r-0 border-panel-border p-3 rounded-l-xl transition-all hover:bg-slate-700 ${sidePanel === 'stats' ? 'text-emerald-400' : 'text-slate-400'}`}
          >
            <Globe size={20} />
          </button>
        </div>

        {sidePanel === 'history' && <HistoryPanel />}
        {sidePanel === 'tech' && <TechPanel />}
        {sidePanel === 'stats' && <StatsPanel />}

        {/* Era Transition Notification */}
        {showEraNote && (
            <div className="absolute top-32 left-1/2 -translate-x-1/2 bg-blue-600/90 backdrop-blur-xl border-y-2 border-blue-400 py-6 px-24 z-50 animate-bounce shadow-[0_0_50px_rgba(37,99,235,0.5)]">
                <p className="text-xs font-bold uppercase tracking-[0.5em] text-blue-200 text-center mb-1">New Era Discovered</p>
                <h2 className="text-4xl font-black text-white italic text-center uppercase tracking-tighter">{era}</h2>
            </div>
        )}
      </main>

      {/* Bottom UI */}
      <footer className="absolute bottom-0 left-0 right-0 p-2 bg-gradient-to-t from-panel-bg/90 to-transparent text-[10px] text-slate-400 flex justify-between z-10 pointer-events-none">
        <div className="flex items-center gap-4">
            <span className="font-mono">TURN: {turn}</span>
            <span className="font-mono text-blue-500/50">STABLE_FOUNDATION_V1</span>
        </div>
        <div className="flex gap-2">
            <button onClick={loadGame} className="pointer-events-auto hover:text-white">Load Game</button>
            <button onClick={saveGame} className="pointer-events-auto hover:text-white">Save Game</button>
        </div>
      </footer>
    </div>
  );
};

export default App;
