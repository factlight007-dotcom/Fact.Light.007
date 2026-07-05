import { create } from 'zustand';
import { Tile, ResourceType, getTileId } from '../types/world';
import { Civilization, City } from '../types/civ';
import { HistoryEvent } from '../types/history';
import { WorldGenerator } from '../modules/world/WorldGenerator';
import { TECH_TREE, ERAS } from '../types/tech';
import { getAxialNeighbors } from '../utils/hexMath';

interface GameState {
  // World State
  tiles: Map<string, Tile>;
  mapWidth: number;
  mapHeight: number;

  // Civilizations & Cities
  civilizations: Record<string, Civilization>;
  cities: Record<string, City>;
  playerCivId: string | null;

  // Game Progression
  turn: number;
  year: number;
  era: string;

  // History
  history: HistoryEvent[];

  // UI State
  selectedTileId: string | null;
  isProcessingTurn: boolean;

  // Actions
  initGame: (width: number, height: number, seed?: string) => void;
  nextTurn: () => void;
  selectTile: (id: string | null) => void;
  foundCity: (civId: string, q: number, r: number, name: string) => void;
  addHistoryEvent: (event: Omit<HistoryEvent, 'id' | 'turn' | 'year'>) => void;
  updateCityGrowth: () => void;
  startResearch: (techId: string) => void;
  updateResearch: () => void;
  expandTerritory: () => void;
}

