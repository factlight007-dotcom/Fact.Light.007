import React from 'react';
import { useGameStore } from '../stores/useGameStore';
import { TECH_TREE } from '../types/tech';
import { BookOpen, CheckCircle2 } from 'lucide-react';

const TechPanel: React.FC = () => {
  const { playerCivId, civilizations, startResearch, era } = useGameStore();
  const playerCiv = playerCivId ? civilizations[playerCivId] : null;

  if (!playerCiv) return null;

  const currentResearch = TECH_TREE.find(t => t.id === playerCiv.currentResearchId);

  return (
    <div className="flex flex-col h-full bg-panel-bg border-l border-panel-border w-80 shadow-2xl">
      <div className="p-4 border-b border-panel-border flex items-center gap-2 bg-panel-bg/50">
        <BookOpen size={20} className="text-purple-400" />
        <h2 className="font-bold text-lg">Technology</h2>
      </div>

      <div className="p-4 bg-black/20">
        <p className="text-[10px] text-slate-500 uppercase font-bold tracking-widest mb-2">Current Era</p>
        <p className="text-xl font-black text-white italic">{era}</p>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        {/* Active Research */}
        <div>
          <h3 className="text-xs font-bold text-slate-400 uppercase mb-3">Active Research</h3>
          {currentResearch ? (
            <div className="bg-purple-900/20 border border-purple-500/30 p-3 rounded-lg">
              <div className="flex justify-between items-start mb-2">
                <span className="font-bold text-purple-300">{currentResearch.name}</span>
                <span className="text-[10px] font-mono">{playerCiv.researchProgress} / {currentResearch.cost}</span>
              </div>
              <div className="w-full bg-black/40 h-1.5 rounded-full overflow-hidden">
                <div
                  className="bg-purple-500 h-full transition-all duration-500"
                  style={{ width: `${(playerCiv.researchProgress / currentResearch.cost) * 100}%` }}
                />
              </div>
            </div>
          ) : (
            <p className="text-sm text-slate-500 italic">No technology being researched.</p>
          )}
        </div>

        {/* Available Research */}
        <div>
          <h3 className="text-xs font-bold text-slate-400 uppercase mb-3">Available Research</h3>
          <div className="space-y-2">
            {TECH_TREE.filter(t =>
              !playerCiv.discoveredTechs.includes(t.id) &&
              t.id !== playerCiv.currentResearchId &&
              t.prerequisites.every(pre => playerCiv.discoveredTechs.includes(pre))
            ).map(tech => (
              <button
                key={tech.id}
                onClick={() => startResearch(tech.id)}
                className="w-full text-left p-3 rounded-lg border border-panel-border hover:border-purple-500/50 hover:bg-purple-500/5 transition-all group"
              >
                <div className="flex justify-between items-center">
                  <span className="font-medium text-sm group-hover:text-purple-300">{tech.name}</span>
                  <span className="text-[10px] text-slate-500 font-mono">{tech.cost} RP</span>
                </div>
                <p className="text-[10px] text-slate-500 mt-1 line-clamp-1">{tech.description}</p>
              </button>
            ))}
          </div>
        </div>

        {/* Discovered Techs */}
        <div>
          <h3 className="text-xs font-bold text-slate-400 uppercase mb-3">Discovered</h3>
          <div className="grid grid-cols-2 gap-2">
            {playerCiv.discoveredTechs.map(techId => {
              const tech = TECH_TREE.find(t => t.id === techId);
              return (
                <div key={techId} className="flex items-center gap-2 p-2 bg-black/20 rounded border border-panel-border/30">
                  <CheckCircle2 size={12} className="text-green-500 shrink-0" />
                  <span className="text-[10px] text-slate-300 truncate">{tech?.name}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export default TechPanel;
