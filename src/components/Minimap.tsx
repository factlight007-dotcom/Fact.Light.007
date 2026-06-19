import React, { useRef, useEffect } from 'react';
import { useGameStore } from '../stores/useGameStore';
import { BIOME_COLORS } from '../modules/world/renderUtils';

interface MinimapProps {
  onNavigate: (x: number, y: number) => void;
}

const Minimap: React.FC<MinimapProps> = ({ onNavigate }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { tiles, mapWidth, mapHeight, civilizations } = useGameStore();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx || tiles.size === 0) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const tileW = canvas.width / mapWidth;
    const tileH = canvas.height / mapHeight;

    tiles.forEach(tile => {
      // Approximate rectangular grid for minimap
      const x = (tile.q + tile.r / 2) * tileW;
      const y = tile.r * tileH;

      const owner = tile.ownerId ? civilizations[tile.ownerId] : null;
      ctx.fillStyle = owner ? owner.color : BIOME_COLORS[tile.biome];
      ctx.fillRect(x, y, tileW + 1, tileH + 1);

      if (tile.cityId) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(x, y, tileW * 2, tileH * 2);
      }
    });
  }, [tiles, mapWidth, mapHeight, civilizations]);

  const handleClick = (e: React.MouseEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) / canvas.width;
    const y = (e.clientY - rect.top) / canvas.height;

    // Convert normalized minimap coords back to world space estimate
    // World space is roughly centered at 0,0 but let's just use a relative navigation
    // This is a bit complex without camera state in the store,
    // so we'll pass the normalized click and let GameCanvas handle it if it can
    onNavigate(x, y);
  };

  return (
    <div className="absolute bottom-6 left-6 w-48 h-48 bg-panel-bg/80 backdrop-blur border border-panel-border rounded-lg overflow-hidden shadow-2xl pointer-events-auto cursor-crosshair">
      <canvas
        ref={canvasRef}
        width={192}
        height={192}
        onClick={handleClick}
        className="w-full h-full"
      />
    </div>
  );
};

export default Minimap;