export const useGameStore = create<GameState>((set, get) => ({
  tiles: new Map(),
  mapWidth: 0,
  mapHeight: 0,
  civilizations: {},
  cities: {},
  playerCivId: null,
  turn: 0,
  year: -4000, // Stone Age starts 4000 BC
  era: 'Stone Age',
  history: [],
  selectedTileId: null,
  isProcessingTurn: false,

  initGame: (width, height, seed) => {
    const generator = new WorldGenerator(seed);
    const tiles = generator.generate(width, height);

    // For MVP: Create a player civilization
    const playerCiv: Civilization = {
      id: 'player',
      name: 'Human Tribe',
      color: '#3b82f6', // blue-500
      personality: 'Diplomatic' as any,
      isPlayer: true,
      isAlive: true,
      discoveredTechs: [],
      researchProgress: 0,
      resources: {
        Food: 0, Wood: 0, Stone: 0, Iron: 0, Gold: 0, Oil: 0, Uranium: 0
      },
      score: 0
    };

    const aiCivs: Record<string, Civilization> = {
        'ai_1': {
            id: 'ai_1',
            name: 'Rome',
            color: '#ef4444', // red-500
            personality: 'Expansionist' as any,
            isPlayer: false,
            isAlive: true,
            discoveredTechs: [],
            researchProgress: 0,
            resources: { Food: 0, Wood: 0, Stone: 0, Iron: 0, Gold: 0, Oil: 0, Uranium: 0 },
            score: 0
        },
        'ai_2': {
            id: 'ai_2',
            name: 'Greece',
            color: '#06b6d4', // cyan-500
            personality: 'Scientific' as any,
            isPlayer: false,
            isAlive: true,
            discoveredTechs: [],
            researchProgress: 0,
            resources: { Food: 0, Wood: 0, Stone: 0, Iron: 0, Gold: 0, Oil: 0, Uranium: 0 },
            score: 0
        }
    };

    set({
      tiles,
      mapWidth: width,
      mapHeight: height,
      civilizations: { [playerCiv.id]: playerCiv, ...aiCivs },
      playerCivId: playerCiv.id,
      turn: 1,
      year: -4000,
      history: [{
        id: 'start',
        turn: 1,
        year: -4000,
        description: 'A new civilization begins its journey.',
        type: 'milestone'
      }]
    });
  },

  nextTurn: () => {
    set({ isProcessingTurn: true });

    get().updateCityGrowth();
    get().updateResearch();
    get().expandTerritory();

    import('../modules/civs/AISystem').then(({ AISystem }) => {
        AISystem.processTurns();

        const currentTurn = get().turn;
        const currentYear = get().year;
        const yearIncrement = currentYear < 0 ? 100 : (currentYear < 1500 ? 50 : 1);

        set(state => ({
            turn: currentTurn + 1,
            year: currentYear + yearIncrement,
            isProcessingTurn: false
        }));
    });
  },

  updateCityGrowth: () => {
    set(state => {
        const newCities = { ...state.cities };
        const newCivs = { ...state.civilizations };

        Object.values(newCities).forEach(city => {
            const updatedCity = { ...city };

            // Calculate food from owned tiles
            let totalFoodYield = 2; // Base food

            // Optimization: Only check tiles within a 5x5 bounding box around the city (radius 2)
            // as dist < 3 implies |dq| < 3 and |dr| < 3.
            // This reduces complexity from O(Tiles) to O(1) per city.
            for (let dq = -2; dq <= 2; dq++) {
                for (let dr = -2; dr <= 2; dr++) {
                    const tq = city.q + dq;
                    const tr = city.r + dr;
                    const tileId = getTileId(tq, tr);
                    const tile = state.tiles.get(tileId);

                    if (tile && tile.ownerId === city.civId && tile.cityId === undefined) {
                        const distSq = Math.pow(tile.q - city.q, 2) + Math.pow(tile.r - city.r, 2);
                        if (distSq < 9) { // dist < 3
                            if (tile.resource === ResourceType.Food) totalFoodYield += 3;
                            if (tile.biome === 'Plains') totalFoodYield += 1;
                        }
                    }
                }
            }

            const foodConsumption = updatedCity.population * 2;
            updatedCity.foodGrowth = totalFoodYield - foodConsumption;
            updatedCity.foodSurplus += updatedCity.foodGrowth;

            if (updatedCity.foodSurplus >= updatedCity.foodRequired) {
                updatedCity.population += 1;
                updatedCity.foodSurplus = 0;
                updatedCity.foodRequired = updatedCity.population * 10;

                if (state.civilizations[city.civId]?.isPlayer) {
                    get().addHistoryEvent({
                        description: `${city.name} population grew to ${updatedCity.population}.`,
                        type: 'milestone'
                    });
                }
            } else if (updatedCity.foodSurplus < 0 && updatedCity.population > 1) {
                updatedCity.population -= 1;
                updatedCity.foodSurplus = 0;
                updatedCity.foodRequired = updatedCity.population * 10;
            }

            newCities[city.id] = updatedCity;

            const civ = newCivs[city.civId];
            if (civ) {
                const updatedCiv = { ...civ };
                updatedCiv.resources.Food += totalFoodYield;
                updatedCiv.resources.Wood += 1;
                updatedCiv.score += updatedCity.population * 5;
                newCivs[city.civId] = updatedCiv;
            }
        });

        return { cities: newCities, civilizations: newCivs };
    });
  },

  startResearch: (techId) => {
    set(state => {
        const civId = state.playerCivId;
        if (!civId) return state;
        const civ = state.civilizations[civId];
        if (!civ) return state;

        return {
            civilizations: {
                ...state.civilizations,
                [civId]: { ...civ, currentResearchId: techId, researchProgress: 0 }
            }
        };
    });
  },

  updateResearch: () => {
    set(state => {
        const newCivs = { ...state.civilizations };
        let newEra = state.era;

        Object.values(newCivs).forEach(civ => {
            if (!civ.currentResearchId) return;

            const tech = TECH_TREE.find((t: any) => t.id === civ.currentResearchId);
            if (!tech) return;

            const updatedCiv = { ...civ };
            const civCities = Object.values(state.cities).filter(c => c.civId === civ.id);
            const researchPoints = civCities.reduce((acc, c) => acc + c.population, 0) || 1;

            updatedCiv.researchProgress += researchPoints;

            if (updatedCiv.researchProgress >= tech.cost) {
                updatedCiv.discoveredTechs.push(tech.id);
                updatedCiv.currentResearchId = undefined;
                updatedCiv.researchProgress = 0;
                updatedCiv.score += tech.cost;

                if (civ.isPlayer) {
                    get().addHistoryEvent({
                        description: `We have discovered ${tech.name}!`,
                        type: 'discovery'
                    });
                }

                // Era progression check
                const eraTechs = TECH_TREE.filter((t: any) => t.era === state.era);
                const discoveredEraTechs = updatedCiv.discoveredTechs.filter(id =>
                    TECH_TREE.find((t: any) => t.id === id)?.era === state.era
                );

                if (discoveredEraTechs.length >= Math.min(eraTechs.length, 3)) {
                    const currentEraIndex = ERAS.indexOf(state.era);
                    if (currentEraIndex < ERAS.length - 1) {
                        newEra = ERAS[currentEraIndex + 1];
                    }
                }
            }
            newCivs[civ.id] = updatedCiv;
        });

        return { civilizations: newCivs, era: newEra };
    });
  },

  expandTerritory: () => {
    set(state => {
        const newTiles = new Map(state.tiles);
        let changed = false;

        Object.values(state.cities).forEach(city => {
            if (Math.random() > 0.1 + (city.population * 0.05)) return;

            const neighbors = getAxialNeighbors({ q: city.q, r: city.r });
            const potentialTiles = neighbors
                .map((n: any) => getTileId(n.q, n.r))
                .filter((id: string) => {
                    const t = newTiles.get(id);
                    return t && !t.ownerId && t.biome !== 'Ocean';
                });

            if (potentialTiles.length > 0) {
                const targetId = potentialTiles[Math.floor(Math.random() * potentialTiles.length)];
                const targetTile = newTiles.get(targetId);
                if (targetTile) {
                    newTiles.set(targetId, { ...targetTile, ownerId: city.civId, isExplored: true });
                    changed = true;
                }
            }
        });

        return changed ? { tiles: newTiles } : state;
    });
  },

  selectTile: (id) => set({ selectedTileId: id }),

  foundCity: (civId, q, r, name) => {
    const cityId = `city_${Date.now()}_${Math.random()}`;
    const newCity: City = {
      id: cityId,
      name,
      civId,
      q,
      r,
      population: 1,
      foodSurplus: 0,
      foodGrowth: 0,
      foodRequired: 10,
      production: 1,
      buildings: []
    };

    set(state => {
      const newCities = { ...state.cities, [cityId]: newCity };
      const newTiles = new Map(state.tiles);
      const tileId = `${q},${r}`;
      const tile = newTiles.get(tileId);
      if (tile) {
        newTiles.set(tileId, { ...tile, cityId, ownerId: civId, isExplored: true });
      }
      return { cities: newCities, tiles: newTiles };
    });

    get().addHistoryEvent({
      description: `${name} has been founded by ${get().civilizations[civId]?.name}.`,
      type: 'founding'
    });
  },

  addHistoryEvent: (event) => {
    const newEvent: HistoryEvent = {
      ...event,
      id: `hist_${Date.now()}_${Math.random()}`,
      turn: get().turn,
      year: get().year
    };
    set(state => ({ history: [newEvent, ...state.history] }));
  }
}));
