
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { getComponentConfig } from './components/Symbols';
import { SchematicComponent, Wire, ViewportTransform } from './types';
import { getComponentPorts, getManhattanPath } from './utils/geometry';
import { runSimulation } from './utils/circuit';
import { 
  LucideMousePointer2, 
  LucideRotateCw, 
  LucideTrash2, 
  LucideCpu, 
  LucideBatteryCharging, 
  LucideAppWindow, 
  LucideVideo, 
  LucideMousePointerClick,
  LucideZap,
  LucideLightbulb,
  LucideFan,
  LucideToggleLeft,
  LucideSave,
  LucideFolderOpen,
  LucideDownload
} from 'lucide-react';

const INITIAL_COMPONENTS: SchematicComponent[] = [
  // Original Demo
  { id: 'pwr1', type: 'POWER_MODULE', x: 150, y: 400, rotation: 0, label: 'PWR', value: '5V', simState: { isOn: true } },
  { id: 'mcu1', type: 'MCU', x: 400, y: 250, rotation: 0, label: 'MCU', value: 'ESP32' },
  { id: 'btn1', type: 'BUTTON_MODULE', x: 150, y: 150, rotation: 0, label: 'BTN', simState: { isOn: false } },
  { id: 'disp1', type: 'DISPLAY_MODULE', x: 650, y: 400, rotation: 0, label: 'LCD', simState: { isOn: false, isPowered: false } },
  { id: 'cam1', type: 'CAMERA_MODULE', x: 650, y: 150, rotation: 0, label: 'CAM' },

  // New Interactive Demo: Light Bulb & Switch
  { id: 'bat1', type: 'BATTERY_HOLDER', x: 850, y: 300, rotation: 0, label: 'BAT' },
  { id: 'sw1', type: 'SWITCH_TOGGLE', x: 950, y: 300, rotation: 90, label: 'SW', simState: { isOn: false } },
  { id: 'bulb1', type: 'LIGHT_BULB', x: 1050, y: 300, rotation: 0, label: 'LAMP', simState: { isOn: false, isPowered: false } },
];

const INITIAL_WIRES: Wire[] = [
  // Old Demo Wires
  { id: 'w1', sourceCompId: 'pwr1', sourcePortId: 'out_v1', targetCompId: 'mcu1', targetPortId: 'p7', color: '#ef4444' }, 
  { id: 'w2', sourceCompId: 'pwr1', sourcePortId: 'out_g1', targetCompId: 'mcu1', targetPortId: 'p8', color: '#0f172a' }, 
  { id: 'w3', sourceCompId: 'mcu1', sourcePortId: 'p1', targetCompId: 'btn1', targetPortId: 'vcc', color: '#ef4444' },
  { id: 'w4', sourceCompId: 'mcu1', sourcePortId: 'p2', targetCompId: 'btn1', targetPortId: 'gnd', color: '#0f172a' },
  { id: 'w5', sourceCompId: 'mcu1', sourcePortId: 'p3', targetCompId: 'btn1', targetPortId: 'sig', color: '#eab308' },
  { id: 'w6', sourceCompId: 'mcu1', sourcePortId: 'p11', targetCompId: 'disp1', targetPortId: 'clk', color: '#22c55e' },
  { id: 'w7', sourceCompId: 'mcu1', sourcePortId: 'p12', targetCompId: 'disp1', targetPortId: 'dio', color: '#3b82f6' },
  { id: 'w8', sourceCompId: 'mcu1', sourcePortId: 'p7', targetCompId: 'disp1', targetPortId: 'vcc', color: '#ef4444' },
  { id: 'w9', sourceCompId: 'mcu1', sourcePortId: 'p5', targetCompId: 'cam1', targetPortId: 'p1', color: '#f97316' }, 
  { id: 'w10', sourceCompId: 'mcu1', sourcePortId: 'p2', targetCompId: 'cam1', targetPortId: 'p2', color: '#0f172a' },

  // New Demo Wires (Interactive)
  // Battery Pos -> Switch P1
  { id: 'sim_w1', sourceCompId: 'bat1', sourcePortId: 'pos', targetCompId: 'sw1', targetPortId: 'p1', color: '#ef4444' },
  // Switch P2 -> Bulb P1
  { id: 'sim_w2', sourceCompId: 'sw1', sourcePortId: 'p2', targetCompId: 'bulb1', targetPortId: 'p1', color: '#ef4444' },
  // Bulb P2 -> Battery Neg
  { id: 'sim_w3', sourceCompId: 'bulb1', sourcePortId: 'p2', targetCompId: 'bat1', targetPortId: 'neg', color: '#0f172a' },
];

