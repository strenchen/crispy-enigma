
import React from 'react';
import { ComponentType, SchematicComponent } from '../types';

interface SymbolConfig {
  width: number;
  height: number;
  ports: { 
    id: string; 
    x: number; 
    y: number; 
    label?: string; 
    type?: 'power' | 'ground' | 'signal' | 'passive';
  }[];
  render: (highlight: boolean, comp?: SchematicComponent) => React.ReactNode;
}

// Helper to draw a JST/Header connector
const Connector = ({ x, y, pins, label, vertical = false }: { x: number, y: number, pins: string[], label?: string, vertical?: boolean }) => {
  const pitch = 10;
  const w = vertical ? 14 : pins.length * pitch + 4;
  const h = vertical ? pins.length * pitch + 4 : 14;
  
  return (
    <g transform={`translate(${x}, ${y})`}>
      {/* Plastic Header Body */}
      <rect 
        x={vertical ? -7 : -(w/2)} 
        y={vertical ? -(h/2) : -7} 
        width={w} 
        height={h} 
        fill="#f1f5f9" 
        stroke="#94a3b8" 
        strokeWidth="1"
        rx="2"
      />
      {/* Pins */}
      {pins.map((p, i) => {
        const px = vertical ? 0 : (i - (pins.length-1)/2) * pitch;
        const py = vertical ? (i - (pins.length-1)/2) * pitch : 0;
        return (
          <g key={i}>
             <circle cx={px} cy={py} r="2" fill="#cbd5e1" stroke="#64748b" strokeWidth="0.5" />
             {/* Pin Label Tooltip (Tiny) */}
             <text 
                x={vertical ? -10 : px} 
                y={vertical ? py + 3 : -10} 
                fontSize="6" 
                fill="#64748b" 
                textAnchor={vertical ? "end" : "middle"}
                className="font-mono pointer-events-none select-none opacity-0 group-hover:opacity-100 transition-opacity"
             >
               {p}
             </text>
          </g>
        );
      })}
    </g>
  );
};

