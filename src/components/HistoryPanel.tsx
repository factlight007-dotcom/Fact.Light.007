import React, { useState } from 'react';
import { useGameStore } from '../stores/useGameStore';
import { Scroll, History as HistoryIcon, Filter } from 'lucide-react';

const HistoryPanel: React.FC = () => {
  const { history } = useGameStore();
  const [filter, setFilter] = useState<string | null>(null);

  const filteredHistory = filter
    ? history.filter(event => event.type === filter)
    : history;

  const categories = Array.from(new Set(history.map(e => e.type)));

  return (
    <div className="flex flex-col h-full bg-panel-bg border-l border-panel-border w-80 shadow-2xl">
      <div className="p-4 border-b border-panel-border flex items-center justify-between bg-panel-bg/50">
        <div className="flex items-center gap-2">
            <HistoryIcon size={20} className="text-blue-400" />
            <h2 className="font-bold text-lg">World History</h2>
        </div>
      </div>

      <div className="px-4 py-2 border-b border-panel-border/30 flex gap-1 overflow-x-auto no-scrollbar">
        <button
            onClick={() => setFilter(null)}
            className={`px-2 py-1 rounded text-[10px] font-bold uppercase transition ${filter === null ? 'bg-blue-500 text-white' : 'bg-black/20 text-slate-500 hover:bg-black/40'}`}
        >
            All
        </button>
        {categories.map(cat => (
            <button
                key={cat}
                onClick={() => setFilter(cat)}
                className={`px-2 py-1 rounded text-[10px] font-bold uppercase transition ${filter === cat ? 'bg-blue-500 text-white' : 'bg-black/20 text-slate-500 hover:bg-black/40'}`}
            >
                {cat}
            </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {filteredHistory.length === 0 ? (
          <p className="text-slate-500 text-center italic mt-10">No events found...</p>
        ) : (
          filteredHistory.map((event) => (
            <div key={event.id} className="relative pl-6 border-l border-slate-700 pb-2">
              <div className={`absolute left-[-5px] top-1 w-2 h-2 rounded-full ${
                  event.type === 'founding' ? 'bg-emerald-500' :
                  event.type === 'discovery' ? 'bg-purple-500' :
                  event.type === 'milestone' ? 'bg-blue-500' : 'bg-slate-500'
              }`} />
              <div className="text-[10px] text-slate-500 font-mono flex justify-between">
                <span>Turn {event.turn}</span>
                <span className="uppercase font-bold text-[8px] tracking-widest">{event.type}</span>
              </div>
              <div className="text-sm text-slate-200 leading-tight mt-1">
                {event.description}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default HistoryPanel;
