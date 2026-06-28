import React, { useRef, useEffect, useState, useCallback, useImperativeHandle, forwardRef } from 'react';
import { useGameStore } from '../stores/useGameStore';
import { axialToPixel, pixelToAxial, SQRT_3 } from '../utils/hexMath';
import { BIOME_COLORS, RESOURCE_ICONS } from '../modules/world/renderUtils';
import { getTileId } from '../types/world';

const HEX_SIZE = 30;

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

    // Frustum Culling: Calculate visible axial range
    const left = (-canvas.width / 2 - camera.x) / camera.zoom;
    const right = (canvas.width / 2 - camera.x) / camera.zoom;
    const top = (-canvas.height / 2 - camera.y) / camera.zoom;
    const bottom = (canvas.height / 2 - camera.y) / camera.zoom;

    const topLeft = pixelToAxial({ x: left, y: top }, HEX_SIZE);
    const topRight = pixelToAxial({ x: right, y: top }, HEX_SIZE);
    const bottomLeft = pixelToAxial({ x: left, y: bottom }, HEX_SIZE);
    const bottomRight = pixelToAxial({ x: right, y: bottom }, HEX_SIZE);

    const minQ = Math.min(topLeft.q, topRight.q, bottomLeft.q, bottomRight.q) - 1;
    const maxQ = Math.max(topLeft.q, topRight.q, bottomLeft.q, bottomRight.q) + 1;
    const minR = Math.min(topLeft.r, topRight.r, bottomLeft.r, bottomRight.r) - 1;
    const maxR = Math.max(topLeft.r, topRight.r, bottomLeft.r, bottomRight.r) + 1;

    // Render Tiles within visible range.
    // Using Map.get(getTileId(q, r)) allows us to skip iterating over thousands of non-visible tiles.
    // getTileId provides consistent string keys for coordinate-based lookups.
    for (let q = minQ; q <= maxQ; q++) {
      for (let r = minR; r <= maxR; r++) {
        const tile = tiles.get(getTileId(q, r));
        if (!tile) continue;

        const center = axialToPixel({ q: tile.q, r: tile.r }, HEX_SIZE);

        // Draw Hexagon using pre-calculated offsets
        ctx.beginPath();
        ctx.moveTo(center.x + HEX_OFFSETS[0].x, center.y + HEX_OFFSETS[0].y);
        for (let i = 1; i < 6; i++) {
          ctx.lineTo(center.x + HEX_OFFSETS[i].x, center.y + HEX_OFFSETS[i].y);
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
          ctx.fillText(RESOURCE_ICONS[tile.resource] || '', center.x, center.y);
        }

        // Draw City
        if (tile.cityId) {
          const city = cities[tile.cityId];
          const civ = civilizations[city.civId];
          ctx.fillStyle = civ?.color || '#ffffff';
          ctx.beginPath();
          ctx.rect(center.x - 8, center.y - 8, 16, 16);
          ctx.fill();
          ctx.strokeStyle = '#000000';
          ctx.stroke();

          ctx.font = 'bold 10px sans-serif';
          ctx.fillStyle = '#ffffff';
          ctx.fillText(city.name, center.x, center.y - 15);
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
        const worldH = mapHeight * HEX_SIZE * SQRT_3;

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
