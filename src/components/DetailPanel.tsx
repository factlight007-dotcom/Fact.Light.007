import React from 'react';
import { useGameStore } from '../stores/useGameStore';
import { MapPin, Users, Hammer, Wheat, Shield, Info } from 'lucide-react';
import { BIOME_COLORS } from '../modules/world/renderUtils';
import { TECH_TREE } from '../types/tech';

const DetailPanel: React.FC = () => {
  const { selectedTileId, tiles, cities, foundCity, playerCivId, civilizations } = useGameStore();
  const tile = selectedTileId ? tiles.get(selectedTileId) : null;
  const city = tile?.cityId ? cities[tile.cityId] : null;

  if (!tile) return null;

  return (
    <div className="absolute bottom-20 left-1/2 -translate-x-1/2 bg-panel-bg/90 backdrop-blur-lg border border-panel-border p-4 rounded-xl shadow-2xl min-w-[300px] pointer-events-auto">
      <div className="flex justify-between items-start mb-3">
        <div>
          <h3 className="font-bold text-lg flex items-center gap-2">
            <MapPin size={16} className="text-blue-400" />
            {city ? city.name : `${tile.biome} Tile`}
          </h3>
          <p className="text-xs text-slate-400 font-mono">Coords: {tile.q}, {tile.r}</p>
        </div>
        <div
          className="w-4 h-4 rounded-full border border-white/20"
          style={{ backgroundColor: BIOME_COLORS[tile.biome] }}
        />
      </div>

      <div className="grid grid-cols-2 gap-4 text-sm mb-4">
        <div className="space-y-1">
          <p className="text-slate-500 uppercase text-[10px] font-bold">Terrain</p>
          <p className="flex items-center gap-2">{tile.biome}</p>
        </div>
        <div className="space-y-1">
          <p className="text-slate-500 uppercase text-[10px] font-bold">Resource</p>
          <p>{tile.resource || 'None'}</p>
        </div>
      </div>

      {city ? (
        <div className="border-t border-panel-border pt-3 mt-3 space-y-2">
          <div className="bg-black/20 p-2 rounded border border-panel-border/30 mb-2">
              <div className="flex items-center gap-2 mb-1">
                  <Shield size={12} style={{ color: civilizations[city.civId]?.color }} />
                  <span className="text-xs font-bold">{civilizations[city.civId]?.name}</span>
              </div>
              <div className="flex justify-between text-[10px] text-slate-500">
                  <span>{civilizations[city.civId]?.personality}</span>
                  <span>{TECH_TREE.find(t => t.id === civilizations[city.civId]?.currentResearchId)?.name || 'No Research'}</span>
              </div>
          </div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm">
                <Users size={14} className="text-blue-400" />
                <span>Population: {city.population}</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
                <Wheat size={14} className="text-green-400" />
                <span>{city.foodGrowth >= 0 ? '+' : ''}{city.foodGrowth}</span>
            </div>
          </div>
          <div className="space-y-1">
            <div className="flex justify-between text-[10px] text-slate-400 uppercase font-bold">
                <span>Growth</span>
                <span>{Math.floor(city.foodSurplus)} / {city.foodRequired}</span>
            </div>
            <div className="w-full bg-black/40 h-1.5 rounded-full overflow-hidden">
                <div
                    className="bg-green-500 h-full transition-all duration-500"
                    style={{ width: `${(city.foodSurplus / city.foodRequired) * 100}%` }}
                />
            </div>
          </div>
          <div className="flex items-center gap-2 text-sm text-slate-300">
            <Hammer size={14} className="text-orange-400" />
            <span>Production: {city.production}</span>
          </div>
        </div>
      ) : (
        tile.biome !== 'Ocean' && tile.biome !== 'Coast' && playerCivId && (
            <button
                onClick={() => foundCity(playerCivId, tile.q, tile.r, 'New City')}
                className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-2 rounded transition text-sm flex items-center justify-center gap-2"
            >
                <Hammer size={14} />
                Found City
            </button>
        )
      )}
    </div>
  );
};

export default DetailPanel;
