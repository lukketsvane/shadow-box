import React from 'react';
import { Transforms } from '../types';
import { 
  RotateCcw,
  Move,
  Download,
  Plus,
  Minus
} from 'lucide-react';

interface ControlsProps {
  transforms: Transforms;
  setTransforms: (t: Transforms | ((prev: Transforms) => Transforms)) => void;
  dimensions: { x: number; y: number; z: number };
  onAutoFit: () => void;
  onReset: () => void;
  onDownload: () => void;
}

const SliderControl: React.FC<{
  label: React.ReactNode;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (val: number) => void;
}> = ({ label, value, min, max, step, onChange }) => (
  <div className="flex items-center gap-3 w-full">
    <div className="w-6 flex justify-center text-muted">{label}</div>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(parseFloat(e.target.value))}
      className="flex-1 h-1 bg-border rounded-full appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:bg-line [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full hover:[&::-webkit-slider-thumb]:scale-125 transition-all"
    />
    <div className="w-8 text-[9px] font-mono text-right text-muted">{value.toFixed(0)}°</div>
  </div>
);

const DimensionBox: React.FC<{ label: string; value: number }> = ({ label, value }) => (
  <div className="flex flex-col items-center bg-bg/50 rounded p-2 flex-1">
    <span className="text-[9px] text-muted font-bold uppercase tracking-wider mb-1">{label}</span>
    <span className="font-mono text-sm">{value.toFixed(1)}</span>
  </div>
);

export const Controls: React.FC<ControlsProps> = ({
  transforms,
  setTransforms,
  dimensions,
  onAutoFit,
  onReset,
  onDownload
}) => {
  
  const updateTransform = (key: keyof Transforms, val: number) => {
    setTransforms(prev => ({ ...prev, [key]: val }));
  };

  return (
    <div className="flex flex-col gap-4 p-4 bg-ui border-t border-border shadow-[0_-4px_20px_rgba(0,0,0,0.02)]">
      
      {/* Dimensions Row */}
      <div className="flex gap-2">
        <DimensionBox label="L" value={dimensions.x} />
        <DimensionBox label="B" value={dimensions.z} /> {/* Breadth usually Z in this context? or Y? Using Z for depth/breadth */}
        <DimensionBox label="T" value={dimensions.y} /> {/* Tall/Height usually Y */}
      </div>

      {/* Sliders */}
      <div className="flex flex-col gap-3 py-2">
        <SliderControl 
          label={<Plus size={12} />} // Scale
          value={transforms.scale * 100}
          min={10} 
          max={200} 
          step={1} 
          onChange={(v) => updateTransform('scale', v / 100)} 
        />
        <div className="h-px bg-border w-full my-1 opacity-50" />
        <SliderControl 
          label={<div className="w-3 h-3 border border-muted rounded-full" />} // Generic Rotation Icon substitute
          value={transforms.rotationX}
          min={0} 
          max={360} 
          step={1} 
          onChange={(v) => updateTransform('rotationX', v)} 
        />
         <SliderControl 
          label={<div className="w-3 h-1 border border-muted rounded-full" />} // Generic Rotation Icon substitute
          value={transforms.rotationY}
          min={0} 
          max={360} 
          step={1} 
          onChange={(v) => updateTransform('rotationY', v)} 
        />
         <SliderControl 
          label={<div className="w-1 h-3 border border-muted rounded-full" />} // Generic Rotation Icon substitute
          value={transforms.rotationZ}
          min={0} 
          max={360} 
          step={1} 
          onChange={(v) => updateTransform('rotationZ', v)} 
        />
      </div>

      {/* Action Buttons */}
      <div className="grid grid-cols-4 gap-2 mt-2">
        <button onClick={onReset} className="flex items-center justify-center h-10 bg-bg hover:bg-gray-200 rounded-md transition-colors text-line">
          <RotateCcw size={16} />
        </button>
        <button onClick={onAutoFit} className="flex items-center justify-center h-10 bg-bg hover:bg-gray-200 rounded-md transition-colors text-line">
          <Move size={16} />
        </button>
        <button className="flex items-center justify-center h-10 bg-bg hover:bg-gray-200 rounded-md transition-colors text-line opacity-50 cursor-not-allowed">
           <Plus size={16} />
        </button>
        <button onClick={onDownload} className="flex items-center justify-center h-10 bg-line text-white hover:bg-black rounded-md transition-colors shadow-lg">
          <Download size={16} />
        </button>
      </div>
    </div>
  );
};