export interface Waypoint {
  id: string;
  lat: number;
  lng: number;
  label: string;
  /** Minutes stopped here on the way out (the turnaround stop for the last waypoint). */
  stopMinutes: number;
  /** Minutes stopped here on the way back, on a round trip. */
  returnStopMinutes: number;
}

export interface GraphNode {
  id: number;
  lat: number;
  lng: number;
  shore_distance: number;
}

export interface GraphEdge {
  from: number;
  to: number;
  distance: number;
}

export interface EditableGraph {
  nodes: Map<number, GraphNode>;
  edges: GraphEdge[];
}
