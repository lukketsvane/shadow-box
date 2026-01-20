import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader';
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader';
import { BOX_SIZE, SCALE_FACTOR, Volume } from '../types';

// Standard material used for the model
export const standardMaterial = new THREE.MeshStandardMaterial({
  color: 0xf5f4f2,
  metalness: 0,
  roughness: 0.8,
  side: THREE.DoubleSide
});

export const loadModelFromFile = (file: File): Promise<THREE.Group> => {
  return new Promise((resolve, reject) => {
    const ext = file.name.split('.').pop()?.toLowerCase();
    const reader = new FileReader();

    reader.onload = (e) => {
      const arrayBuffer = e.target?.result as ArrayBuffer;
      
      try {
        if (ext === 'glb' || ext === 'gltf') {
          new GLTFLoader().parse(arrayBuffer, '', (gltf) => {
            const group = cleanModel(gltf.scene);
            resolve(group);
          }, (err) => reject(err));
        } else if (ext === 'stl') {
          const geometry = new STLLoader().parse(arrayBuffer);
          const mesh = new THREE.Mesh(geometry, standardMaterial);
          const group = new THREE.Group();
          group.add(mesh);
          resolve(cleanModel(group));
        } else if (ext === 'obj') {
          const text = new TextDecoder().decode(arrayBuffer);
          const group = new OBJLoader().parse(text);
          resolve(cleanModel(group));
        } else {
          reject(new Error('Unsupported file format'));
        }
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = reject;
    reader.readAsArrayBuffer(file);
  });
};

function cleanModel(group: THREE.Group): THREE.Group {
  group.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const mesh = child as THREE.Mesh;
      mesh.material = standardMaterial;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
    }
  });
  return group;
}

export const getModelDimensions = (object: THREE.Object3D): Volume => {
  const box = new THREE.Box3().setFromObject(object);
  const size = box.getSize(new THREE.Vector3());
  return {
    x: size.x / SCALE_FACTOR,
    y: size.y / SCALE_FACTOR,
    z: size.z / SCALE_FACTOR
  };
};

export const fitModelToBox = (object: THREE.Object3D, autoOrient: boolean = false): void => {
  object.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(object);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());

  // Center object
  object.position.sub(center);

  // Auto Orientation Logic
  if (autoOrient) {
     const dims = [
      { axis: 'x', size: size.x },
      { axis: 'y', size: size.y },
      { axis: 'z', size: size.z }
    ].sort((a, b) => b.size - a.size);
    
    const [longest, medium] = [dims[0].axis, dims[1].axis];
    
    if (longest === 'y' && medium === 'x') {
      object.rotation.z = Math.PI / 2;
    } else if (longest === 'y' && medium === 'z') {
      object.rotation.z = Math.PI / 2;
      object.rotation.x = Math.PI / 2;
    } else if (longest === 'z' && medium === 'x') {
      object.rotation.y = Math.PI / 2;
    } else if (longest === 'z' && medium === 'y') {
      object.rotation.x = Math.PI / 2;
    } else if (longest === 'x' && medium === 'z') {
      object.rotation.x = Math.PI / 2;
    }
    object.updateMatrixWorld(true);
  }

  // Re-measure after rotation
  const newBox = new THREE.Box3().setFromObject(object);
  const newSize = newBox.getSize(new THREE.Vector3());
  
  // Scale to fit
  const margin = 0.9;
  const scaleX = (BOX_SIZE.x * margin) / newSize.x;
  const scaleY = (BOX_SIZE.y * margin) / newSize.y;
  const scaleZ = (BOX_SIZE.z * margin) / newSize.z;
  const uniformScale = Math.min(scaleX, scaleY, scaleZ);

  object.scale.multiplyScalar(uniformScale);
  
  // Final Center Adjustment
  object.updateMatrixWorld(true);
  const finalBox = new THREE.Box3().setFromObject(object);
  const finalCenter = finalBox.getCenter(new THREE.Vector3());
  object.position.sub(finalCenter);
};

export const generateSilhouetteTexture = (object: THREE.Object3D, view: 'front' | 'side' | 'top' | 'back'): string => {
  const resolution = 512;
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Scene Box Dimensions
  const bx = BOX_SIZE.x;
  const by = BOX_SIZE.y;
  const bz = BOX_SIZE.z;

  let w, h;
  let mapX: (v: THREE.Vector3) => number;
  let mapY: (v: THREE.Vector3) => number;

  // Determine Canvas Size and Mapping based on View
  if (view === 'front') { 
    // Front: Looking from +Z. Projection Plane XY.
    // Width: X, Height: Y
    w = resolution; 
    h = Math.round(resolution * (by / bx));
    mapX = (v) => (v.x / (bx/2) + 1) * w / 2;
    mapY = (v) => (1 - v.y / (by/2)) * h / 2;
  } else if (view === 'back') {
    // Back: Looking from -Z. Projection Plane XY (Reversed X).
    // Width: X, Height: Y
    w = resolution;
    h = Math.round(resolution * (by / bx));
    mapX = (v) => (1 - v.x / (bx/2)) * w / 2; // Invert X
    mapY = (v) => (1 - v.y / (by/2)) * h / 2;
  } else if (view === 'top') {
    // Top: Looking from +Y. Projection Plane XZ.
    // Width: X, Height: Z
    w = resolution;
    h = Math.round(resolution * (bz / bx));
    mapX = (v) => (v.x / (bx/2) + 1) * w / 2;
    mapY = (v) => (v.z / (bz/2) + 1) * h / 2;
  } else { // side
    // Side: Looking from +X. Projection Plane ZY.
    // Width: Z, Height: Y
    w = Math.round(resolution * (bz / by)); // Should be width of view (Z) vs height (Y)
    // Wait, usually resolution is width. Let's fix aspect.
    // If we map Z to width and Y to height.
    w = Math.round(resolution * (bz / by));
    // Actually simpler:
    const aspect = bz / by;
    w = Math.round(resolution * aspect);
    h = resolution; 
    // If aspect > 1, w > resolution. 
    // Let's stick to standard w=resolution for main axis.
    if (aspect > 1) {
       w = resolution;
       h = Math.round(resolution / aspect);
    } else {
       h = resolution;
       w = Math.round(resolution * aspect);
    }
    
    mapX = (v) => (v.z / (bz/2) + 1) * w / 2;
    mapY = (v) => (1 - v.y / (by/2)) * h / 2;
  }

  canvas.width = w;
  canvas.height = h;

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#000000';

  object.traverse((child) => {
    if ((child as THREE.Mesh).isMesh && (child as THREE.Mesh).geometry) {
      const mesh = child as THREE.Mesh;
      const pos = mesh.geometry.attributes.position;
      const index = mesh.geometry.index;
      const matrix = mesh.matrixWorld;
      
      const triangleCount = index ? index.count / 3 : pos.count / 3;

      for (let i = 0; i < triangleCount; i++) {
        ctx.beginPath();
        for (let j = 0; j < 3; j++) {
          const idx = index ? index.getX(i * 3 + j) : i * 3 + j;
          const v = new THREE.Vector3(pos.getX(idx), pos.getY(idx), pos.getZ(idx));
          v.applyMatrix4(matrix);

          const px = mapX(v);
          const py = mapY(v);

          if (j === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
      }
    }
  });

  return canvas.toDataURL();
};