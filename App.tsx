import React, { useState, useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { Scene } from './components/Scene';
import { Controls } from './components/Controls';
import { Transforms } from './types';
import { loadModelFromFile, fitModelToBox } from './services/geometryUtils';
import { UploadCloud, Eye, RotateCw, Copy, X, RefreshCw } from 'lucide-react';

const App: React.FC = () => {
  const [modelGroup, setModelGroup] = useState<THREE.Group | null>(null);
  const [loading, setLoading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  
  const [transforms, setTransforms] = useState<Transforms>({
    scale: 1,
    rotationX: 0,
    rotationY: 0,
    rotationZ: 0
  });

  const [projections, setProjections] = useState({
    front: '',
    side: '',
    top: '',
    back: ''
  });

  const [dimensions, setDimensions] = useState({ x: 0, y: 0, z: 0 });

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = async (file: File) => {
    setLoading(true);
    try {
      const group = await loadModelFromFile(file);
      fitModelToBox(group, false);
      setModelGroup(group);
      setTransforms({ scale: 1, rotationX: 0, rotationY: 0, rotationZ: 0 });
    } catch (err) {
      console.error(err);
      alert('Failed to load model.');
    } finally {
      setLoading(false);
    }
  };

  const handleAutoFit = () => {
    if (modelGroup) {
      const cleanGroup = modelGroup.clone(true); 
      cleanGroup.rotation.set(0,0,0);
      cleanGroup.scale.set(1,1,1);
      fitModelToBox(cleanGroup, true);
      setModelGroup(cleanGroup);
      setTransforms({ scale: 1, rotationX: 0, rotationY: 0, rotationZ: 0 });
    }
  };

  const handleReset = () => {
    if (modelGroup) {
      setTransforms({ scale: 1, rotationX: 0, rotationY: 0, rotationZ: 0 });
    }
  };

  const handleDownload = () => {
    window.print();
  };

  // Drag handlers
  const onDragOver = (e: React.DragEvent) => { e.preventDefault(); setDragActive(true); };
  const onDragLeave = (e: React.DragEvent) => { e.preventDefault(); setDragActive(false); };
  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    if (e.dataTransfer.files?.[0]) handleFile(e.dataTransfer.files[0]);
  };

  return (
    <div className="flex flex-col h-full bg-bg font-mono text-line overflow-hidden">
      
      {/* Header */}
      <div className="h-12 border-b border-border bg-ui flex items-center justify-between px-4 shrink-0 z-10">
        <div className="flex items-center gap-2 text-muted">
           <div className="p-1 border border-border rounded"><Eye size={14} /></div>
           <span className="text-xs">Projection tool · HTML</span>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center border border-border rounded px-2 py-1 gap-2 bg-white">
            <span className="text-xs">Copy</span>
            <span className="text-[10px] opacity-50">▼</span>
          </div>
          <RefreshCw size={14} className="text-muted" />
          <X size={16} className="text-muted" />
        </div>
      </div>

      {/* Main Content Area - Scrollable */}
      <div 
        className="flex-1 overflow-y-auto overflow-x-hidden flex flex-col relative"
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
      >
        
        {/* 3D Viewport - Top Section */}
        <div className="h-[40vh] w-full relative bg-white shrink-0">
          <Canvas
            shadows
            orthographic
            camera={{ zoom: 50, position: [4, 4, 4] }}
            gl={{ antialias: true, preserveDrawingBuffer: true }}
            className="w-full h-full"
          >
            <Scene 
              modelGroup={modelGroup}
              transforms={transforms}
              onUpdateProjections={(urls, dims) => {
                setProjections(urls);
                setDimensions(dims);
              }}
            />
          </Canvas>

          {/* Empty State / Drop Overlay */}
          {!modelGroup && !loading && (
             <div className={`absolute inset-0 flex flex-col items-center justify-center pointer-events-none transition-opacity duration-200 ${dragActive ? 'bg-white/90' : ''}`}>
               <UploadCloud className="text-muted mb-2 opacity-50" />
               <p className="text-[10px] uppercase text-muted tracking-widest">Drop GLB / STL / OBJ</p>
               <button onClick={() => fileInputRef.current?.click()} className="mt-4 px-4 py-2 bg-line text-white text-xs rounded pointer-events-auto">Browse Files</button>
             </div>
          )}
          
          {loading && (
            <div className="absolute inset-0 flex items-center justify-center bg-white/80 z-20">
              <span className="text-xs animate-pulse">GENERATING...</span>
            </div>
          )}
        </div>

        {/* Projections Grid - Middle Section */}
        {modelGroup && (
          <div className="grid grid-cols-2 gap-px bg-border border-t border-border shrink-0">
            <ProjectionCell title="FRONT" src={projections.front} />
            <ProjectionCell title="SIDE" src={projections.side} />
            <ProjectionCell title="TOP" src={projections.top} />
            <ProjectionCell title="BACK" src={projections.back} />
          </div>
        )}

      </div>

      {/* Controls - Bottom Section */}
      <div className="shrink-0 z-20">
         <Controls 
           transforms={transforms}
           setTransforms={setTransforms}
           dimensions={dimensions}
           onAutoFit={handleAutoFit}
           onReset={handleReset}
           onDownload={handleDownload}
         />
      </div>

      <input 
        type="file" 
        ref={fileInputRef} 
        className="hidden" 
        accept=".glb,.gltf,.stl,.obj" 
        onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])} 
      />
    </div>
  );
};

const ProjectionCell: React.FC<{ title: string; src: string }> = ({ title, src }) => (
  <div className="aspect-square bg-white relative p-4 flex items-center justify-center group">
    <span className="absolute top-3 left-3 text-[9px] font-bold text-muted uppercase tracking-widest">{title}</span>
    {src && <img src={src} alt={title} className="w-full h-full object-contain opacity-90 group-hover:opacity-100 transition-opacity" />}
    {/* Center Line Helper */}
    <div className="absolute inset-0 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity">
       <div className="absolute top-1/2 left-0 right-0 h-px bg-blue-500/20" />
       <div className="absolute left-1/2 top-0 bottom-0 w-px bg-blue-500/20" />
    </div>
  </div>
);

export default App;