export default function SchematicApp() {
  const [components, setComponents] = useState<SchematicComponent[]>(INITIAL_COMPONENTS);
  const [wires, setWires] = useState<Wire[]>(INITIAL_WIRES);
  const [viewport, setViewport] = useState<ViewportTransform>({ x: 0, y: 0, k: 0.8 });
  
  // Selection can now be a Component ID or a Wire ID
  const [selectedId, setSelectedId] = useState<string | null>(null);
  
  // Tooltip State
  const [hoveredPort, setHoveredPort] = useState<{ x: number, y: number, label: string, type?: string } | null>(null);

  // Hidden file input for loading
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Interaction State
  const [dragState, setDragState] = useState<{
    isDragging: boolean;
    type: 'COMPONENT' | 'VIEWPORT' | 'WIRE_NEW';
    targetId?: string; 
    startPos: { x: number; y: number }; 
    startViewport?: ViewportTransform;
    startCompPos?: { x: number; y: number };
    tempWireStart?: { compId: string; portId: string; x: number; y: number };
    currentMousePos?: { x: number; y: number };
  } | null>(null);

  const svgRef = useRef<SVGSVGElement>(null);

  const screenToWorld = useCallback((sx: number, sy: number) => {
    return {
      x: (sx - viewport.x) / viewport.k,
      y: (sy - viewport.y) / viewport.k,
    };
  }, [viewport]);

  // --- Simulation Engine ---
  useEffect(() => {
    const poweredMap = runSimulation(components, wires);
    
    let hasChanges = false;
    const newComponents = components.map(c => {
       const isPowered = poweredMap.get(c.id) || false;
       if (c.simState?.isPowered !== isPowered) {
         hasChanges = true;
         return { ...c, simState: { isOn: c.simState?.isOn ?? false, isPowered } } as SchematicComponent;
       }
       return c;
    });

    if (hasChanges) {
      setComponents(newComponents);
    }
  }, [components, wires]);


  // --- Event Handlers ---

  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button === 1 || (e.button === 0 && e.altKey)) {
      setDragState({
        isDragging: true,
        type: 'VIEWPORT',
        startPos: { x: e.clientX, y: e.clientY },
        startViewport: { ...viewport },
      });
      return;
    }
    if (e.target === svgRef.current) {
      setSelectedId(null);
    }
  };

  const handleComponentMouseDown = (e: React.MouseEvent, compId: string) => {
    e.stopPropagation();

    const comp = components.find(c => c.id === compId);
    if (!comp) return;

    if (comp.type === 'SWITCH_TOGGLE' || comp.type === 'BUTTON_MODULE') {
       setComponents(prev => prev.map(c => 
          c.id === compId ? { ...c, simState: { isOn: !c.simState?.isOn, isPowered: c.simState?.isPowered } } : c
       ));
    }

    if (e.button !== 0) return;

    setSelectedId(compId);
    setDragState({
      isDragging: true,
      type: 'COMPONENT',
      targetId: compId,
      startPos: { x: e.clientX, y: e.clientY },
      startCompPos: { x: comp.x, y: comp.y },
    });
  };

  const handlePortMouseDown = (e: React.MouseEvent, compId: string, portId: string, px: number, py: number) => {
    e.stopPropagation();
    e.preventDefault();
    if (e.button !== 0) return;

    const worldMouse = screenToWorld(e.clientX, e.clientY);

    setDragState({
      isDragging: true,
      type: 'WIRE_NEW',
      tempWireStart: { compId, portId, x: px, y: py },
      startPos: { x: e.clientX, y: e.clientY },
      currentMousePos: worldMouse,
    });
    setSelectedId(null);
  };

  const handleWireMouseDown = (e: React.MouseEvent, wireId: string) => {
    e.stopPropagation();
    if (e.button === 0) {
      setSelectedId(wireId);
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!dragState || !dragState.isDragging) return;

    const dx = e.clientX - dragState.startPos.x;
    const dy = e.clientY - dragState.startPos.y;

    if (dragState.type === 'VIEWPORT' && dragState.startViewport) {
      setViewport({
        ...dragState.startViewport,
        x: dragState.startViewport.x + dx,
        y: dragState.startViewport.y + dy,
      });
    }

    if (dragState.type === 'COMPONENT' && dragState.startCompPos && dragState.targetId) {
      const rawX = dragState.startCompPos.x + dx / viewport.k;
      const rawY = dragState.startCompPos.y + dy / viewport.k;
      const snappedX = Math.round(rawX / 10) * 10;
      const snappedY = Math.round(rawY / 10) * 10;

      setComponents(prev => prev.map(c => 
        c.id === dragState.targetId ? { ...c, x: snappedX, y: snappedY } : c
      ));
    }

    if (dragState.type === 'WIRE_NEW') {
      setDragState(prev => ({
        ...prev!,
        currentMousePos: screenToWorld(e.clientX, e.clientY),
      }));
    }
  };

  const handleMouseUp = (e: React.MouseEvent) => {
    setDragState(null);
  };

  const handlePortMouseUp = (e: React.MouseEvent, targetCompId: string, targetPortId: string) => {
    e.stopPropagation();
    
    if (dragState?.type === 'WIRE_NEW' && dragState.tempWireStart) {
      const { compId: startCompId, portId: startPortId } = dragState.tempWireStart;
      
      if (startCompId === targetCompId && startPortId === targetPortId) {
          setDragState(null);
          return;
      }

      // Determine wire color based on start port type (primitive logic)
      const startComp = components.find(c => c.id === startCompId);
      const startPorts = startComp ? getComponentPorts(startComp) : [];
      const portDef = startPorts.find(p => p.id === startPortId);
      
      let wireColor = '#64748b'; // default slate
      if (portDef?.type === 'power') wireColor = '#ef4444'; // red
      else if (portDef?.type === 'ground') wireColor = '#0f172a'; // black
      else if (portDef?.type === 'signal') wireColor = '#3b82f6'; // blue

      const newWire: Wire = {
        id: `wire_${Date.now()}`,
        sourceCompId: startCompId,
        sourcePortId: startPortId,
        targetCompId: targetCompId,
        targetPortId: targetPortId,
        color: wireColor 
      };
      setWires(prev => [...prev, newWire]);
      setSelectedId(newWire.id);
    }
    setDragState(null);
  };

  const handleWheel = (e: React.WheelEvent) => {
    const scaleBy = 1.1;
    const oldK = viewport.k;
    const newK = e.deltaY < 0 ? oldK * scaleBy : oldK / scaleBy;
    if (newK < 0.1 || newK > 5) return;

    const mouseX = e.clientX;
    const mouseY = e.clientY;
    
    const worldMouseX = (mouseX - viewport.x) / oldK;
    const worldMouseY = (mouseY - viewport.y) / oldK;

    const newX = mouseX - worldMouseX * newK;
    const newY = mouseY - worldMouseY * newK;

    setViewport({ x: newX, y: newY, k: newK });
  };

  const rotateSelected = () => {
    if (!selectedId) return;
    if (components.find(c => c.id === selectedId)) {
        setComponents(prev => prev.map(c => 
            c.id === selectedId ? { ...c, rotation: (c.rotation + 90) % 360 } : c
        ));
    }
  };

  const deleteSelected = () => {
    if (!selectedId) return;
    if (components.find(c => c.id === selectedId)) {
        setComponents(prev => prev.filter(c => c.id !== selectedId));
        setWires(prev => prev.filter(w => w.sourceCompId !== selectedId && w.targetCompId !== selectedId));
    } 
    else if (wires.find(w => w.id === selectedId)) {
        setWires(prev => prev.filter(w => w.id !== selectedId));
    }
    setSelectedId(null);
  };

  const addComponent = (type: SchematicComponent['type']) => {
    const id = `comp_${Date.now()}`;
    const cx = (-viewport.x + window.innerWidth / 2) / viewport.k;
    const cy = (-viewport.y + window.innerHeight / 2) / viewport.k;
    const snappedX = Math.round(cx / 10) * 10;
    const snappedY = Math.round(cy / 10) * 10;

    const newComp: SchematicComponent = {
      id,
      type,
      x: snappedX,
      y: snappedY,
      rotation: 0,
      label: type.split('_')[0],
      simState: { isOn: false, isPowered: false }
    };
    setComponents(prev => [...prev, newComp]);
    setSelectedId(id);
  };

  // --- File I/O ---

  const handleSaveProject = () => {
    const projectData = {
      version: 1,
      timestamp: Date.now(),
      components,
      wires,
      viewport
    };
    const blob = new Blob([JSON.stringify(projectData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `schematic_${new Date().toISOString().slice(0,10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleLoadProject = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const json = JSON.parse(event.target?.result as string);
        if (json.components && json.wires) {
           setComponents(json.components);
           setWires(json.wires);
           if (json.viewport) setViewport(json.viewport);
        } else {
          alert('Invalid project file format.');
        }
      } catch (err) {
        alert('Failed to parse project file.');
      }
    };
    reader.readAsText(file);
    // Reset input so same file can be selected again
    e.target.value = '';
  };


  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Delete' || e.key === 'Backspace') deleteSelected();
      if (e.key === 'r' || e.key === 'R') rotateSelected();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedId]);


  // Helper to get port color based on type
  const getPortColor = (type?: string) => {
     switch (type) {
       case 'power': return '#ef4444'; // Red
       case 'ground': return '#0f172a'; // Black/Dark
       case 'signal': return '#3b82f6'; // Blue
       default: return '#94a3b8'; // Slate
     }
  };

  return (
    <div className="flex h-screen w-screen bg-slate-100 text-slate-800 overflow-hidden noselect font-sans">
      {/* Sidebar Tools */}
      <div className="w-16 flex flex-col items-center bg-white border-r border-slate-200 shadow-sm z-10 py-4 gap-4 overflow-y-auto no-scrollbar">
        <div className="mb-2 shrink-0">
          <div className="w-10 h-10 bg-indigo-600 rounded-lg flex items-center justify-center text-white font-bold shadow-indigo-200 shadow-md">
            <LucideCpu size={24} />
          </div>
        </div>
        
        <ToolButton icon={<LucideMousePointer2 size={20} />} label="Select" active={!selectedId} onClick={() => setSelectedId(null)} />
        
        <div className="w-8 h-[1px] bg-slate-200 my-2 shrink-0"></div>
        <div className="text-[9px] font-bold text-slate-400 mb-1">MODULES</div>

        <ToolButton icon={<LucideCpu size={20} />} label="MCU" onClick={() => addComponent('MCU')} />
        <ToolButton icon={<LucideBatteryCharging size={20} />} label="Power" onClick={() => addComponent('POWER_MODULE')} />
        <ToolButton icon={<LucideMousePointerClick size={20} />} label="Button" onClick={() => addComponent('BUTTON_MODULE')} />
        <ToolButton icon={<LucideAppWindow size={20} />} label="Display" onClick={() => addComponent('DISPLAY_MODULE')} />
        <ToolButton icon={<LucideVideo size={20} />} label="Camera" onClick={() => addComponent('CAMERA_MODULE')} />
        
        <div className="w-8 h-[1px] bg-slate-200 my-2 shrink-0"></div>
        <div className="text-[9px] font-bold text-slate-400 mb-1">DEMO</div>
        
        <ToolButton icon={<LucideZap size={20} />} label="Battery" onClick={() => addComponent('BATTERY_HOLDER')} />
        <ToolButton icon={<LucideToggleLeft size={20} />} label="Switch" onClick={() => addComponent('SWITCH_TOGGLE')} />
        <ToolButton icon={<LucideLightbulb size={20} />} label="Bulb" onClick={() => addComponent('LIGHT_BULB')} />
        <ToolButton icon={<LucideFan size={20} />} label="Fan" onClick={() => addComponent('FAN_MODULE')} />
      </div>

      {/* Main Canvas Area */}
      <div className="flex-1 relative overflow-hidden bg-slate-50">
        
        {/* Floating Toolbar */}
        <div className="absolute top-4 left-4 bg-white/90 backdrop-blur border border-slate-200 p-2 rounded-lg shadow-sm flex gap-2 z-10 items-center">
          <IconButton icon={<LucideSave size={18} />} onClick={handleSaveProject} title="Save Project (JSON)" />
          <IconButton icon={<LucideFolderOpen size={18} />} onClick={() => fileInputRef.current?.click()} title="Load Project (JSON)" />
          {/* Invisible File Input */}
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleLoadProject} 
            accept=".json" 
            className="hidden" 
          />
          
          <div className="w-[1px] h-6 bg-slate-200 mx-1"></div>
          
          <IconButton icon={<LucideRotateCw size={18} />} onClick={rotateSelected} disabled={!selectedId} title="Rotate (R)" />
          <IconButton icon={<LucideTrash2 size={18} />} onClick={deleteSelected} disabled={!selectedId} title="Delete (Del)" />
          
          <div className="w-[1px] h-6 bg-slate-200 mx-1"></div>
          
          <div className="text-xs font-mono text-slate-400 flex items-center px-2">
            ZOOM: {Math.round(viewport.k * 100)}%
          </div>
        </div>

        {/* Port Tooltip Overlay */}
        {hoveredPort && (
          <div 
            className="fixed pointer-events-none z-50 bg-slate-800 text-white text-[10px] px-2 py-1 rounded shadow-lg transform -translate-x-1/2 -translate-y-full mt-[-8px] whitespace-nowrap"
            style={{ left: hoveredPort.x, top: hoveredPort.y }}
          >
             <span className={`inline-block w-2 h-2 rounded-full mr-1.5 align-middle`} style={{ backgroundColor: getPortColor(hoveredPort.type) }}></span>
             <span className="font-semibold">{hoveredPort.label || "Port"}</span>
          </div>
        )}

        <svg
          ref={svgRef}
          className="w-full h-full cursor-grab active:cursor-grabbing touch-none block"
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onWheel={handleWheel}
        >
          <defs>
            <pattern id="grid" width={20 * viewport.k} height={20 * viewport.k} patternUnits="userSpaceOnUse">
              <circle cx={1 * viewport.k} cy={1 * viewport.k} r={1 * viewport.k} fill="#cbd5e1" />
            </pattern>
            <radialGradient id="glowGradient" cx="50%" cy="50%" r="50%">
               <stop offset="0%" stopColor="#fef08a" stopOpacity="0.8" />
               <stop offset="100%" stopColor="#fef08a" stopOpacity="0" />
            </radialGradient>
          </defs>

          <rect width="100%" height="100%" fill="url(#grid)" />

          <g transform={`translate(${viewport.x}, ${viewport.y}) scale(${viewport.k})`}>
            
            {wires.map(wire => {
              const startComp = components.find(c => c.id === wire.sourceCompId);
              const endComp = components.find(c => c.id === wire.targetCompId);
              if (!startComp || !endComp) return null;

              const startPorts = getComponentPorts(startComp);
              const endPorts = getComponentPorts(endComp);
              const startPort = startPorts.find(p => p.id === wire.sourcePortId);
              const endPort = endPorts.find(p => p.id === wire.targetPortId);

              if (!startPort || !endPort) return null;

              const pathData = getManhattanPath(startPort, endPort);
              const isSelected = wire.id === selectedId;

              return (
                <g key={wire.id} onClick={(e) => handleWireMouseDown(e, wire.id)} className="group cursor-pointer">
                  {/* Hit Area */}
                  <path 
                    d={pathData} 
                    stroke="transparent" 
                    strokeWidth="12" 
                    fill="none" 
                    strokeLinecap="round" 
                    strokeLinejoin="round" 
                  />
                  {/* Selection Glow */}
                  {isSelected && (
                     <path d={pathData} stroke="#3b82f6" strokeWidth="6" strokeOpacity="0.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                  )}
                  {/* Core */}
                  <path
                    d={pathData}
                    stroke={wire.color || "#334155"}
                    strokeWidth={isSelected ? 3 : 2}
                    fill="none"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="transition-all duration-300"
                  />
                </g>
              );
            })}

            {dragState?.type === 'WIRE_NEW' && dragState.tempWireStart && dragState.currentMousePos && (
               <g className="pointer-events-none">
                 <path
                    d={getManhattanPath(dragState.tempWireStart, dragState.currentMousePos)}
                    stroke="#94a3b8"
                    strokeWidth="2"
                    strokeDasharray="4,4"
                    fill="none"
                    opacity="0.8"
                />
                 <circle cx={dragState.currentMousePos.x} cy={dragState.currentMousePos.y} r="3" fill="#3b82f6" />
               </g>
            )}

            {components.map(comp => {
              const config = getComponentConfig(comp.type);
              const isSelected = comp.id === selectedId;
              const isWiringMode = dragState?.type === 'WIRE_NEW';

              return (
                <g
                  key={comp.id}
                  transform={`translate(${comp.x}, ${comp.y}) rotate(${comp.rotation})`}
                  onMouseDown={(e) => handleComponentMouseDown(e, comp.id)}
                  className="cursor-move"
                  style={{ pointerEvents: 'bounding-box' as any }}
                >
                  {/* Selection Border */}
                  {isSelected && (
                    <rect
                      x={-config.width / 2 - 8}
                      y={-config.height / 2 - 8}
                      width={config.width + 16}
                      height={config.height + 16}
                      fill="none"
                      stroke="#3b82f6"
                      strokeWidth="2"
                      strokeDasharray="4 4"
                      rx="8"
                    />
                  )}

                  {/* Body */}
                  {config.render(isSelected, comp)}

                  {/* Ports */}
                  {config.ports.map((p) => {
                     const portColor = getPortColor(p.type);
                     return (
                        <g 
                            key={p.id} 
                            transform={`translate(${p.x}, ${p.y})`}
                            onMouseEnter={(e) => {
                                const rect = e.currentTarget.getBoundingClientRect();
                                setHoveredPort({ 
                                    x: rect.left + rect.width/2, 
                                    y: rect.top, 
                                    label: p.label || p.id,
                                    type: p.type
                                });
                            }}
                            onMouseLeave={() => setHoveredPort(null)}
                        >
                            {/* Hit Target */}
                            <circle
                                r={isWiringMode ? 10 : 8} 
                                fill="transparent"
                                className="cursor-crosshair transition-all duration-200"
                                onMouseDown={(e) => {
                                    const worldPorts = getComponentPorts(comp);
                                    const me = worldPorts.find(wp => wp.id === p.id);
                                    if(me) handlePortMouseDown(e, comp.id, p.id, me.x, me.y);
                                }}
                                onMouseUp={(e) => handlePortMouseUp(e, comp.id, p.id)}
                            />
                            
                            {/* Visual Port Marker */}
                            {/* Outer Ring: Colored based on type (Always Visible) */}
                            <circle 
                                r="4" 
                                stroke={portColor}
                                strokeWidth="2"
                                fill="white"
                                className="pointer-events-none" 
                            />
                            {/* Inner Dot: Fills on hover/wiring */}
                            <circle 
                                r="2" 
                                fill={portColor} 
                                opacity={isWiringMode ? 1 : 0.5}
                                className="pointer-events-none"
                            />
                        </g>
                     );
                  })}
                </g>
              );
            })}
          </g>
        </svg>

        <div className="absolute bottom-4 right-4 bg-white/90 p-3 rounded-lg border border-slate-200 text-xs text-slate-500 shadow-sm pointer-events-none backdrop-blur-sm">
          <p className="font-bold text-slate-700 mb-1">Interactive Help</p>
          <ul className="list-disc pl-4 space-y-1">
             <li><span className="font-semibold text-red-500">Red Port:</span> Power (VCC/+)</li>
             <li><span className="font-semibold text-slate-800">Black Port:</span> Ground (GND/-)</li>
             <li><span className="font-semibold text-blue-500">Blue Port:</span> Signal</li>
             <li><span className="font-semibold text-indigo-600">Wiring:</span> Drag between ports.</li>
             <li><span className="font-semibold text-gray-700">Tools:</span> Save/Load in toolbar.</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

function ToolButton({ icon, label, onClick, active }: { icon: React.ReactNode, label: string, onClick: () => void, active?: boolean }) {
  return (
    <button
      onClick={onClick}
      className={`w-12 h-12 flex flex-col items-center justify-center rounded-xl transition-all gap-1 shrink-0
        ${active 
          ? 'bg-indigo-50 text-indigo-600 border border-indigo-200 shadow-inner' 
          : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'}
      `}
      title={label}
    >
      {icon}
      <span className="text-[9px] font-medium">{label}</span>
    </button>
  );
}

function IconButton({ icon, onClick, disabled, title }: { icon: React.ReactNode, onClick: () => void, disabled?: boolean, title?: string }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={`p-2 rounded-md transition-colors
        ${disabled 
          ? 'text-slate-300 cursor-not-allowed' 
          : 'text-slate-600 hover:bg-slate-100 active:bg-slate-200'}
      `}
    >
      {icon}
    </button>
  );
}
