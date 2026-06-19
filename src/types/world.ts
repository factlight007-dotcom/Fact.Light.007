import { Axial } from '../utils/hexMath';

export enum BiomeType {
  Ocean = 'Ocean',
  Coast = 'Coast',
  Plains = 'Plains',
  Forest = 'Forest',
  Jungle = 'Jungle',
  Desert = 'Desert',
  Tundra = 'Tundra',
  Mountain = 'Mountain'
}

export enum ResourceType {
  Food = 'Food',
  Wood = 'Wood',
  Stone = 'Stone',
  Iron = 'Iron',
  Gold = 'Gold',
  Oil = 'Oil',
  Uranium = 'Uranium'
}

export interface Tile {
  id: string;
  q: number;
  r: number;
  biome: BiomeType;
  height: number;
  moisture: number;
  temperature: number;
  resource?: ResourceType;
  improvement?: string;
  cityId?: string;
  ownerId?: string;
  isVisible: boolean;
  isExplored: boolean;
}

export interface WorldMap {
  width: number;
  height: number;
  tiles: Map<string, Tile>;
}

export function getTileId(q: number, r: number): string {
  return `${q},${r}`;
}