export const COMPONENT_CONFIGS: Record<ComponentType, SymbolConfig> = {
  MCU: {
    width: 100,
    height: 140,
    ports: [
      // Left Header
      { id: 'p1', x: -40, y: -40, label: '3V3', type: 'power' },
      { id: 'p2', x: -40, y: -30, label: 'GND', type: 'ground' },
      { id: 'p3', x: -40, y: -20, label: 'D1', type: 'signal' },
      { id: 'p4', x: -40, y: -10, label: 'D2', type: 'signal' },
      { id: 'p5', x: -40, y: 0, label: 'D3', type: 'signal' },
      { id: 'p6', x: -40, y: 10, label: 'D4', type: 'signal' },
      // Right Header
      { id: 'p7', x: 40, y: -40, label: 'VIN', type: 'power' },
      { id: 'p8', x: 40, y: -30, label: 'GND', type: 'ground' },
      { id: 'p9', x: 40, y: -20, label: 'D5', type: 'signal' },
      { id: 'p10', x: 40, y: -10, label: 'D6', type: 'signal' },
      { id: 'p11', x: 40, y: 0, label: 'SCL', type: 'signal' },
      { id: 'p12', x: 40, y: 10, label: 'SDA', type: 'signal' },
      // Bottom Power
      { id: 'usb_v', x: -10, y: 65, label: 'VBUS', type: 'power' },
      { id: 'usb_g', x: 10, y: 65, label: 'GND', type: 'ground' },
    ],
    render: (highlight) => (
      <g>
        {/* PCB Board */}
        <rect x="-50" y="-70" width="100" height="140" rx="6" fill="#1e293b" stroke={highlight ? "#3b82f6" : "#0f172a"} strokeWidth={highlight ? 2 : 1} />
        
        {/* USB Connector */}
        <rect x="-15" y="60" width="30" height="15" fill="#94a3b8" rx="2" />
        
        {/* Chip */}
        <rect x="-20" y="-20" width="40" height="40" fill="#334155" rx="2" />
        <rect x="-20" y="-20" width="40" height="40" fill="none" stroke="#475569" strokeWidth="1" />
        <circle cx="-15" cy="-15" r="2" fill="#64748b" />

        {/* Pin Headers Visuals */}
        <Connector x={-40} y={-15} pins={['3V3','GND','D1','D2','D3','D4']} vertical />
        <Connector x={40} y={-15} pins={['VIN','GND','D5','D6','SCL','SDA']} vertical />
        
        {/* Label */}
        <text x="0" y="40" textAnchor="middle" fill="#94a3b8" fontSize="10" fontWeight="bold" className="pointer-events-none select-none">ESP32-S</text>
      </g>
    ),
  },
  POWER_MODULE: {
    width: 100,
    height: 80,
    ports: [
      { id: 'in_v', x: -40, y: 0, label: 'IN+', type: 'power' },
      { id: 'in_g', x: -40, y: 20, label: 'IN-', type: 'ground' },
      { id: 'out_v1', x: 40, y: -20, label: '5V', type: 'power' },
      { id: 'out_g1', x: 40, y: 0, label: 'GND', type: 'ground' },
      { id: 'out_v2', x: 40, y: 20, label: '3V3', type: 'power' },
    ],
    render: (highlight) => (
      <g>
        {/* PCB */}
        <rect x="-50" y="-40" width="100" height="80" rx="4" fill="#1e3a8a" stroke={highlight ? "#60a5fa" : "#172554"} strokeWidth={highlight ? 2 : 1} />
        
        {/* Terminals Input */}
        <rect x="-45" y="-10" width="20" height="40" fill="#22c55e" stroke="#14532d" strokeWidth="1" />
        <circle cx="-35" cy="0" r="3" fill="#cbd5e1" stroke="#475569" strokeWidth="1"/>
        <line x1="-38" y1="0" x2="-32" y2="0" stroke="#475569" strokeWidth="1"/>
        <circle cx="-35" cy="20" r="3" fill="#cbd5e1" stroke="#475569" strokeWidth="1"/>
        <line x1="-38" y1="20" x2="-32" y2="20" stroke="#475569" strokeWidth="1"/>

        {/* Terminals Output */}
        <rect x="25" y="-30" width="20" height="60" fill="#22c55e" stroke="#14532d" strokeWidth="1" />
        <circle cx="35" cy="-20" r="3" fill="#cbd5e1" />
        <circle cx="35" cy="0" r="3" fill="#cbd5e1" />
        <circle cx="35" cy="20" r="3" fill="#cbd5e1" />

        {/* Components */}
        <rect x="-10" y="-20" width="20" height="30" fill="#334155" /> 
        <circle cx="0" cy="25" r="8" fill="#475569" stroke="#94a3b8" /> 

        <text x="0" y="-25" textAnchor="middle" fill="#bfdbfe" fontSize="8" className="pointer-events-none select-none">DC-DC BUCK</text>
      </g>
    ),
  },
  BUTTON_MODULE: {
    width: 60,
    height: 80,
    ports: [
      { id: 'gnd', x: 0, y: 30, label: 'GND', type: 'ground' },
      { id: 'vcc', x: 10, y: 30, label: 'VCC', type: 'power' },
      { id: 'sig', x: 20, y: 30, label: 'SIG', type: 'signal' },
    ],
    render: (highlight, comp) => {
        const isPressed = comp?.simState?.isOn;
        return (
          <g>
            {/* PCB */}
            <rect x="-30" y="-40" width="60" height="80" rx="8" fill="#18181b" stroke={highlight ? "#ef4444" : "#000"} strokeWidth={highlight ? 2 : 1} />
            
            {/* Button Body */}
            <rect x="-20" y="-30" width="40" height="40" fill="#52525b" />
            {/* Red Cap - moves when pressed */}
            <circle 
              cx="0" 
              cy="-10" 
              r={isPressed ? 12 : 14} 
              fill={isPressed ? "#b91c1c" : "#ef4444"} 
              stroke="#991b1b" 
              strokeWidth="2" 
              className="transition-all duration-100"
            />
            
            {/* Header */}
            <Connector x={10} y={30} pins={['G','V','S']} />
    
            <text x="-15" y="35" fill="#a1a1aa" fontSize="8" className="pointer-events-none select-none">BTN</text>
          </g>
        )
    },
  },
  DISPLAY_MODULE: {
    width: 100,
    height: 50,
    ports: [
      { id: 'clk', x: -45, y: 0, label: 'CLK', type: 'signal' },
      { id: 'dio', x: -45, y: 10, label: 'DIO', type: 'signal' },
      { id: 'vcc', x: -45, y: -10, label: 'VCC', type: 'power' },
      { id: 'gnd', x: -45, y: -20, label: 'GND', type: 'ground' },
    ],
    render: (highlight, comp) => (
      <g>
        {/* PCB */}
        <rect x="-50" y="-25" width="100" height="50" rx="4" fill="#18181b" stroke={highlight ? "#3b82f6" : "#000"} strokeWidth={highlight ? 2 : 1} />
        
        {/* Display Glass */}
        <rect x="-30" y="-20" width="75" height="40" fill="#000" stroke="#333" />
        
        {/* Digits */}
        <text x="8" y="8" textAnchor="middle" fill={comp?.simState?.isPowered ? "#ef4444" : "#330000"} fontFamily="monospace" fontSize="24" fontWeight="bold" letterSpacing="2" className="pointer-events-none select-none">
          {comp?.simState?.isPowered ? "12:34" : "88:88"}
        </text>

        {/* Header */}
        <Connector x={-45} y={-5} pins={['G','V','C','D']} vertical />
      </g>
    ),
  },
  CAMERA_MODULE: {
    width: 50,
    height: 70,
    ports: [
        { id: 'p1', x: 0, y: 30, label: 'VCC', type: 'power' },
        { id: 'p2', x: 10, y: 30, label: 'GND', type: 'ground' },
        { id: 'p3', x: -10, y: 30, label: 'SIG', type: 'signal' },
    ],
    render: (highlight) => (
      <g>
        {/* PCB */}
        <rect x="-25" y="-35" width="50" height="70" rx="6" fill="#18181b" stroke={highlight ? "#3b82f6" : "#000"} strokeWidth={highlight ? 2 : 1} />
        
        {/* Lens Assembly */}
        <rect x="-15" y="-25" width="30" height="30" fill="#3f3f46" rx="2" />
        <circle cx="0" cy="-10" r="10" fill="#000" stroke="#52525b" strokeWidth="2" />
        <circle cx="0" cy="-10" r="4" fill="#1d4ed8" opacity="0.5" />

        {/* Connector */}
        <Connector x={0} y={30} pins={['1','2','3']} />
        
        <text x="0" y="15" textAnchor="middle" fill="#71717a" fontSize="6" className="pointer-events-none select-none">CAM</text>
      </g>
    ),
  },
  
  // --- NEW COMPONENTS FOR SIMULATION ---
  
  BATTERY_HOLDER: {
    width: 60,
    height: 100,
    ports: [
        { id: 'pos', x: 15, y: -50, label: 'Positive (+)', type: 'power' },
        { id: 'neg', x: -15, y: -50, label: 'Negative (-)', type: 'ground' },
    ],
    render: (highlight) => (
        <g>
            {/* Case */}
            <rect x="-30" y="-50" width="60" height="100" rx="4" fill="#1e1e1e" stroke={highlight ? "#3b82f6" : "#000"} strokeWidth="2"/>
            {/* Batteries inside */}
            <rect x="-25" y="-45" width="22" height="90" rx="2" fill="#eab308" />
            <rect x="3" y="-45" width="22" height="90" rx="2" fill="#eab308" />
            
            {/* Polarity Markers */}
            <text x="14" y="-30" fill="#000" fontSize="12" fontWeight="bold">+</text>
            <text x="-14" y="30" fill="#000" fontSize="12" fontWeight="bold">-</text>
            
            {/* Wires coming out */}
            <line x1="15" y1="-50" x2="15" y2="-60" stroke="#ef4444" strokeWidth="2" />
            <line x1="-15" y1="-50" x2="-15" y2="-60" stroke="#000" strokeWidth="2" />
        </g>
    )
  },
  
  SWITCH_TOGGLE: {
    width: 40,
    height: 60,
    ports: [
        { id: 'p1', x: 0, y: -30, label: 'Term 1', type: 'signal' },
        { id: 'p2', x: 0, y: 30, label: 'Term 2', type: 'signal' },
    ],
    render: (highlight, comp) => {
        const isOn = comp?.simState?.isOn;
        return (
            <g>
                {/* Body */}
                <rect x="-20" y="-30" width="40" height="60" rx="4" fill="#94a3b8" stroke={highlight ? "#3b82f6" : "#475569"} strokeWidth="2" />
                
                {/* Toggle Area */}
                <rect x="-10" y="-20" width="20" height="40" fill="#334155" rx="2" />
                
                {/* Lever */}
                <rect 
                    x="-8" 
                    y={isOn ? -18 : 0} 
                    width="16" 
                    height="20" 
                    fill={isOn ? "#22c55e" : "#ef4444"} 
                    stroke="#fff" 
                    strokeWidth="1"
                    rx="2"
                    className="transition-all duration-200"
                />
                <text x="0" y="5" fill="white" fontSize="8" textAnchor="middle" pointerEvents="none" className="select-none">
                   {isOn ? "ON" : "OFF"}
                </text>
            </g>
        );
    }
  },

  LIGHT_BULB: {
    width: 50,
    height: 50,
    ports: [
        { id: 'p1', x: -10, y: 25, label: 'Live (+)', type: 'power' },
        { id: 'p2', x: 10, y: 25, label: 'Neutral (-)', type: 'ground' },
    ],
    render: (highlight, comp) => {
        const isLit = comp?.simState?.isPowered;
        return (
            <g>
                {/* Glass Bulb */}
                <circle cx="0" cy="-5" r="20" fill={isLit ? "#fef08a" : "#e2e8f0"} stroke="#94a3b8" strokeWidth="1" />
                
                {/* Glow Effect */}
                {isLit && (
                     <circle cx="0" cy="-5" r="30" fill="url(#glowGradient)" opacity="0.5" className="animate-pulse" />
                )}

                {/* Base */}
                <rect x="-12" y="10" width="24" height="15" fill="#cbd5e1" stroke="#64748b" />
                {/* Threads */}
                <line x1="-12" y1="14" x2="12" y2="14" stroke="#64748b" />
                <line x1="-12" y1="18" x2="12" y2="18" stroke="#64748b" />
                <line x1="-12" y1="22" x2="12" y2="22" stroke="#64748b" />

                {/* Filament */}
                <path d="M -5 10 L -5 -5 L 5 -5 L 5 10" stroke={isLit ? "#eab308" : "#94a3b8"} fill="none" />
                
                {/* Port Indicators built-in */}
                <text x="-15" y="32" fontSize="10" fill="#ef4444" fontWeight="bold">+</text>
                <text x="12" y="32" fontSize="10" fill="#1e293b" fontWeight="bold">-</text>
            </g>
        );
    }
  },

  FAN_MODULE: {
    width: 60,
    height: 60,
    ports: [
        { id: 'p1', x: -15, y: 30, label: 'Positive (+)', type: 'power' },
        { id: 'p2', x: 15, y: 30, label: 'Negative (-)', type: 'ground' },
    ],
    render: (highlight, comp) => {
        const isSpinning = comp?.simState?.isPowered;
        return (
            <g>
                {/* Frame */}
                <rect x="-30" y="-30" width="60" height="60" fill="#1e293b" stroke={highlight ? "#3b82f6" : "#000"} rx="4" />
                
                {/* Center Hub */}
                <circle cx="0" cy="0" r="8" fill="#475569" />

                {/* Blades - Rotated via CSS animation if supported, or simpler visual */}
                <g className={isSpinning ? "animate-spin origin-center" : ""} style={{ transformBox: "fill-box" }}>
                   <path d="M 0 0 L 25 -10 A 25 25 0 0 1 25 10 Z" fill="#94a3b8" opacity="0.8" transform="rotate(0)"/>
                   <path d="M 0 0 L 25 -10 A 25 25 0 0 1 25 10 Z" fill="#94a3b8" opacity="0.8" transform="rotate(90)"/>
                   <path d="M 0 0 L 25 -10 A 25 25 0 0 1 25 10 Z" fill="#94a3b8" opacity="0.8" transform="rotate(180)"/>
                   <path d="M 0 0 L 25 -10 A 25 25 0 0 1 25 10 Z" fill="#94a3b8" opacity="0.8" transform="rotate(270)"/>
                </g>
            </g>
        );
    }
  }

};

export const getComponentConfig = (type: ComponentType): SymbolConfig => {
  return COMPONENT_CONFIGS[type];
};
