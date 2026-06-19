import { ResourceType } from './world';

export enum Personality {
  Aggressive = 'Aggressive',
  Diplomatic = 'Diplomatic',
  Expansionist = 'Expansionist',
  Scientific = 'Scientific',
  Isolationist = 'Isolationist'
}

export interface Civilization {
  id: string;
  name: string;
  color: string;
  personality: Personality;
  isPlayer: boolean;
  isAlive: boolean;
  discoveredTechs: string[];
  currentResearchId?: string;
  researchProgress: number;
  resources: Record<ResourceType, number>;
  score: number;
}

export interface City {
  id: string;
  name: string;
  civId: string;
  q: number;
  r: number;
  population: number;
  foodSurplus: number;
  foodGrowth: number;
  foodRequired: number;
  production: number;
  buildings: string[];
}
