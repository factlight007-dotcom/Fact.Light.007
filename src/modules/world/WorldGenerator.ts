import { createNoise2D } from 'simplex-noise';
import { BiomeType, Tile, ResourceType, getTileId } from '../../types/world';

export class WorldGenerator {
  private noiseHeight: (x: number, y: number) => number;
  private noiseMoisture: (x: number, y: number) => number;
  private noiseTemperature: (x: number, y: number) => number;

  constructor(seed: string = Math.random().toString()) {
    this.noiseHeight = createNoise2D(() => this.pseudoRandom(seed + 'height'));
    this.noiseMoisture = createNoise2D(() => this.pseudoRandom(seed + 'moisture'));
    this.noiseTemperature = createNoise2D(() => this.pseudoRandom(seed + 'temp'));
  }

  private pseudoRandom(seed: string): number {
    let hash = 0;
    for (let i = 0; i < seed.length; i++) {
      const char = seed.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash |= 0;
    }
    const x = Math.sin(hash) * 10000;
    return x - Math.floor(x);
  }

  public generate(width: number, height: number): Map<string, Tile> {
    const tiles = new Map<string, Tile>();

    for (let r = 0; r < height; r++) {
      const r_offset = Math.floor(r / 2);
      for (let q = -r_offset; q < width - r_offset; q++) {
        const tile = this.generateTile(q, r, width, height);
        tiles.set(getTileId(q, r), tile);
      }
    }

    return tiles;
  }

  private generateTile(q: number, r: number, width: number, height: number): Tile {
    const nx = (q + r / 2) / width;
    const ny = r / height;

    // Use a radial mask to ensure more land in the center (continents)
    const distToCenter = Math.sqrt(Math.pow(nx - 0.5, 2) + Math.pow(ny - 0.5, 2)) * 2;
    const mask = 1 - Math.pow(distToCenter, 1.5);

    let h = this.getOctaveNoise(this.noiseHeight, nx, ny, 4);
    h = h * 0.7 + mask * 0.3; // Blend noise with radial mask for continent shape

    const m = this.getOctaveNoise(this.noiseMoisture, nx, ny, 3);
    const t = this.getOctaveNoise(this.noiseTemperature, nx, ny, 2);

    const biome = this.determineBiome(h, m, t);
    const resource = this.determineResource(biome);

    return {
      id: getTileId(q, r),
      q,
      r,
      biome,
      height: h,
      moisture: m,
      temperature: t,
      resource,
      isVisible: true, // For MVP let's make all visible
      isExplored: true
    };
  }

  private getOctaveNoise(noiseFn: (x: number, y: number) => number, x: number, y: number, octaves: number): number {
    let value = 0;
    let amplitude = 1;
    let frequency = 1;
    let maxAmplitude = 0;

    for (let i = 0; i < octaves; i++) {
      value += noiseFn(x * frequency, y * frequency) * amplitude;
      maxAmplitude += amplitude;
      amplitude *= 0.5;
      frequency *= 2;
    }

    return (value / maxAmplitude + 1) / 2;
  }

  private determineBiome(h: number, m: number, t: number): BiomeType {
    if (h < 0.35) return BiomeType.Ocean;
    if (h < 0.4) return BiomeType.Coast;
    if (h > 0.8) return BiomeType.Mountain;

    if (t < 0.3) return BiomeType.Tundra;

    if (t > 0.7) {
      if (m < 0.3) return BiomeType.Desert;
      if (m > 0.6) return BiomeType.Jungle;
    }

    if (m > 0.5) return BiomeType.Forest;

    return BiomeType.Plains;
  }

  private determineResource(biome: BiomeType): ResourceType | undefined {
    const rand = Math.random();
    if (rand > 0.15) return undefined;

    switch (biome) {
      case BiomeType.Plains:
        return ResourceType.Food;
      case BiomeType.Forest:
        return ResourceType.Wood;
      case BiomeType.Mountain:
        return rand < 0.05 ? ResourceType.Gold : rand < 0.1 ? ResourceType.Iron : ResourceType.Stone;
      case BiomeType.Desert:
        return rand < 0.05 ? ResourceType.Oil : undefined;
      case BiomeType.Tundra:
        return rand < 0.05 ? ResourceType.Uranium : undefined;
      default:
        return undefined;
    }
  }
}
