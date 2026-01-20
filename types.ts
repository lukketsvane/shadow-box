export enum ViewMode {
  Perspective = '3d',
  Front = 'front',
  Top = 'top',
  Side = 'side',
}

export interface Transforms {
  scale: number;
  rotationX: number;
  rotationY: number;
  rotationZ: number;
}

export interface Volume {
  x: number;
  y: number;
  z: number;
}

export const VOLUME_MM: Volume = { x: 150, y: 50, z: 50 };
export const SCALE_FACTOR = 0.02; // Convert mm to scene units
export const BOX_SIZE: Volume = {
  x: VOLUME_MM.x * SCALE_FACTOR,
  y: VOLUME_MM.y * SCALE_FACTOR,
  z: VOLUME_MM.z * SCALE_FACTOR
};
