
import { SchematicComponent, Port, Point } from '../types';
import { getComponentConfig } from '../components/Symbols';

// Rotate a point around (0,0)
export const rotatePoint = (x: number, y: number, angleDeg: number): Point => {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: x * Math.cos(rad) - y * Math.sin(rad),
    y: x * Math.sin(rad) + y * Math.cos(rad),
  };
};

// Get absolute position of ports for a component instance
export const getComponentPorts = (comp: SchematicComponent): Port[] => {
  const config = getComponentConfig(comp.type);
  return config.ports.map((p) => {
    const rotated = rotatePoint(p.x, p.y, comp.rotation);
    return {
      id: p.id,
      label: p.label,
      type: p.type,
      relativePosition: { x: p.x, y: p.y },
      x: comp.x + rotated.x,
      y: comp.y + rotated.y,
    };
  });
};

// Simple Manhattan routing (L-shapes or Z-shapes)
export const getManhattanPath = (start: Point, end: Point): string => {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const midX = start.x + dx / 2;

  // Simple 3-segment polyline: Horizontal -> Vertical -> Horizontal
  // Or Vertical -> Horizontal -> Vertical depending on aspect ratio
  // For this demo, we use a midpoint step logic
  
  return `M ${start.x} ${start.y} L ${midX} ${start.y} L ${midX} ${end.y} L ${end.x} ${end.y}`;
};
