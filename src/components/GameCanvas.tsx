import React, { useRef, useEffect, useState, useCallback, useImperativeHandle, forwardRef } from 'react';
import { useGameStore } from '../stores/useGameStore';
import { pixelToAxial, Point } from '../utils/hexMath';
import { BIOME_COLORS, RESOURCE_ICONS } from '../modules/world/renderUtils';

const HEX_SIZE = 30;
const SQRT3 = Math.sqrt(3);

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

  // Pre-calculate hexagon corner offsets
  const hexOffsets = useRef<Point[]>([]);
  if (hexOffsets.current.length === 0) {
    for (let i = 0; i < 6; i++) {
      const angle_rad = (Math.PI / 180) * (60 * i);
      hexOffsets.current.push({
        x: HEX_SIZE * Math.cos(angle_rad),
        y: HEX_SIZE * Math.sin(angle_rad),
      });
    }
  }

  const render = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    // Clear canvas
    ctx.fillStyle = '#0f172a'; // game-bg
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    ctx.translate(canvas.width / 2 + camera.x, canvas.height / 2 + camera.y);
    ctx.scale(camera.zoom, camera.zoom);

    // Calculate visible range for frustum culling
    const padding = 2;
    const worldXMin = (-canvas.width / 2 - camera.x) / camera.zoom;
    const worldXMax = (canvas.width / 2 - camera.x) / camera.zoom;
    const worldYMin = (-canvas.height / 2 - camera.y) / camera.zoom;
    const worldYMax = (canvas.height / 2 - camera.y) / camera.zoom;

    const qMin = Math.floor(worldXMin / (HEX_SIZE * 1.5)) - padding;
    const qMax = Math.ceil(worldXMax / (HEX_SIZE * 1.5)) + padding;
    const rMin = Math.floor(worldYMin / (HEX_SIZE * SQRT3) - qMax / 2) - padding;
    const rMax = Math.ceil(worldYMax / (HEX_SIZE * SQRT3) - qMin / 2) + padding;

    // Optimized rendering: Only iterate over visible q, r range
    for (let q = qMin; q <= qMax; q++) {
      const colCenterX = HEX_SIZE * (1.5 * q);
      const qOffset = (SQRT3 / 2) * q;

      for (let r = rMin; r <= rMax; r++) {
        const tileId = `${q},${r}`;
        const tile = tiles.get(tileId);
        if (!tile) continue;

        const centerY = HEX_SIZE * (qOffset + SQRT3 * r);

        // Draw Hexagon
        ctx.beginPath();
        ctx.moveTo(colCenterX + hexOffsets.current[0].x, centerY + hexOffsets.current[0].y);
        for (let i = 1; i < 6; i++) {
          ctx.lineTo(colCenterX + hexOffsets.current[i].x, centerY + hexOffsets.current[i].y);
        }
        ctx.closePath();

        ctx.fillStyle = BIOME_COLORS[tile.biome];
        ctx.fill();

        // Stroke only if selected or zoom is high enough
        if (tile.id === selectedTileId) {
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2;
          ctx.stroke();
        } else if (camera.zoom > 0.4) {
          ctx.strokeStyle = '#334155';
          ctx.lineWidth = 0.5;
          ctx.stroke();
        }

        // Draw Resource
        if (tile.resource && camera.zoom > 0.6) {
          ctx.font = '12px serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = '#ffffff';
          ctx.fillText(RESOURCE_ICONS[tile.resource] || '', colCenterX, centerY);
        }

        // Draw City
        if (tile.cityId) {
          const city = cities[tile.cityId];
          const civ = civilizations[city.civId];
          ctx.fillStyle = civ?.color || '#ffffff';
          ctx.fillRect(colCenterX - 8, centerY - 8, 16, 16);
          ctx.strokeStyle = '#000000';
          ctx.lineWidth = 1;
          ctx.strokeRect(colCenterX - 8, centerY - 8, 16, 16);

          if (camera.zoom > 0.5) {
            ctx.font = 'bold 10px sans-serif';
            ctx.fillStyle = '#ffffff';
            ctx.fillText(city.name, colCenterX, centerY - 15);
          }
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
