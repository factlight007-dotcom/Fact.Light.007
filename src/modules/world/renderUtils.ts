import { BiomeType } from '../../types/world';

export const BIOME_COLORS: Record<BiomeType, string> = {
  [BiomeType.Ocean]: '#1e3a8a',  // Blue-900
  [BiomeType.Coast]: '#3b82f6',  // Blue-500
  [BiomeType.Plains]: '#4ade80', // Green-400
  [BiomeType.Forest]: '#166534', // Green-800
  [BiomeType.Jungle]: '#064e3b', // Emerald-900
  [BiomeType.Desert]: '#fde047', // Yellow-300
  [BiomeType.Tundra]: '#94a3b8', // Slate-400
  [BiomeType.Mountain]: '#475569' // Slate-600
};

export const RESOURCE_ICONS: Record<string, string> = {
  Food: '🍎',
  Wood: '🪵',
  Stone: '🪨',
  Iron: '⛓️',
  Gold: '💰',
  Oil: '🛢️',
  Uranium: '☢️'
};
