import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { Scene } from './components/Scene';
import { Controls } from './components/Controls';
import { Transforms, ViewMode } from './types';
import { loadModelFromFile, fitModelToBox } from './services/geometryUtils';
import { UploadCloud } from 'lucide-react';

const App: React.FC = () => {
  const [modelGroup, setModelGroup] = useState<THREE.Group | null>(null);
  const [loading, setLoading] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>(ViewMode.Perspective);
  const [showBox, setShowBox] = useState(true);
  const [showProjections, setShowProjections] = useState(true);
  const [dragActive, setDragActive] = useState(false);
  
  const [transforms, setTransforms] = useState<Transforms>({
    scale: 1,
    rotationX: 0,
    rotationY: 0,
    rotationZ: 0
  });

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = async (file: File) => {
    setLoading(true);
    try {
      const group = await loadModelFromFile(file);
      fitModelToBox(group, false); // Initial fit centered
      setModelGroup(group);
      
      // Reset State
      setTransforms({ scale: 1, rotationX: 0, rotationY: 0, rotationZ: 0 });
      setShowProjections(true);
    } catch (err) {
      console.error(err);
      alert('Failed to load model. Please use GLB, GLTF, STL, or OBJ.');
    } finally {
      setLoading(false);
    }
  };

  // Drag and Drop handlers
  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(true);
  };

  const onDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleAutoFit = () => {
    if (modelGroup) {
      // We clone the inner children to a new group to reset transforms cleanly for the fit calculation
      // Or simply reset current transforms before fitting
      const cleanGroup = modelGroup.clone(true); 
      // Reset rotations on the group before fitting logic calculates best orientation
      cleanGroup.rotation.set(0,0,0);
      cleanGroup.scale.set(1,1,1);
      
      fitModelToBox(cleanGroup, true); // true = auto orient
      setModelGroup(cleanGroup);
      setTransforms({ scale: 1, rotationX: 0, rotationY: 0, rotationZ: 0 });
    }
  };

  const handleReset = () => {
    if (modelGroup) {
        setTransforms({ scale: 1, rotationX: 0, rotationY: 0, rotationZ: 0 });
        setViewMode(ViewMode.Perspective);
    }
  };

  const handlePrint = () => {
    // Switch to front view before printing as per original logic for consistency
    if (viewMode === ViewMode.Perspective) {
      setViewMode(ViewMode.Front);
    }
    // Allow canvas to update
    setTimeout(() => {
      window.print();
    }, 100);
  };

  return (
    <div 
      className={`h-full w-full relative flex flex-col font-mono text-line select-none ${dragActive ? 'bg-gray-100' : 'bg-bg'}`}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
    >
      <div className="flex-1 relative cursor-grab active:cursor-grabbing">
        <Canvas
          shadows
          orthographic
          camera={{ zoom: 50, position: [4, 4, 4] }}
          gl={{ antialias: true, preserveDrawingBuffer: true }} // preserveDrawingBuffer needed for printing
          className="print:w-full print:h-screen print:absolute print:inset-0 print:z-50"
        >
          <Scene 
            modelGroup={modelGroup}
            transforms={transforms}
            viewMode={viewMode}
            showBox={showBox}
            showProjections={showProjections}
          />
        </Canvas>

        {/* Dropzone Overlay */}
        {!modelGroup && !loading && (
          <div 
            className={`absolute inset-0 flex items-center justify-center pointer-events-none transition-opacity duration-200 ${dragActive ? 'opacity-100 bg-white/90' : 'opacity-40'}`}
          >
            <div className="text-center">
              <UploadCloud className="w-8 h-8 mx-auto mb-2 text-line stroke-1" />
              <p className="text-[9px] uppercase tracking-widest">Drop model</p>
            </div>
          </div>
        )}

        {/* Loading Overlay */}
        {loading && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none bg-bg/50 z-50">
             <div className="text-[9px] uppercase tracking-widest animate-pulse">Loading...</div>
          </div>
        )}
      </div>

      {/* Interface Layer */}
      {modelGroup && (
        <div className="print:hidden">
          <Controls 
            viewMode={viewMode}
            setViewMode={setViewMode}
            transforms={transforms}
            setTransforms={setTransforms}
            showBox={showBox}
            setShowBox={setShowBox}
            showProjections={showProjections}
            setShowProjections={setShowProjections}
            onUpload={() => fileInputRef.current?.click()}
            onPrint={handlePrint}
            onAutoFit={handleAutoFit}
            onReset={handleReset}
          />
        </div>
      )}

      {/* Hidden File Input */}
      <input 
        type="file" 
        ref={fileInputRef} 
        className="hidden" 
        accept=".glb,.gltf,.stl,.obj" 
        onChange={(e) => {
            if (e.target.files && e.target.files[0]) handleFile(e.target.files[0]);
        }}
      />
    </div>
  );
};

export default App;
