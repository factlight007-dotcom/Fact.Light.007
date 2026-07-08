import { useGameStore } from '../../stores/useGameStore';
import { BiomeType, Tile } from '../../types/world';
import { Civilization, City, Personality } from '../../types/civ';
import { TECH_TREE } from '../../types/tech';

/* eslint-disable @typescript-eslint/no-explicit-any */
export class AISystem {
  static processTurns() {
    const state = useGameStore.getState();
    const { civilizations } = state;

    Object.values(civilizations).forEach(civ => {
      if (civ.isPlayer || !civ.isAlive) return;

      this.processCivTurn(civ, state);
    });
  }

  private static processCivTurn(civ: Civilization, state: any) {
    const civCities = (Object.values(state.cities) as City[]).filter((c: City) => c.civId === civ.id);

    if (civCities.length === 0) {
      this.autoFoundCity(civ, state);
    } else {
        // AI Research selection
        if (!civ.currentResearchId) {
            this.selectAIResearch(civ);
        }

        // AI Expansion based on personality
        const totalPop = civCities.reduce((acc, c) => acc + c.population, 0);
        let expansionThreshold = 5;
        let expansionChance = 0.3;

        if (civ.personality === Personality.Expansionist) {
            expansionThreshold = 3;
            expansionChance = 0.6;
        } else if (civ.personality === Personality.Aggressive) {
            expansionThreshold = 4;
            expansionChance = 0.5;
        } else if (civ.personality === Personality.Scientific) {
            expansionThreshold = 7;
            expansionChance = 0.2;
        }

        if (totalPop > civCities.length * expansionThreshold && Math.random() < expansionChance) {
            this.autoFoundCity(civ, state);
        }
    }
  }

  private static selectAIResearch(civ: Civilization) {
    const available = TECH_TREE.filter(t =>
        !civ.discoveredTechs.includes(t.id) &&
        t.prerequisites.every(pre => civ.discoveredTechs.includes(pre))
    );

    if (available.length > 0) {
        // Personality-based research priority
        let choice;
        if (civ.personality === Personality.Scientific) {
            const scientificTechs = available.filter(t =>
                t.description.toLowerCase().includes('research') ||
                t.description.toLowerCase().includes('storage') ||
                t.name.toLowerCase().includes('writing')
            );
            choice = scientificTechs.length > 0 ? scientificTechs[0] : available[0];
        } else if (civ.personality === Personality.Aggressive) {
            const militaryTechs = available.filter(t =>
                t.description.toLowerCase().includes('military') ||
                t.name.toLowerCase().includes('working')
            );
            choice = militaryTechs.length > 0 ? militaryTechs[0] : available[0];
        } else {
            choice = available[Math.floor(Math.random() * available.length)];
        }

        useGameStore.setState(prev => ({
            civilizations: {
                ...prev.civilizations,
                [civ.id]: { ...prev.civilizations[civ.id], currentResearchId: choice.id }
            }
        }));
    }
  }

  private static autoFoundCity(civ: Civilization, state: any) {
    const { tiles, foundCity } = state;
    const allTiles = Array.from(tiles.values()) as Tile[];

    const candidates = allTiles.filter(t =>
        t.biome !== BiomeType.Ocean &&
        t.biome !== BiomeType.Coast &&
        t.biome !== BiomeType.Mountain &&
        !t.cityId &&
        !t.ownerId
    );

    if (candidates.length > 0) {
        const ratedCandidates = candidates.map(t => {
            let score = 0;
            if (t.resource) score += 10;
            if (t.biome === BiomeType.Plains) score += 5;
            return { tile: t, score };
        }).sort((a, b) => b.score - a.score);

        const bestSpot = ratedCandidates[0].tile;
        foundCity(civ.id, bestSpot.q, bestSpot.r, `${civ.name} ${civ.id === 'player' ? 'Colony' : 'Expansion'}`);
    }
  }
}
