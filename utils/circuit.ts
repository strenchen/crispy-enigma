
import { SchematicComponent, Wire, Port } from '../types';
import { getComponentConfig } from '../components/Symbols';

// A simple connectivity checker.
// It finds if a "Load" (Bulb, Fan) is connected to a "Source" (Battery, Power Module)
// AND returns via "Ground".
// It traverses through "Switches" only if they are closed (isOn).

type NodeId = string; // format: "compId:portId"

interface Graph {
  adj: Map<NodeId, NodeId[]>;
}

const buildGraph = (components: SchematicComponent[], wires: Wire[]): Graph => {
  const adj = new Map<NodeId, NodeId[]>();

  const addEdge = (u: NodeId, v: NodeId) => {
    if (!adj.has(u)) adj.set(u, []);
    if (!adj.has(v)) adj.set(v, []);
    adj.get(u)!.push(v);
    adj.get(v)!.push(u);
  };

  // 1. Add Wire Connections (External)
  wires.forEach(w => {
    const u = `${w.sourceCompId}:${w.sourcePortId}`;
    const v = `${w.targetCompId}:${w.targetPortId}`;
    addEdge(u, v);
  });

  // 2. Add Internal Component Connections (Conductivity)
  components.forEach(comp => {
    const config = getComponentConfig(comp.type);
    
    // Switch: Conducts only if ON
    if (comp.type === 'SWITCH_TOGGLE' || comp.type === 'BUTTON_MODULE') {
      if (comp.simState?.isOn) {
         // Connect all ports together (Simplified)
         const portIds = config.ports.map(p => p.id);
         for(let i=0; i<portIds.length-1; i++) {
           addEdge(`${comp.id}:${portIds[i]}`, `${comp.id}:${portIds[i+1]}`);
         }
      }
    } 
    // Passive/Conductors (Breadboards, etc - not implemented yet, assuming others don't conduct internally for this simple demo)
    // We assume Loads (Bulbs) do NOT conduct through to avoid short circuit logic for now, 
    // or we can treat them as conductive but with resistance. 
    // For this simple "Is it Powered?" logic, we trace TO the device, not THROUGH it generally,
    // unless it's a wire-nut or breadboard strip.
  });

  return { adj };
};

// Breadth-First Search to find reachable nodes
const getReachable = (starts: NodeId[], graph: Graph): Set<NodeId> => {
  const visited = new Set<NodeId>();
  const queue = [...starts];
  starts.forEach(s => visited.add(s));

  while (queue.length > 0) {
    const u = queue.shift()!;
    const neighbors = graph.adj.get(u) || [];
    for (const v of neighbors) {
      if (!visited.has(v)) {
        visited.add(v);
        queue.push(v);
      }
    }
  }
  return visited;
};

export const runSimulation = (components: SchematicComponent[], wires: Wire[]): Map<string, boolean> => {
  const graph = buildGraph(components, wires);

  // 1. Identify Source Pins (VCC) and Ground Pins (GND)
  const vccNodes: NodeId[] = [];
  const gndNodes: NodeId[] = [];

  components.forEach(c => {
    if (c.type === 'BATTERY_HOLDER') {
      vccNodes.push(`${c.id}:pos`);
      gndNodes.push(`${c.id}:neg`);
    }
    if (c.type === 'POWER_MODULE') {
      vccNodes.push(`${c.id}:out_v1`); // 5V
      vccNodes.push(`${c.id}:out_v2`); // 3V3
      gndNodes.push(`${c.id}:out_g1`);
      gndNodes.push(`${c.id}:in_g`);
    }
    // MCU can be a source if connected to USB, simplified here:
    if (c.type === 'MCU') {
       vccNodes.push(`${c.id}:p1`); // 3V3
       vccNodes.push(`${c.id}:p7`); // VIN
       gndNodes.push(`${c.id}:p2`);
       gndNodes.push(`${c.id}:p8`);
    }
  });

  // 2. Trace VCC Reachability
  const hasVCC = getReachable(vccNodes, graph);

  // 3. Trace GND Reachability
  const hasGND = getReachable(gndNodes, graph);

  // 4. Determine Status of Loads
  const poweredMap = new Map<string, boolean>();

  components.forEach(c => {
    // Default off
    poweredMap.set(c.id, false);

    if (c.type === 'LIGHT_BULB' || c.type === 'FAN_MODULE' || c.type === 'MCU') {
       // Check if ANY of the component's ports touch VCC AND ANY touch GND
       const config = getComponentConfig(c.type);
       const portIds = config.ports.map(p => `${c.id}:${p.id}`);
       
       const connectedToVCC = portIds.some(pid => hasVCC.has(pid));
       const connectedToGND = portIds.some(pid => hasGND.has(pid));

       if (connectedToVCC && connectedToGND) {
         poweredMap.set(c.id, true);
       }
    }
  });

  return poweredMap;
};
