import React from 'react';
import { useGameStore } from '../stores/useGameStore';
import { Globe, Users, Building2, Flag, Calendar, Trophy } from 'lucide-react';

const StatsPanel: React.FC = () => {
  const { civilizations, cities, turn, era, year } = useGameStore();

  const civArray = Object.values(civilizations);
  const totalPop = Object.values(cities).reduce((acc, c) => acc + c.population, 0);
  const totalCities = Object.values(cities).length;
  const aliveCivs = civArray.filter(c => c.isAlive).length;

  const largestCiv = civArray.length > 0 ? civArray.reduce((prev, current) => {
    const prevPop = Object.values(cities).filter(c => c.civId === prev.id).reduce((acc, c) => acc + c.population, 0);
    const currPop = Object.values(cities).filter(c => c.civId === current.id).reduce((acc, c) => acc + c.population, 0);
    return prevPop > currPop ? prev : current;
  }) : null;

  return (
    <div className="flex flex-col h-full bg-panel-bg border-l border-panel-border w-80 shadow-2xl overflow-y-auto">
      <div className="p-4 border-b border-panel-border flex items-center gap-2 bg-panel-bg/50">
        <Globe size={20} className="text-emerald-400" />
        <h2 className="font-bold text-lg">World Statistics</h2>
      </div>

      <div className="p-4 space-y-6">
        <div className="grid grid-cols-2 gap-4">
            <div className="bg-black/20 p-3 rounded-lg border border-panel-border/30">
                <div className="flex items-center gap-2 text-slate-500 mb-1">
                    <Calendar size={12} />
                    <span className="text-[10px] font-bold uppercase">Turn</span>
                </div>
                <p className="text-xl font-black">{turn}</p>
            </div>
            <div className="bg-black/20 p-3 rounded-lg border border-panel-border/30">
                <div className="flex items-center gap-2 text-slate-500 mb-1">
                    <Users size={12} />
                    <span className="text-[10px] font-bold uppercase">Global Pop</span>
                </div>
                <p className="text-xl font-black">{totalPop}</p>
            </div>
        </div>

        <div className="space-y-4">
            <h3 className="text-xs font-bold text-slate-400 uppercase">Civilizations</h3>
            <div className="space-y-2">
                <div className="flex justify-between items-center text-sm">
                    <span className="text-slate-400">Alive Nations</span>
                    <span className="font-mono">{aliveCivs}</span>
                </div>
                <div className="flex justify-between items-center text-sm">
                    <span className="text-slate-400">Total Cities</span>
                    <span className="font-mono">{totalCities}</span>
                </div>
                {largestCiv && (
                    <div className="pt-2 border-t border-panel-border/30">
                        <p className="text-[10px] text-slate-500 uppercase font-bold mb-1">Largest Civilization</p>
                        <div className="flex items-center gap-2">
                            <div className="w-2 h-2 rounded-full" style={{ backgroundColor: largestCiv.color }} />
                            <span className="text-sm font-bold">{largestCiv.name}</span>
                        </div>
                    </div>
                )}
            </div>
        </div>

        <div className="space-y-4 pt-4 border-t border-panel-border">
            <div className="flex items-center gap-2 text-yellow-400 mb-2">
                <Trophy size={16} />
                <h3 className="text-xs font-bold uppercase">Victory Progress</h3>
            </div>
            <div className="space-y-3">
                <div className="space-y-1">
                    <div className="flex justify-between text-[10px] uppercase">
                        <span className="text-slate-400">Science</span>
                        <span className="font-bold">{era}</span>
                    </div>
                    <div className="w-full bg-black/40 h-1 rounded-full">
                        <div className="bg-blue-500 h-full w-1/4 rounded-full" />
                    </div>
                </div>
                <div className="space-y-1">
                    <div className="flex justify-between text-[10px] uppercase">
                        <span className="text-slate-400">Domination</span>
                        <span className="font-bold">{totalCities > 0 ? Math.round((Object.values(cities).filter(c => c.civId === 'player').length / totalCities) * 100) : 0}%</span>
                    </div>
                    <div className="w-full bg-black/40 h-1 rounded-full">
                        <div className="bg-red-500 h-full w-1/5 rounded-full" />
                    </div>
                </div>
            </div>
        </div>
      </div>
    </div>
  );
};

export default StatsPanel;
