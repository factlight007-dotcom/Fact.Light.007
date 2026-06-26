/**
 * Axial coordinates (q, r) for hex grid calculations.
 * Reference: https://www.redblobgames.com/grids/hexagons/
 */
export interface Axial {
  q: number;
  r: number;
}

export interface Cube {
  x: number;
  y: number;
  z: number;
}

export interface Point {
  x: number;
  y: number;
}

export function axialToCube(axial: Axial): Cube {
  const x = axial.q;
  const z = axial.r;
  const y = -x - z;
  return { x, y, z };
}

export function cubeToAxial(cube: Cube): Axial {
  const q = cube.x;
  const r = cube.z;
  return { q, r };
}

export function axialDistance(a: Axial, b: Axial): number {
  const ac = axialToCube(a);
  const bc = axialToCube(b);
  return (Math.abs(ac.x - bc.x) + Math.abs(ac.y - bc.y) + Math.abs(ac.z - bc.z)) / 2;
}

export const AXIAL_DIRECTIONS: Axial[] = [
  { q: 1, r: 0 }, { q: 1, r: -1 }, { q: 0, r: -1 },
  { q: -1, r: 0 }, { q: -1, r: 1 }, { q: 0, r: 1 }
];

export function axialNeighbor(axial: Axial, direction: number): Axial {
  const dir = AXIAL_DIRECTIONS[direction];
  return { q: axial.q + dir.q, r: axial.r + dir.r };
}

export function getAxialNeighbors(axial: Axial): Axial[] {
  return AXIAL_DIRECTIONS.map(dir => ({
    q: axial.q + dir.q,
    r: axial.r + dir.r
  }));
}

export const SQRT_3 = Math.sqrt(3);
export const SQRT_3_2 = SQRT_3 / 2;
export const SQRT_3_3 = SQRT_3 / 3;

/**
 * Converts axial coordinates to pixel coordinates.
 * size is the distance from the center to a corner.
 */
export function axialToPixel(axial: Axial, size: number): Point {
  const x = size * (1.5 * axial.q);
  const y = size * (SQRT_3_2 * axial.q + SQRT_3 * axial.r);
  return { x, y };
}

/**
 * Converts pixel coordinates to axial coordinates.
 */
export function pixelToAxial(point: Point, size: number): Axial {
  const q = (2 / 3 * point.x) / size;
  const r = (-1 / 3 * point.x + SQRT_3_3 * point.y) / size;
  return axialRound({ q, r });
}

export function axialRound(axial: Axial): Axial {
  const cube = axialToCube(axial);
  let rx = Math.round(cube.x);
  let ry = Math.round(cube.y);
  let rz = Math.round(cube.z);

  const x_diff = Math.abs(rx - cube.x);
  const y_diff = Math.abs(ry - cube.y);
  const z_diff = Math.abs(rz - cube.z);

  if (x_diff > y_diff && x_diff > z_diff) {
    rx = -ry - rz;
  } else if (y_diff > z_diff) {
    ry = -rx - rz;
  } else {
    rz = -rx - ry;
  }

  return cubeToAxial({ x: rx, y: ry, z: rz });
}

/**
 * Returns the 6 corners of a hexagon in pixel coordinates.
 */
export function getHexCorners(center: Point, size: number): Point[] {
  const corners: Point[] = [];
  for (let i = 0; i < 6; i++) {
    const angle_deg = 60 * i;
    const angle_rad = Math.PI / 180 * angle_deg;
    corners.push({
      x: center.x + size * Math.cos(angle_rad),
      y: center.y + size * Math.sin(angle_rad)
    });
  }
  return corners;
}
