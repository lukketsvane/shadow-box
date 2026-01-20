import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { BOX_SIZE, Transforms } from '../types';
import { generateSilhouetteTexture, getModelDimensions } from '../services/geometryUtils';

interface SceneProps {
  modelGroup: THREE.Group | null;
  transforms: Transforms;
  onUpdateProjections: (urls: { front: string; side: string; top: string; back: string }, dims: {x:number, y:number, z:number}) => void;
}

export const Scene: React.FC<SceneProps> = ({ 
  modelGroup, 
  transforms, 
  onUpdateProjections
}) => {
  const { camera } = useThree();
  const groupRef = useRef<THREE.Group>(null);
  const controlsRef = useRef<any>(null);

  // Initial Camera Setup
  useEffect(() => {
    camera.position.set(4, 4, 4);
    camera.lookAt(0, 0, 0);
  }, [camera]);

  // Handle Model Transforms and Projections
  useEffect(() => {
    if (!modelGroup || !groupRef.current) return;

    // Apply transforms
    groupRef.current.rotation.set(
      THREE.MathUtils.degToRad(transforms.rotationX),
      THREE.MathUtils.degToRad(transforms.rotationY),
      THREE.MathUtils.degToRad(transforms.rotationZ)
    );
    groupRef.current.scale.set(transforms.scale, transforms.scale, transforms.scale);
    groupRef.current.updateMatrixWorld(true);

    // Generate projections for UI
    // We use a small timeout to avoid blocking the render loop significantly if this updates fast
    const timer = setTimeout(() => {
        if(groupRef.current) {
            const front = generateSilhouetteTexture(groupRef.current, 'front');
            const side = generateSilhouetteTexture(groupRef.current, 'side');
            const top = generateSilhouetteTexture(groupRef.current, 'top');
            const back = generateSilhouetteTexture(groupRef.current, 'back');
            const dims = getModelDimensions(groupRef.current);
            onUpdateProjections({ front, side, top, back }, dims);
        }
    }, 10);

    return () => clearTimeout(timer);

  }, [modelGroup, transforms, onUpdateProjections]);

  // Edges Helper
  const Edges = ({ geometry }: { geometry: THREE.BufferGeometry }) => (
    <lineSegments>
      <edgesGeometry args={[geometry, 25]} />
      <lineBasicMaterial color="#1a1a1a" />
    </lineSegments>
  );

  return (
    <>
      <OrbitControls ref={controlsRef} enableDamping dampingFactor={0.05} />
      
      <ambientLight intensity={0.9} />
      <directionalLight position={[5, 10, 5]} intensity={0.3} />

      {/* The Model */}
      {modelGroup && (
        <group ref={groupRef}>
          <primitive object={modelGroup} />
          {modelGroup.children.map((child: any) => 
            child.isMesh ? <Edges key={child.uuid} geometry={child.geometry} /> : null
          )}
        </group>
      )}

      {/* Bounding Box Outline */}
      <lineSegments>
          <edgesGeometry args={[new THREE.BoxGeometry(BOX_SIZE.x, BOX_SIZE.y, BOX_SIZE.z)]} />
          <lineBasicMaterial color="#e0ddd8" />
      </lineSegments>
    </>
  );
};