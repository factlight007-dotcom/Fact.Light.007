import React, { useRef, useEffect, useState, useCallback, useImperativeHandle, forwardRef } from 'react';
import { useGameStore } from '../stores/useGameStore';
import { pixelToAxial, Point } from '../utils/hexMath';
import { BIOME_COLORS, RESOURCE_ICONS } from '../modules/world/renderUtils';
import { getTileId } from '../types/world';

const HEX_SIZE = 30;
const SQRT_3 = Math.sqrt(3);
const SQRT_3_2 = SQRT_3 / 2;
const SQRT_3_3 = SQRT_3 / 3;

// Pre-calculate hex offsets for rendering to avoid redundant math
const HEX_OFFSETS: Point[] = Array.from({ length: 6 }, (_, i) => {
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

  // Use refs for camera and target to avoid React re-renders during high-frequency updates
  const cameraRef = useRef({ x: 0, y: 0, zoom: 1 });
  const targetCameraRef = useRef({ x: 0, y: 0, zoom: 1 });
  const [isDragging, setIsDragging] = useState(false);
  const lastMousePos = useRef({ x: 0, y: 0 });

  const render = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const camera = cameraRef.current;
    const width = canvas.width;
    const height = canvas.height;

    // Clear canvas
    ctx.clearRect(0, 0, width, height);

    ctx.save();
    ctx.translate(width / 2 + camera.x, height / 2 + camera.y);
    ctx.scale(camera.zoom, camera.zoom);

    // Calculate frustum bounds in world space
    const left = (-width / 2 - camera.x) / camera.zoom;
    const right = (width / 2 - camera.x) / camera.zoom;
    const top = (-height / 2 - camera.y) / camera.zoom;
    const bottom = (height / 2 - camera.y) / camera.zoom;

    // Convert corners to axial to find visible range
    const corners = [
        { x: left, y: top },
        { x: right, y: top },
        { x: left, y: bottom },
        { x: right, y: bottom }
    ];

    let minQ = Infinity, maxQ = -Infinity, minR = Infinity, maxR = -Infinity;

    corners.forEach(p => {
        const q = (2 / 3 * p.x) / HEX_SIZE;
        const r = (-1 / 3 * p.x + SQRT_3_3 * p.y) / HEX_SIZE;
        minQ = Math.min(minQ, q);
        maxQ = Math.max(maxQ, q);
        minR = Math.min(minR, r);
        maxR = Math.max(maxR, r);
    });

    // Add buffer for hex edges
    const startQ = Math.floor(minQ) - 1;
    const endQ = Math.ceil(maxQ) + 1;
    const startR = Math.floor(minR) - 1;
    const endR = Math.ceil(maxR) + 1;

    // Optimization: Only iterate over visible tiles (Frustum Culling)
    for (let q = startQ; q <= endQ; q++) {
        // Pre-calculate x and part of y that only depends on q
        const x_base = HEX_SIZE * 1.5 * q;
        const y_base_q = HEX_SIZE * SQRT_3_2 * q;

        for (let r = startR; r <= endR; r++) {
            const tile = tiles.get(getTileId(q, r));
            if (!tile) continue;

            const centerX = x_base;
            const centerY = y_base_q + HEX_SIZE * SQRT_3 * r;

            // Draw Hexagon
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
            if (tile.id === selectedTileId) {
                ctx.strokeStyle = '#ffffff';
                ctx.lineWidth = 2;
                ctx.stroke();
            } else {
                ctx.strokeStyle = '#334155';
                ctx.lineWidth = 0.5;
                ctx.stroke();
            }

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
  }, [tiles, civilizations, cities, selectedTileId]);

  // Smooth camera animation using requestAnimationFrame
  useEffect(() => {
    let frameId: number;
    const lerp = (start: number, end: number, t: number) => start + (end - start) * t;

    const animate = () => {
        const cam = cameraRef.current;
        const target = targetCameraRef.current;

        // Update camera position with smooth interpolation
        cam.x = lerp(cam.x, target.x, 0.15);
        cam.y = lerp(cam.y, target.y, 0.15);
        cam.zoom = lerp(cam.zoom, target.zoom, 0.15);

        render();
        frameId = requestAnimationFrame(animate);
    };

    animate();
    return () => cancelAnimationFrame(frameId);
  }, [render]);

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
    lastMousePos.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isDragging) {
      const dx = (e.clientX - lastMousePos.current.x);
      const dy = (e.clientY - lastMousePos.current.y);
      targetCameraRef.current.x += dx;
      targetCameraRef.current.y += dy;
      lastMousePos.current = { x: e.clientX, y: e.clientY };
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleClick = (e: React.MouseEvent) => {
    if (isDragging) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const camera = cameraRef.current;
    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    const worldX = (mouseX - canvas.width / 2 - camera.x) / camera.zoom;
    const worldY = (mouseY - canvas.height / 2 - camera.y) / camera.zoom;

    const axial = pixelToAxial({ x: worldX, y: worldY }, HEX_SIZE);
    const tileId = getTileId(axial.q, axial.r);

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
        const worldW = mapWidth * HEX_SIZE * 1.5;
        const worldH = mapHeight * HEX_SIZE * SQRT_3;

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
