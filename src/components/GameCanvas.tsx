import React, { useRef, useEffect, useState, useCallback, useImperativeHandle, forwardRef } from 'react';
import { useGameStore } from '../stores/useGameStore';
import { axialToPixel, pixelToAxial } from '../utils/hexMath';
import { BIOME_COLORS, RESOURCE_ICONS } from '../modules/world/renderUtils';

const HEX_SIZE = 30;

const HEX_CORNER_OFFSETS = Array.from({ length: 6 }, (_, i) => {
  const angle_rad = (Math.PI / 180) * (60 * i);
  return {
    x: HEX_SIZE * Math.cos(angle_rad),
    y: HEX_SIZE * Math.sin(angle_rad)
  };
});

const lerp = (start: number, end: number, t: number) => start + (end - start) * t;

export interface GameCanvasHandle {
    jumpTo: (normX: number, normY: number) => void;
}

const GameCanvas = forwardRef<GameCanvasHandle>((_, ref) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { tiles, mapWidth, mapHeight, civilizations, cities, selectedTileId, selectTile } = useGameStore();

  const cameraRef = useRef({ x: 0, y: 0, zoom: 1 });
  const [targetCamera, setTargetCamera] = useState({ x: 0, y: 0, zoom: 1 });
  const [isDragging, setIsDragging] = useState(false);
  const [lastMousePos, setLastMousePos] = useState({ x: 0, y: 0 });

  const render = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const camera = cameraRef.current;

    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    ctx.translate(canvas.width / 2 + camera.x, canvas.height / 2 + camera.y);
    ctx.scale(camera.zoom, camera.zoom);

    // Ensure tiles is a Map (safety check based on review)
    if (!(tiles instanceof Map)) {
        console.warn('GameCanvas: tiles is not a Map');
        ctx.restore();
        return;
    }

    // Frustum Culling: Only render tiles that are visible in the viewport
    const padding = HEX_SIZE * 2;
    const viewLeft = (-canvas.width / 2 - camera.x) / camera.zoom - padding;
    const viewRight = (canvas.width / 2 - camera.x) / camera.zoom + padding;
    const viewTop = (-canvas.height / 2 - camera.y) / camera.zoom - padding;
    const viewBottom = (canvas.height / 2 - camera.y) / camera.zoom + padding;

    // Calculate the range of q and r coordinates that could be visible
    const minQ = Math.floor((2 / 3 * viewLeft) / HEX_SIZE);
    const maxQ = Math.ceil((2 / 3 * viewRight) / HEX_SIZE);

    for (let q = minQ; q <= maxQ; q++) {
      const rOffset = q / 2;
      const minR = Math.floor(viewTop / (HEX_SIZE * Math.sqrt(3)) - rOffset);
      const maxR = Math.ceil(viewBottom / (HEX_SIZE * Math.sqrt(3)) - rOffset);

      for (let r = minR; r <= maxR; r++) {
        const tileId = `${q},${r}`;
        const tile = tiles.get(tileId);
        if (!tile) continue;

        const center = axialToPixel({ q: tile.q, r: tile.r }, HEX_SIZE);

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

        // LOD: Skip stroke, resources, and labels when zoomed out
        if (camera.zoom > 0.4 || tile.id === selectedTileId) {
          ctx.strokeStyle = tile.id === selectedTileId ? '#ffffff' : '#334155';
          ctx.lineWidth = tile.id === selectedTileId ? 2 : 0.5;
          ctx.stroke();
        }

        if (camera.zoom > 0.6) {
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
        } else if (tile.cityId) {
          // Simple dot for cities when zoomed out
          const city = cities[tile.cityId];
          const civ = civilizations[city.civId];
          ctx.fillStyle = civ?.color || '#ffffff';
          ctx.beginPath();
          ctx.arc(center.x, center.y, 4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    ctx.restore();
  }, [tiles, civilizations, cities, selectedTileId]);

  // Smooth camera animation & Render loop
  useEffect(() => {
    let frameId: number;

    const animate = () => {
        const cam = cameraRef.current;
        const nextX = lerp(cam.x, targetCamera.x, 0.15);
        const nextY = lerp(cam.y, targetCamera.y, 0.15);
        const nextZoom = lerp(cam.zoom, targetCamera.zoom, 0.15);

        // Check if we've reached the target
        const dx = Math.abs(nextX - targetCamera.x);
        const dy = Math.abs(nextY - targetCamera.y);
        const dz = Math.abs(nextZoom - targetCamera.zoom);

        if (dx < 0.01 && dy < 0.01 && dz < 0.001) {
            cameraRef.current = { ...targetCamera };
            render();
            return;
        }

        cameraRef.current = { x: nextX, y: nextY, zoom: nextZoom };
        render();
        frameId = requestAnimationFrame(animate);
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

    const camera = cameraRef.current;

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
