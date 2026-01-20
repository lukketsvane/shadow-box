import React, { useEffect, useRef, useState, useMemo } from 'react';
import * as THREE from 'three';
import { useThree, useFrame } from '@react-three/fiber';
import { OrbitControls, useTexture } from '@react-three/drei';
import { BOX_SIZE, Transforms, ViewMode } from '../types';
import { generateSilhouetteTexture } from '../services/geometryUtils';

interface SceneProps {
  modelGroup: THREE.Group | null;
  transforms: Transforms;
  viewMode: ViewMode;
  showBox: boolean;
  showProjections: boolean;
}

const ProjectionPlane: React.FC<{
  textureUrl: string | null;
  width: number;
  height: number;
  position: [number, number, number];
  rotation: [number, number, number];
}> = ({ textureUrl, width, height, position, rotation }) => {
  if (!textureUrl) return null;

  const texture = useMemo(() => {
    if (!textureUrl) return null;
    const t = new THREE.TextureLoader().load(textureUrl);
    t.minFilter = THREE.LinearFilter;
    return t;
  }, [textureUrl]);

  if (!texture) return null;

  return (
    <mesh position={new THREE.Vector3(...position)} rotation={new THREE.Euler(...rotation)}>
      <planeGeometry args={[width, height]} />
      <meshBasicMaterial map={texture} transparent side={THREE.DoubleSide} depthWrite={false} />
    </mesh>
  );
};

export const Scene: React.FC<SceneProps> = ({ 
  modelGroup, 
  transforms, 
  viewMode, 
  showBox, 
  showProjections 
}) => {
  const { camera, scene, gl } = useThree();
  const controlsRef = useRef<any>(null);
  const groupRef = useRef<THREE.Group>(null);
  const [textures, setTextures] = useState({ front: '', top: '', side: '' });

  // Update camera based on view mode
  useEffect(() => {
    const d = 8;
    const target = new THREE.Vector3(0, 0, 0);
    
    switch (viewMode) {
      case ViewMode.Perspective:
        camera.position.set(4, 4, 4);
        break;
      case ViewMode.Front:
        camera.position.set(0, 0, d);
        break;
      case ViewMode.Top:
        camera.position.set(0, d, 0.001); // Slight offset to avoid gimbal lock
        break;
      case ViewMode.Side:
        camera.position.set(d, 0, 0);
        break;
    }
    
    camera.lookAt(target);
    camera.updateProjectionMatrix();
    
    if (controlsRef.current) {
      controlsRef.current.target.copy(target);
      controlsRef.current.update();
      controlsRef.current.enabled = viewMode === ViewMode.Perspective;
    }
  }, [viewMode, camera]);

  // Handle Model Transforms and Silhouette Generation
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

    // Generate projections (Debounce could be added for performance, but we'll do direct for responsiveness)
    if (showProjections) {
        // We use the groupRef which contains the model.
        // Important: generateSilhouetteTexture traverses children.
        const front = generateSilhouetteTexture(groupRef.current, 'z');
        const top = generateSilhouetteTexture(groupRef.current, 'y');
        const side = generateSilhouetteTexture(groupRef.current, 'x');
        setTextures({ front, top, side });
    }

  }, [modelGroup, transforms, showProjections]);

  // Edges
  const Edges = ({ geometry }: { geometry: THREE.BufferGeometry }) => {
    return (
      <lineSegments>
        <edgesGeometry args={[geometry, 20]} />
        <lineBasicMaterial color="#1a1a1a" />
      </lineSegments>
    )
  }

  const halfX = BOX_SIZE.x / 2;
  const halfY = BOX_SIZE.y / 2;
  const halfZ = BOX_SIZE.z / 2;

  return (
    <>
      <OrbitControls ref={controlsRef} enableDamping dampingFactor={0.05} />
      
      <ambientLight intensity={0.9} />
      <directionalLight position={[5, 10, 5]} intensity={0.3} />

      {/* The Model */}
      {modelGroup && (
        <group ref={groupRef}>
          <primitive object={modelGroup} />
          {/* Helper to render edges for all meshes in the group */}
          {modelGroup.children.map((child: any) => 
            child.isMesh ? <Edges key={child.uuid} geometry={child.geometry} /> : null
          )}
        </group>
      )}

      {/* Bounding Box */}
      {showBox && (
        <lineSegments>
            <edgesGeometry args={[new THREE.BoxGeometry(BOX_SIZE.x, BOX_SIZE.y, BOX_SIZE.z)]} />
            <lineBasicMaterial color="#c0c0c0" />
        </lineSegments>
      )}

      {/* Projections */}
      {showProjections && modelGroup && (
        <group>
          {/* Front/Back (XY) */}
          <ProjectionPlane textureUrl={textures.front} width={BOX_SIZE.x} height={BOX_SIZE.y} 
            position={[0, 0, -halfZ - 0.005]} rotation={[0, 0, 0]} />
          <ProjectionPlane textureUrl={textures.front} width={BOX_SIZE.x} height={BOX_SIZE.y} 
            position={[0, 0, halfZ + 0.005]} rotation={[0, Math.PI, 0]} />

          {/* Top/Bottom (XZ) */}
          <ProjectionPlane textureUrl={textures.top} width={BOX_SIZE.x} height={BOX_SIZE.z} 
            position={[0, halfY + 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]} />
          <ProjectionPlane textureUrl={textures.top} width={BOX_SIZE.x} height={BOX_SIZE.z} 
            position={[0, -halfY - 0.005, 0]} rotation={[Math.PI / 2, 0, 0]} />

          {/* Left/Right (YZ) */}
          <ProjectionPlane textureUrl={textures.side} width={BOX_SIZE.z} height={BOX_SIZE.y} 
            position={[halfX + 0.005, 0, 0]} rotation={[0, Math.PI / 2, 0]} />
          <ProjectionPlane textureUrl={textures.side} width={BOX_SIZE.z} height={BOX_SIZE.y} 
            position={[-halfX - 0.005, 0, 0]} rotation={[0, -Math.PI / 2, 0]} />
        </group>
      )}
    </>
  );
};
