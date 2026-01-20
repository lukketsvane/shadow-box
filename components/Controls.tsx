import React from 'react';
import { Transforms, ViewMode } from '../types';
import { 
  Box, 
  Layers, 
  Upload, 
  Printer, 
  Move, 
  RotateCcw,
  Check
} from 'lucide-react';

interface ControlsProps {
  viewMode: ViewMode;
  setViewMode: (v: ViewMode) => void;
  transforms: Transforms;
  setTransforms: (t: Transforms | ((prev: Transforms) => Transforms)) => void;
  showBox: boolean;
  setShowBox: (v: boolean) => void;
  showProjections: boolean;
  setShowProjections: (v: boolean) => void;
  onUpload: () => void;
  onPrint: () => void;
  onAutoFit: () => void;
  onReset: () => void;
}

// Reusable mini-components
const IconButton: React.FC<{
  onClick: () => void;
  active?: boolean;
  children: React.ReactNode;
  title?: string;
}> = ({ onClick, active, children, title }) => (
  <button
    onClick={(e) => { e.stopPropagation(); onClick(); }}
    title={title}
    className={`
      w-7 h-7 flex items-center justify-center rounded-md border transition-all duration-150
      ${active 
        ? 'bg-bg border-muted text-line stroke-[2px]' 
        : 'bg-ui border-border text-line hover:bg-gray-50'
      }
    `}
  >
    {React.cloneElement(children as React.ReactElement<any>, { size: 14, strokeWidth: active ? 2 : 1.5 })}
  </button>
);

const MiniSlider: React.FC<{
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (val: number) => void;
}> = ({ label, value, min, max, step, onChange }) => (
  <div className="flex items-center gap-1">
    <label className="text-[8px] uppercase opacity-50 w-2.5 font-mono">{label}</label>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(parseFloat(e.target.value))}
      className="w-12 h-4 appearance-none bg-transparent"
    />
  </div>
);

export const Controls: React.FC<ControlsProps> = ({
  viewMode,
  setViewMode,
  transforms,
  setTransforms,
  showBox,
  setShowBox,
  showProjections,
  setShowProjections,
  onUpload,
  onPrint,
  onAutoFit,
  onReset
}) => {
  
  const updateTransform = (key: keyof Transforms, val: number) => {
    setTransforms(prev => ({ ...prev, [key]: val }));
  };

  return (
    <>
      {/* Top Left: Projections Toggle */}
      <div className="absolute top-3 left-3 flex gap-1.5 p-1.5 bg-ui border border-border rounded-lg shadow-sm pointer-events-auto">
        <IconButton active={showBox} onClick={() => setShowBox(!showBox)} title="Toggle Box">
          <Box />
        </IconButton>
        <IconButton active={showProjections} onClick={() => setShowProjections(!showProjections)} title="Toggle Projections">
          <Layers />
        </IconButton>
        <span className="text-[8px] tracking-wider text-muted self-center px-1 font-mono">150×50×50</span>
      </div>

      {/* Top Right: Actions */}
      <div className="absolute top-3 right-3 flex gap-1 pointer-events-auto">
        <IconButton onClick={onUpload} title="Upload Model">
          <Upload />
        </IconButton>
        <IconButton onClick={onPrint} title="Print View">
          <Printer />
        </IconButton>
      </div>

      {/* Bottom Left: Main UI */}
      <div className="absolute bottom-3 left-3 flex gap-1.5 pointer-events-auto">
        
        {/* View Switcher */}
        <div className="bg-ui border border-border rounded-lg p-1.5 flex gap-1">
          <div className="flex gap-0.5">
            {[
              { id: ViewMode.Perspective, label: '3D' },
              { id: ViewMode.Front, label: 'F' },
              { id: ViewMode.Top, label: 'T' },
              { id: ViewMode.Side, label: 'S' }
            ].map(mode => (
              <button
                key={mode.id}
                onClick={() => setViewMode(mode.id)}
                className={`
                  px-2 py-1 text-[8px] font-mono uppercase tracking-wide rounded
                  transition-colors border border-transparent
                  ${viewMode === mode.id 
                    ? 'bg-bg text-line border-border' 
                    : 'text-muted hover:text-line'
                  }
                `}
              >
                {mode.label}
              </button>
            ))}
          </div>
        </div>

        {/* Transforms */}
        <div className="bg-ui border border-border rounded-lg p-1.5 flex gap-1">
          <div className="flex flex-col gap-1 justify-center">
            <MiniSlider label="S" value={transforms.scale} min={0.1} max={2} step={0.01} onChange={(v) => updateTransform('scale', v)} />
            <MiniSlider label="X" value={transforms.rotationX} min={0} max={360} step={1} onChange={(v) => updateTransform('rotationX', v)} />
          </div>
          <div className="flex flex-col gap-1 justify-center">
            <MiniSlider label="Y" value={transforms.rotationY} min={0} max={360} step={1} onChange={(v) => updateTransform('rotationY', v)} />
            <MiniSlider label="Z" value={transforms.rotationZ} min={0} max={360} step={1} onChange={(v) => updateTransform('rotationZ', v)} />
          </div>
        </div>

        {/* Model Actions */}
        <div className="bg-ui border border-border rounded-lg p-1.5 flex gap-1 items-center">
          <IconButton onClick={onAutoFit} title="Auto Fit">
            <Move />
          </IconButton>
          <IconButton onClick={onReset} title="Reset">
            <RotateCcw />
          </IconButton>
        </div>
      </div>
    </>
  );
};