import React, { useRef, useEffect, useState, useCallback, useImperativeHandle, forwardRef } from 'react';
import { useGameStore } from '../stores/useGameStore';
import { pixelToAxial } from '../utils/hexMath';
import { BIOME_COLORS, RESOURCE_ICONS } from '../modules/world/renderUtils';
import { getTileId } from '../types/world';

const HEX_SIZE = 30;
const SQRT_3 = Math.sqrt(3);
const SQRT_3_2 = SQRT_3 / 2;

// Pre-calculate hexagon corner offsets to avoid re-calculating them every frame for every tile
const HEX_OFFSETS = Array.from({ length: 6 }, (_, i) => {
    const angle_rad = (Math.PI / 180) * (60 * i);
    return {
        x: Math.cos(angle_rad) * HEX_SIZE,
        y: Math.sin(angle_rad) * HEX_SIZE
    };
});

export interface GameCanvasHandle {
    jumpTo: (normX: number, normY: number) => void;
}

const GameCanvas = forwardRef<GameCanvasHandle>((_, ref) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { tiles, mapWidth, mapHeight, civilizations, cities, selectedTileId, selectTile } = useGameStore();

  const [camera, setCamera] = useState({ x: 0, y: 0, zoom: 1 });
  const [targetCamera, setTargetCamera] = useState({ x: 0, y: 0, zoom: 1 });
  const [isDragging, setIsDragging] = useState(false);
  const [lastMousePos, setLastMousePos] = useState({ x: 0, y: 0 });

  // Smooth camera animation
  useEffect(() => {
    let frameId: number;
    const lerp = (start: number, end: number, t: number) => start + (end - start) * t;

    const animate = () => {
        setCamera(prev => ({
            x: lerp(prev.x, targetCamera.x, 0.15),
            y: lerp(prev.y, targetCamera.y, 0.15),
            zoom: lerp(prev.zoom, targetCamera.zoom, 0.15)
        }));
        frameId = requestAnimationFrame(animate);
    };

    animate();
    return () => cancelAnimationFrame(frameId);
  }, [targetCamera]);

  const render = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    ctx.translate(canvas.width / 2 + camera.x, canvas.height / 2 + camera.y);
    ctx.scale(camera.zoom, camera.zoom);

    // --- FRUSTUM CULLING ---
    // Calculate the visible area in world coordinates
    const left = (-canvas.width / 2 - camera.x) / camera.zoom;
    const right = (canvas.width / 2 - camera.x) / camera.zoom;
    const top = (-canvas.height / 2 - camera.y) / camera.zoom;
    const bottom = (canvas.height / 2 - camera.y) / camera.zoom;

    // Convert corners of the viewport to axial coordinates to find the range of visible tiles
    // We use a simplified bounding box approach for axial coordinates
    const q_min = Math.floor(pixelToAxial({ x: left, y: top }, HEX_SIZE).q) - 1;
    const q_max = Math.ceil(pixelToAxial({ x: right, y: bottom }, HEX_SIZE).q) + 1;
    const r_min = Math.floor(Math.min(
        pixelToAxial({ x: left, y: top }, HEX_SIZE).r,
        pixelToAxial({ x: right, y: top }, HEX_SIZE).r,
        pixelToAxial({ x: left, y: bottom }, HEX_SIZE).r,
        pixelToAxial({ x: right, y: bottom }, HEX_SIZE).r
    )) - 1;
    const r_max = Math.ceil(Math.max(
        pixelToAxial({ x: left, y: top }, HEX_SIZE).r,
        pixelToAxial({ x: right, y: top }, HEX_SIZE).r,
        pixelToAxial({ x: left, y: bottom }, HEX_SIZE).r,
        pixelToAxial({ x: right, y: bottom }, HEX_SIZE).r
    )) + 1;

    // Render only visible tiles
    for (let q = q_min; q <= q_max; q++) {
        const centerX = HEX_SIZE * 1.5 * q;
        const y_base_q = HEX_SIZE * SQRT_3_2 * q;

        for (let r = r_min; r <= r_max; r++) {
            const tile = tiles.get(getTileId(q, r));
            if (!tile) continue;

            // Inline axialToPixel for performance
            const centerY = y_base_q + HEX_SIZE * SQRT_3 * r;

            // Draw Hexagon using pre-calculated offsets
            ctx.beginPath();
            ctx.moveTo(centerX + HEX_OFFSETS[0].x, centerY + HEX_OFFSETS[0].y);
            for (let i = 1; i < 6; i++) {
                ctx.lineTo(centerX + HEX_OFFSETS[i].x, centerY + HEX_OFFSETS[i].y);
            }
            ctx.closePath();

            // Fill with biome color
            ctx.fillStyle = BIOME_COLORS[tile.biome];
            ctx.fill();

            // Stroke border
            ctx.strokeStyle = tile.id === selectedTileId ? '#ffffff' : '#334155';
            ctx.lineWidth = tile.id === selectedTileId ? 2 : 0.5;
            ctx.stroke();

            // Draw Resource
            if (tile.resource) {
                ctx.font = '12px serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(RESOURCE_ICONS[tile.resource] || '', centerX, centerY);
            }

            // Draw City
            if (tile.cityId) {
                const city = cities[tile.cityId];
                const civ = civilizations[city.civId];
                ctx.fillStyle = civ?.color || '#ffffff';
                ctx.beginPath();
                ctx.rect(centerX - 8, centerY - 8, 16, 16);
                ctx.fill();
                ctx.strokeStyle = '#000000';
                ctx.stroke();

                ctx.font = 'bold 10px sans-serif';
                ctx.fillStyle = '#ffffff';
                ctx.fillText(city.name, centerX, centerY - 15);
            }
        }
    }

    ctx.restore();
  }, [tiles, camera, civilizations, cities, selectedTileId]);

  useEffect(() => {
    const handleResize = () => {
      if (canvasRef.current && canvasRef.current.parentElement) {
        canvasRef.current.width = canvasRef.current.parentElement.clientWidth;
        canvasRef.current.height = canvasRef.current.parentElement.clientHeight;
        render();
      }
    };

    window.addEventListener('resize', handleResize);
    handleResize();

    return () => window.removeEventListener('resize', handleResize);
  }, [render]);

  useEffect(() => {
    render();
  }, [render]);

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    setLastMousePos({ x: e.clientX, y: e.clientY });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isDragging) {
      const dx = (e.clientX - lastMousePos.x);
      const dy = (e.clientY - lastMousePos.y);
      setTargetCamera(prev => ({ ...prev, x: prev.x + dx, y: prev.y + dy }));
      setLastMousePos({ x: e.clientX, y: e.clientY });
    }
  };

  const handleMouseUp = () => {
    if (!isDragging) {
        // Handle click
    }
    setIsDragging(false);
  };

  const handleClick = (e: React.MouseEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Get click position relative to canvas center and camera
    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    const worldX = (mouseX - canvas.width / 2 - camera.x) / camera.zoom;
    const worldY = (mouseY - canvas.height / 2 - camera.y) / camera.zoom;

    const axial = pixelToAxial({ x: worldX, y: worldY }, HEX_SIZE);
    const tileId = `${axial.q},${axial.r}`;

    if (tiles.has(tileId)) {
        selectTile(tileId);
    } else {
        selectTile(null);
    }
  };

  const handleWheel = (e: React.WheelEvent) => {
    const zoomSpeed = 0.2;
    const delta = e.deltaY > 0 ? -zoomSpeed : zoomSpeed;
    setTargetCamera(prev => ({ ...prev, zoom: Math.max(0.2, Math.min(3, prev.zoom + delta)) }));
  };

  useImperativeHandle(ref, () => ({
    jumpTo: (normX: number, normY: number) => {
        const worldW = mapWidth * HEX_SIZE * 1.5;
        const worldH = mapHeight * HEX_SIZE * Math.sqrt(3);

        setTargetCamera(prev => ({
            ...prev,
            x: -(normX - 0.5) * worldW * prev.zoom,
            y: -(normY - 0.5) * worldH * prev.zoom
        }));
    }
  }));

  return (
    <canvas
      ref={canvasRef}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onClick={handleClick}
      onWheel={handleWheel}
      className="cursor-grab active:cursor-grabbing"
    />
  );
});

export default GameCanvas;
