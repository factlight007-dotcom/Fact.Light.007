import React from 'react';
import { useGameStore } from '../stores/useGameStore';
import { Apple, Trees, Mountain, Coins, Factory, Radiation } from 'lucide-react';
import { ResourceType } from '../types/world';

const RESOURCE_ICONS: Record<string, React.ReactNode> = {
  Food: <Apple size={14} className="text-red-400" />,
  Wood: <Trees size={14} className="text-green-400" />,
  Stone: <Mountain size={14} className="text-gray-400" />,
  Gold: <Coins size={14} className="text-yellow-400" />,
  Iron: <Factory size={14} className="text-slate-400" />,
  Oil: <Factory size={14} className="text-black" />,
  Uranium: <Radiation size={14} className="text-lime-400" />
};

const ResourceBar: React.FC = () => {
  const { playerCivId, civilizations } = useGameStore();
  const playerCiv = playerCivId ? civilizations[playerCivId] : null;

  if (!playerCiv) return null;

  return (
    <div className="flex gap-4 px-4 py-2 bg-black/40 backdrop-blur-md rounded-full border border-panel-border pointer-events-auto">
      {Object.entries(playerCiv.resources).map(([res, amount]) => (
        <div key={res} className="flex items-center gap-1.5 px-1">
          {RESOURCE_ICONS[res]}
          <span className="text-xs font-bold font-mono">{Math.floor(amount)}</span>
        </div>
      ))}
    </div>
  );
};

export default ResourceBar;
