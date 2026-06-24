import React, { useRef, useEffect, useImperativeHandle, forwardRef } from 'react';
import { useGameStore } from '../stores/useGameStore';
import { axialToPixel, pixelToAxial } from '../utils/hexMath';
import { BIOME_COLORS, RESOURCE_ICONS } from '../modules/world/renderUtils';

const HEX_SIZE = 30;
// Pre-calculate hexagon corner offsets to avoid repeated trig calculations
const HEX_OFFSETS = [0, 1, 2, 3, 4, 5].map(i => {
  const angle_rad = (Math.PI / 180) * 60 * i;
  return {
    x: HEX_SIZE * Math.cos(angle_rad),
    y: HEX_SIZE * Math.sin(angle_rad)
  };
});

export interface GameCanvasHandle {
    jumpTo: (normX: number, normY: number) => void;
}

const GameCanvas = forwardRef<GameCanvasHandle>((_, ref) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { tiles, mapWidth, mapHeight, civilizations, cities, selectedTileId, selectTile } = useGameStore();

  // Use refs for camera to avoid React re-renders during animation
  const cameraRef = useRef({ x: 0, y: 0, zoom: 1 });
  const targetCameraRef = useRef({ x: 0, y: 0, zoom: 1 });
  const isDraggingRef = useRef(false);
  const lastMousePosRef = useRef({ x: 0, y: 0 });
  const needsRenderRef = useRef(true);

  // Cache the 2D context
  const ctxRef = useRef<CanvasRenderingContext2D | null>(null);

  // Set needsRender to true whenever the store data changes
  useEffect(() => {
    needsRenderRef.current = true;
  }, [tiles, civilizations, cities, selectedTileId]);

  // Animation and Render Loop
  useEffect(() => {
    let frameId: number;
    const lerp = (start: number, end: number, t: number) => start + (end - start) * t;

    const render = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      // Get context once and cache it
      if (!ctxRef.current) {
        ctxRef.current = canvas.getContext('2d', { alpha: false });
      }
      const ctx = ctxRef.current;
      if (!ctx) return;

      const camera = cameraRef.current;
      const target = targetCameraRef.current;

      // Smooth camera movement
      const dx = target.x - camera.x;
      const dy = target.y - camera.y;
      const dz = target.zoom - camera.zoom;

      if (Math.abs(dx) > 0.01 || Math.abs(dy) > 0.01 || Math.abs(dz) > 0.001) {
        camera.x = lerp(camera.x, target.x, 0.15);
        camera.y = lerp(camera.y, target.y, 0.15);
        camera.zoom = lerp(camera.zoom, target.zoom, 0.15);
        needsRenderRef.current = true;
      }

      if (!needsRenderRef.current) {
        frameId = requestAnimationFrame(render);
        return;
      }

      // Clear canvas
      ctx.fillStyle = '#0f172a'; // slate-900
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.save();
      ctx.translate(canvas.width / 2 + camera.x, canvas.height / 2 + camera.y);
      ctx.scale(camera.zoom, camera.zoom);

      // Frustum Culling: Calculate visible axial range
      const padding = 2; // Extra tiles around edges
      const left = (-canvas.width / 2 - camera.x) / camera.zoom;
      const right = (canvas.width / 2 - camera.x) / camera.zoom;
      const top = (-canvas.height / 2 - camera.y) / camera.zoom;
      const bottom = (canvas.height / 2 - camera.y) / camera.zoom;

      // Inverse of axialToPixel to find q, r range
      const qMin = Math.floor((2 / 3 * (left - HEX_SIZE)) / HEX_SIZE) - padding;
      const qMax = Math.ceil((2 / 3 * (right + HEX_SIZE)) / HEX_SIZE) + padding;

      const rMin = Math.floor((top / (HEX_SIZE * Math.sqrt(3))) - qMax / 2) - padding;
      const rMax = Math.ceil((bottom / (HEX_SIZE * Math.sqrt(3))) - qMin / 2) + padding;

      // Render only visible tiles
      for (let q = qMin; q <= qMax; q++) {
        for (let r = rMin; r <= rMax; r++) {
          const tileId = `${q},${r}`;
          const tile = tiles.get(tileId);
          if (!tile) continue;

          const center = axialToPixel({ q, r }, HEX_SIZE);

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
          const isSelected = tile.id === selectedTileId;
          ctx.strokeStyle = isSelected ? '#ffffff' : '#334155';
          ctx.lineWidth = isSelected ? 2 : 0.5;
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
            if (city) {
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
      }

      ctx.restore();
      needsRenderRef.current = false;
      frameId = requestAnimationFrame(render);
    };

    frameId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(frameId);
  }, [tiles, civilizations, cities, selectedTileId]);

  // Handle Resizing
  useEffect(() => {
    const handleResize = () => {
      if (canvasRef.current && canvasRef.current.parentElement) {
        const parent = canvasRef.current.parentElement;
        canvasRef.current.width = parent.clientWidth;
        canvasRef.current.height = parent.clientHeight;
        needsRenderRef.current = true;
        // Invalidate cached context on resize if necessary (though usually context persists)
        ctxRef.current = null;
      }
    };

    window.addEventListener('resize', handleResize);
    handleResize();
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const handleMouseDown = (e: React.MouseEvent) => {
    isDraggingRef.current = true;
    lastMousePosRef.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isDraggingRef.current) {
      const dx = e.clientX - lastMousePosRef.current.x;
      const dy = e.clientY - lastMousePosRef.current.y;
      targetCameraRef.current.x += dx;
      targetCameraRef.current.y += dy;
      lastMousePosRef.current = { x: e.clientX, y: e.clientY };
    }
  };

  const handleMouseUp = () => {
    isDraggingRef.current = false;
  };

  const handleClick = (e: React.MouseEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    const camera = cameraRef.current;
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
    const newZoom = Math.max(0.2, Math.min(3, targetCameraRef.current.zoom + delta));
    targetCameraRef.current.zoom = newZoom;
  };

  useImperativeHandle(ref, () => ({
    jumpTo: (normX: number, normY: number) => {
        const worldW = mapWidth * HEX_SIZE * 1.5;
        const worldH = mapHeight * HEX_SIZE * Math.sqrt(3);

        targetCameraRef.current.x = -(normX - 0.5) * worldW * targetCameraRef.current.zoom;
        targetCameraRef.current.y = -(normY - 0.5) * worldH * targetCameraRef.current.zoom;
    }
  }));

  return (
    <canvas
      ref={canvasRef}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      onClick={handleClick}
      onWheel={handleWheel}
      className="cursor-grab active:cursor-grabbing w-full h-full"
    />
  );
});

export default GameCanvas;
