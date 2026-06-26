import React, { useRef, useEffect, useState, useCallback, useImperativeHandle, forwardRef } from 'react';
import { useGameStore } from '../stores/useGameStore';
import { axialToPixel, pixelToAxial, SQRT_3 } from '../utils/hexMath';
import { getTileId } from '../types/world';
import { BIOME_COLORS, RESOURCE_ICONS } from '../modules/world/renderUtils';

const HEX_SIZE = 30;

// Pre-calculate corner offsets for optimization
const HEX_CORNERS = Array.from({ length: 6 }, (_, i) => {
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

    // Frustum Culling Logic:
    // Determine the visible range of axial coordinates (q, r)
    // Canvas dimensions in world space
    const viewWidth = canvas.width / camera.zoom;
    const viewHeight = canvas.height / camera.zoom;

    // Viewport top-left and bottom-right in world space
    const topLeftX = (-canvas.width / 2 - camera.x) / camera.zoom;
    const topLeftY = (-canvas.height / 2 - camera.y) / camera.zoom;
    const bottomRightX = topLeftX + viewWidth;
    const bottomRightY = topLeftY + viewHeight;

    // Add padding (1.5 * HEX_SIZE) to ensure partial tiles are rendered
    const padding = HEX_SIZE * 1.5;

    // Convert world boundaries to axial coordinate ranges
    // We check all 4 corners of the viewport to find the min/max axial coordinates
    const corners = [
      pixelToAxial({ x: topLeftX - padding, y: topLeftY - padding }, HEX_SIZE),
      pixelToAxial({ x: bottomRightX + padding, y: topLeftY - padding }, HEX_SIZE),
      pixelToAxial({ x: topLeftX - padding, y: bottomRightY + padding }, HEX_SIZE),
      pixelToAxial({ x: bottomRightX + padding, y: bottomRightY + padding }, HEX_SIZE)
    ];

    const qMin = Math.max(Math.min(...corners.map(c => c.q)), -Math.floor(mapHeight / 2) - mapWidth);
    const qMax = Math.min(Math.max(...corners.map(c => c.q)), mapWidth);
    const rMin = Math.max(Math.min(...corners.map(c => c.r)), -Math.floor(mapWidth / 2) - mapHeight);
    const rMax = Math.min(Math.max(...corners.map(c => c.r)), mapHeight);

    // Render only visible tiles
    for (let r = rMin; r <= rMax; r++) {
      for (let q = qMin; q <= qMax; q++) {
        const tileId = getTileId(q, r);
        const tile = tiles.get(tileId);
        if (!tile) continue;

        const center = axialToPixel({ q: tile.q, r: tile.r }, HEX_SIZE);

        // Draw Hexagon using pre-calculated offsets
        ctx.beginPath();
        ctx.moveTo(center.x + HEX_CORNERS[0].x, center.y + HEX_CORNERS[0].y);
        for (let i = 1; i < 6; i++) {
          ctx.lineTo(center.x + HEX_CORNERS[i].x, center.y + HEX_CORNERS[i].y);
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
  }, [tiles, camera, civilizations, cities, selectedTileId, mapWidth, mapHeight]);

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
