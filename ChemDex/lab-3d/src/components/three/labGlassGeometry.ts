import * as THREE from 'three';
import { vesselContours } from '../../science/vesselContours';

export function turnProfile(points: number[][], segments = 48) {
  return new THREE.LatheGeometry(
    points.map(([r, y]) => new THREE.Vector2(r, y)),
    segments,
  );
}

// One continuous shoulder and an open neck. Keep the stock animation outlet at y = 0.92.
export const bottleShell = turnProfile([
  [0, -0.625],
  [0.314, -0.625],
  [0.35, -0.619],
  [0.369, -0.599],
  [0.374, -0.57],
  [0.374, 0.41],
  [0.37, 0.47],
  [0.354, 0.52],
  [0.314, 0.567],
  [0.238, 0.609],
  [0.176, 0.642],
  [0.143, 0.677],
  [0.136, 0.715],
  [0.136, 0.76],
  [0.145, 0.773],
  [0.145, 0.79],
  [0.132, 0.8],
  [0.132, 0.86],
  [0.143, 0.867],
  [0.143, 0.9],
  [0.127, 0.92],
  [0.108, 0.92],
  [0.108, 0.735],
]);
export const bottleLabel = new THREE.CylinderGeometry(0.377, 0.377, 0.345, 20, 1, true, -0.84, 1.68);
export const bottleFill = turnProfile([
  [0, -0.569],
  [0.332, -0.569],
  [0.35, -0.546],
  [0.35, 0.287],
  [0.343, 0.279],
  [0.313, 0.275],
  [0, 0.275],
]);

// Flutes are part of the same indexed mesh, avoiding a draw call per ridge.
export function ribbedCap() {
  const geo = turnProfile(
    [
      [0, 0],
      [0.92, 0],
      [0.98, 0.04],
      [0.98, 0.13],
      [0.92, 0.16],
      [0.98, 0.19],
      [1, 0.23],
      [1, 0.84],
      [0.98, 0.91],
      [0.92, 0.97],
      [0.84, 1],
      [0.74, 1],
      [0.72, 0.97],
      [0, 0.97],
    ],
    96,
  );
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    if (p.getY(i) < 0.21 || p.getY(i) > 0.88) continue;
    const theta = Math.atan2(p.getX(i), p.getZ(i));
    const scale = 1 + 0.029 * Math.cos(32 * theta);
    p.setXYZ(i, p.getX(i) * scale, p.getY(i), p.getZ(i) * scale);
  }
  geo.computeVertexNormals();
  return geo;
}
export const capMesh = ribbedCap();

export function closureDimensions(type: string) {
  const { outer, inner } = vesselContours(type);
  const [rim, y] = outer[outer.length - 1];
  const bore = inner[inner.length - 1][0];
  return { rim, bore, y, depth: Math.min(0.18, bore * 0.54) };
}
export function createPlug(type: string, hole = 0) {
  const { rim, bore, depth } = closureDimensions(type);
  return turnProfile([
    [hole, -depth],
    [bore * 0.85, -depth],
    [bore * 0.91, -depth * 0.94],
    [bore * 0.997, -0.015],
    [bore * 0.997, 0.003],
    [rim * 1.02, 0.003],
    [rim * 1.045, 0.021],
    [rim * 1.045, 0.073],
    [rim * 1.015, 0.089],
    [rim * 0.9, 0.094],
    [rim * 0.88, 0.088],
    [rim * 0.86, 0.094],
    [hole, 0.094],
    [hole, -depth],
  ]);
}
export const crucibleCover = turnProfile([
  [0, 0],
  [0.7, 0],
  [0.745, 0.012],
  [0.75, 0.032],
  [0.724, 0.055],
  [0.61, 0.07],
  [0.42, 0.11],
  [0.14, 0.134],
  [0.084, 0.15],
  [0.078, 0.21],
  [0.115, 0.225],
  [0.12, 0.25],
  [0.106, 0.27],
  [0, 0.28],
]);
export const petriCover = turnProfile([
  [1.195, -0.135],
  [1.22, -0.135],
  [1.225, -0.126],
  [1.225, 0.002],
  [1.213, 0.024],
  [1.19, 0.032],
  [0, 0.032],
  [0, 0],
  [1.186, 0],
  [1.195, -0.009],
  [1.195, -0.135],
]);
