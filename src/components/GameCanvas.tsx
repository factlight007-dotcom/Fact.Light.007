import React, { useRef, useEffect, useState, useCallback, useImperativeHandle, forwardRef } from 'react';
import { useGameStore } from '../stores/useGameStore';
import { axialToPixel, pixelToAxial } from '../utils/hexMath';
import { BIOME_COLORS, RESOURCE_ICONS } from '../modules/world/renderUtils';

const HEX_SIZE = 30;

// Pre-calculate hexagon corner offsets to avoid expensive trig in render loop
const HEX_CORNER_OFFSETS = Array.from({ length: 6 }, (_, i) => {
  const angle_rad = (Math.PI / 180) * (60 * i);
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

  const camera = useRef({ x: 0, y: 0, zoom: 1 });
  const [targetCamera, setTargetCamera] = useState({ x: 0, y: 0, zoom: 1 });
  const [isDragging, setIsDragging] = useState(false);
  const [lastMousePos, setLastMousePos] = useState({ x: 0, y: 0 });

  const render = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const cam = camera.current;

    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    ctx.translate(canvas.width / 2 + cam.x, canvas.height / 2 + cam.y);
    ctx.scale(cam.zoom, cam.zoom);

    // Frustum culling: Only render tiles within the visible viewport plus padding
    const padding = HEX_SIZE * 2;
    const minX = -canvas.width / 2 / cam.zoom - cam.x / cam.zoom - padding;
    const maxX = canvas.width / 2 / cam.zoom - cam.x / cam.zoom + padding;
    const minY = -canvas.height / 2 / cam.zoom - cam.y / cam.zoom - padding;
    const maxY = canvas.height / 2 / cam.zoom - cam.y / cam.zoom + padding;

    // Render Tiles
    tiles.forEach((tile) => {
      const center = axialToPixel({ q: tile.q, r: tile.r }, HEX_SIZE);

      // Skip rendering if tile is outside the visible bounds
      if (center.x < minX || center.x > maxX || center.y < minY || center.y > maxY) {
        return;
      }

      // Draw Hexagon using pre-calculated offsets
      ctx.beginPath();
      ctx.moveTo(center.x + HEX_CORNER_OFFSETS[0].x, center.y + HEX_CORNER_OFFSETS[0].y);
      for (let i = 1; i < 6; i++) {
        ctx.lineTo(center.x + HEX_CORNER_OFFSETS[i].x, center.y + HEX_CORNER_OFFSETS[i].y);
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
    });

    ctx.restore();
  }, [tiles, civilizations, cities, selectedTileId]);

  // Smooth camera animation
  useEffect(() => {
    let frameId: number;
    const lerp = (start: number, end: number, t: number) => start + (end - start) * t;

    const animate = () => {
        const curr = camera.current;
        const nextX = lerp(curr.x, targetCamera.x, 0.15);
        const nextY = lerp(curr.y, targetCamera.y, 0.15);
        const nextZoom = lerp(curr.zoom, targetCamera.zoom, 0.15);

        // Halt animation if we are close enough to the target to save CPU/GPU
        const dx = Math.abs(nextX - targetCamera.x);
        const dy = Math.abs(nextY - targetCamera.y);
        const dz = Math.abs(nextZoom - targetCamera.zoom);

        const moving = dx > 0.01 || dy > 0.01 || dz > 0.001;

        if (moving) {
            camera.current = { x: nextX, y: nextY, zoom: nextZoom };
            render();
            frameId = requestAnimationFrame(animate);
        } else {
            camera.current = { x: targetCamera.x, y: targetCamera.y, zoom: targetCamera.zoom };
            render();
        }
    };

    frameId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frameId);
  }, [targetCamera, render]);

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
    setIsDragging(false);
  };

  const handleClick = (e: React.MouseEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Get click position relative to canvas center and camera
    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    const worldX = (mouseX - canvas.width / 2 - camera.current.x) / camera.current.zoom;
    const worldY = (mouseY - canvas.height / 2 - camera.current.y) / camera.current.zoom;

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
