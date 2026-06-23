import React, { useRef, useEffect, useCallback, useImperativeHandle, forwardRef } from 'react';
import { useGameStore } from '../stores/useGameStore';
import { axialToPixel, getHexCorners, pixelToAxial } from '../utils/hexMath';
import { BIOME_COLORS, RESOURCE_ICONS } from '../modules/world/renderUtils';

const HEX_SIZE = 30;
// Hex height is sqrt(3) * size
const HEX_HEIGHT = Math.sqrt(3) * HEX_SIZE;
// Hex width is 2 * size, but horizontal spacing is 1.5 * size
const HEX_WIDTH_SPACING = 1.5 * HEX_SIZE;

export interface GameCanvasHandle {
    jumpTo: (normX: number, normY: number) => void;
}

const GameCanvas = forwardRef<GameCanvasHandle>((_, ref) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { tiles, mapWidth, mapHeight, civilizations, cities, selectedTileId, selectTile } = useGameStore();

  const cameraRef = useRef({ x: 0, y: 0, zoom: 1 });
  const targetCameraRef = useRef({ x: 0, y: 0, zoom: 1 });
  const isDraggingRef = useRef(false);
  const lastMousePosRef = useRef({ x: 0, y: 0 });
  const requestRef = useRef<number>(0);

  const render = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const camera = cameraRef.current;
    const { width, height } = canvas;

    // Clear canvas
    ctx.clearRect(0, 0, width, height);

    ctx.save();
    ctx.translate(width / 2 + camera.x, height / 2 + camera.y);
    ctx.scale(camera.zoom, camera.zoom);

    // Frustum Culling Calculation
    // We need to find which tiles are visible in the current viewport.
    // Viewport bounds in world space:
    const viewLeft = (-width / 2 - camera.x) / camera.zoom;
    const viewRight = (width / 2 - camera.x) / camera.zoom;
    const viewTop = (-height / 2 - camera.y) / camera.zoom;
    const viewBottom = (height / 2 - camera.y) / camera.zoom;

    // Buffer to ensure smooth edges
    const buffer = HEX_SIZE * 2;

    // Render Tiles
    tiles.forEach((tile) => {
      const center = axialToPixel({ q: tile.q, r: tile.r }, HEX_SIZE);

      // Frustum Culling check
      if (center.x < viewLeft - buffer || center.x > viewRight + buffer ||
          center.y < viewTop - buffer || center.y > viewBottom + buffer) {
        return;
      }

      const corners = getHexCorners(center, HEX_SIZE);

      // Draw Hexagon
      ctx.beginPath();
      ctx.moveTo(corners[0].x, corners[0].y);
      for (let i = 1; i < 6; i++) {
        ctx.lineTo(corners[i].x, corners[i].y);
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

  // Optimized animation loop
  const animate = useCallback(() => {
    const lerp = (start: number, end: number, t: number) => start + (end - start) * t;
    const camera = cameraRef.current;
    const target = targetCameraRef.current;

    const dx = target.x - camera.x;
    const dy = target.y - camera.y;
    const dz = target.zoom - camera.zoom;

    // Check if we need to continue animating
    const isMoving = Math.abs(dx) > 0.01 || Math.abs(dy) > 0.01 || Math.abs(dz) > 0.001;

    if (isMoving) {
        camera.x = lerp(camera.x, target.x, 0.15);
        camera.y = lerp(camera.y, target.y, 0.15);
        camera.zoom = lerp(camera.zoom, target.zoom, 0.15);
        render();
    }

    requestRef.current = requestAnimationFrame(animate);
  }, [render]);

  useEffect(() => {
    requestRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(requestRef.current);
  }, [animate]);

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
    isDraggingRef.current = true;
    lastMousePosRef.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isDraggingRef.current) {
      const dx = (e.clientX - lastMousePosRef.current.x);
      const dy = (e.clientY - lastMousePosRef.current.y);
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

    // Get click position relative to canvas center and camera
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
    targetCameraRef.current.zoom = Math.max(0.2, Math.min(3, targetCameraRef.current.zoom + delta));
  };

  useImperativeHandle(ref, () => ({
    jumpTo: (normX: number, normY: number) => {
        const worldW = mapWidth * HEX_WIDTH_SPACING;
        const worldH = mapHeight * HEX_HEIGHT;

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
      onClick={handleClick}
      onWheel={handleWheel}
      className="cursor-grab active:cursor-grabbing"
    />
  );
});

export default GameCanvas;
