import React, { useState, useEffect, useMemo, useRef } from "react";
import * as PopoverPrimitive from "@radix-ui/react-popover";
import { 
  Search, MapPin, Navigation, X, ZoomIn, ZoomOut, Maximize, 
  Check, ChevronsUpDown, Building2, Plus, Trash2, ArrowRight, Layers,
  RefreshCw, AlertCircle, Sparkles, CheckCircle2, ChevronRight, Zap, Eye, EyeOff
} from "lucide-react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

import tang1Img from "../assets/tang1.png";
import tang2Img from "../assets/tang2.png";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const API_BASE_URL = "http://localhost:8080/api";

const getFloorImageSrc = (floorId: number, imgPath?: string) => {
  if (floorId === 1) return tang1Img;
  if (floorId === 2) return tang2Img;
  if (imgPath) {
    if (imgPath.startsWith("http://") || imgPath.startsWith("https://")) {
      return imgPath.includes("?") ? imgPath : `${imgPath}?t=${Date.now()}`;
    }
    if (imgPath.startsWith("/static/")) return `http://localhost:8080${imgPath}?t=${Date.now()}`;
    if (imgPath.startsWith("/maps/")) return `${imgPath}?t=${Date.now()}`;
  }
  return floorId === 2 ? tang2Img : tang1Img;
};

// --------------------------------------------------------
// TYPES
// --------------------------------------------------------
interface FloorMeta {
  id: number;
  name: string;
  image: string;
  width: number;
  height: number;
}

interface LocationItem {
  id: string;
  label: string;
  floor: number;
  type: string;
  roomType: string;
  x: number;
  y: number;
}

interface DestinationItem {
  code: string;
  label: string;
  count: number;
  floors: number[];
}

interface GraphNode {
  id: string;
  building: number;
  floor: number;
  x: number;
  y: number;
  label: string;
  type: string;
  roomType: string;
}

interface GraphEdge {
  id: string;
  from: string;
  to: string;
  distance: number;
  edgeType: string;
  bidirectional: boolean;
}

interface RouteSegment {
  fromRoom: string;
  fromLabel: string;
  toRoom: string;
  toLabel: string;
  cost: number;
  path: string[];
  nodes: GraphNode[];
}

interface FloorTransition {
  index: number;
  fromNode: string;
  fromFloor: number;
  toNode: string;
  toFloor: number;
  type: string;
}

interface RouteResult {
  success: boolean;
  startNodeId: string;
  startLabel: string;
  selectedRooms: string[];
  totalCost: number;
  totalPath: string[];
  nodes: GraphNode[];
  segments: RouteSegment[];
  touchedFloors: number[];
  floorTransitions: FloorTransition[];
}

// --------------------------------------------------------
// COMBOBOX COMPONENT
// --------------------------------------------------------
function SearchableSelect({
  value,
  onChange,
  options,
  placeholder,
  disabled = false
}: {
  value: string;
  onChange: (val: string) => void;
  options: { id: string; label: string; subtext?: string }[];
  placeholder: string;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  const selectedOption = useMemo(
    () => options.find(o => o.id === value),
    [options, value]
  );

  const filtered = useMemo(() => {
    if (!search.trim()) return options;
    const lower = search.toLowerCase();
    return options.filter(
      o => o.label.toLowerCase().includes(lower) || (o.subtext && o.subtext.toLowerCase().includes(lower))
    );
  }, [options, search]);

  return (
    <PopoverPrimitive.Root open={open} onOpenChange={setOpen}>
      <PopoverPrimitive.Trigger asChild>
        <button
          disabled={disabled}
          className={cn(
            "flex h-11 w-full items-center justify-between rounded-xl border border-input bg-background/80 backdrop-blur-sm px-3.5 py-2 text-sm shadow-sm transition-all duration-200 hover:bg-accent/60 focus:outline-none focus:ring-2 focus:ring-primary/40 disabled:opacity-50 disabled:cursor-not-allowed",
            value ? "text-foreground font-medium" : "text-muted-foreground"
          )}
        >
          <span className="truncate">{selectedOption ? selectedOption.label : placeholder}</span>
          <ChevronsUpDown className="h-4 w-4 shrink-0 opacity-50 ml-2" />
        </button>
      </PopoverPrimitive.Trigger>
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          sideOffset={6}
          className="z-50 w-[var(--radix-popover-trigger-width)] rounded-xl border border-border bg-popover/95 backdrop-blur-md text-popover-foreground shadow-xl outline-none animate-in fade-in-80 zoom-in-95 duration-150 overflow-hidden"
        >
          <div className="flex flex-col">
            <div className="flex items-center border-b border-border px-3 py-2 bg-muted/30">
              <Search className="mr-2.5 h-4 w-4 shrink-0 opacity-50" />
              <input
                className="flex h-8 w-full rounded-md bg-transparent text-sm outline-none placeholder:text-muted-foreground"
                placeholder="Tìm kiếm..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
              {search && (
                <button onClick={() => setSearch("")} className="p-1 hover:bg-muted rounded-full">
                  <X className="h-3.5 w-3.5 opacity-50" />
                </button>
              )}
            </div>
            <div className="max-h-[260px] overflow-y-auto p-1.5 space-y-0.5">
              {filtered.length === 0 && (
                <div className="py-6 text-center text-xs text-muted-foreground">Không tìm thấy kết quả.</div>
              )}
              {filtered.map(opt => (
                <div
                  key={opt.id}
                  className={cn(
                    "relative flex cursor-pointer select-none items-center rounded-lg px-3 py-2.5 text-sm transition-colors hover:bg-primary/10 hover:text-primary",
                    value === opt.id ? "bg-primary/15 font-semibold text-primary" : "text-foreground"
                  )}
                  onClick={() => {
                    onChange(opt.id);
                    setOpen(false);
                    setSearch("");
                  }}
                >
                  <Check
                    className={cn(
                      "mr-2.5 h-4 w-4 shrink-0",
                      value === opt.id ? "opacity-100 text-primary" : "opacity-0"
                    )}
                  />
                  <div className="flex flex-col">
                    <span>{opt.label}</span>
                    {opt.subtext && <span className="text-[11px] text-muted-foreground font-normal">{opt.subtext}</span>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  );
}

// --------------------------------------------------------
// MAIN COMPONENT
// --------------------------------------------------------
export default function HospitalMap() {
  // Metadata state
  const [floors, setFloors] = useState<FloorMeta[]>([
    { id: 1, name: "Tầng 1", image: "/maps/tang1.png", width: 831, height: 726 },
    { id: 2, name: "Tầng 2", image: "/maps/tang2.png", width: 722, height: 724 }
  ]);
  const [locations, setLocations] = useState<LocationItem[]>([]);
  const [destinationsList, setDestinationsList] = useState<DestinationItem[]>([]);
  const [loadingMeta, setLoadingMeta] = useState(true);

  // Full Graph Debug State
  const [showGraph, setShowGraph] = useState<boolean>(false);
  const [allGraphNodes, setAllGraphNodes] = useState<GraphNode[]>([]);
  const [allGraphEdges, setAllGraphEdges] = useState<GraphEdge[]>([]);

  // Active Floor Selection
  const [activeFloor, setActiveFloor] = useState<number>(1);

  // Routing Input State
  const [startNodeId, setStartNodeId] = useState<string>("");
  const [selectedDestinations, setSelectedDestinations] = useState<string[]>(["CLINIC"]);
  
  // Routing Result & Loading State
  const [isSearching, setIsSearching] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [routeResult, setRouteResult] = useState<RouteResult | null>(null);

  // Pan / Zoom State
  const [transform, setTransform] = useState({ x: 0, y: 0, scale: 1 });
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);

  // Load API metadata on mount
  useEffect(() => {
    setLoadingMeta(true);
    fetch(`${API_BASE_URL}/maps`)
      .then(res => res.json())
      .then(data => {
        if (data.floors) setFloors(data.floors);
        if (data.locations) {
          setLocations(data.locations);
          const emergency = data.locations.find((l: LocationItem) => l.id === "115" || l.roomType === "EMERGENCY");
          if (emergency) {
            setStartNodeId(emergency.id);
          } else if (data.locations.length > 0) {
            setStartNodeId(data.locations[0].id);
          }
        }
        if (data.destinations) setDestinationsList(data.destinations);
      })
      .catch(err => {
        console.error("Lỗi kết nối API /api/maps:", err);
        setErrorMessage("Không thể kết nối tới Routing Server. Vui lòng kiểm tra backend API.");
      })
      .finally(() => setLoadingMeta(false));
  }, []);

  // Fetch full graph for internal debug mode when showGraph is toggled
  useEffect(() => {
    if (showGraph && allGraphNodes.length === 0) {
      fetch(`${API_BASE_URL}/graph`)
        .then(res => res.json())
        .then(data => {
          if (data.nodes) setAllGraphNodes(data.nodes);
          if (data.edges) setAllGraphEdges(data.edges);
        })
        .catch(err => console.error("Lỗi khi tải full graph debug:", err));
    }
  }, [showGraph, allGraphNodes.length]);

  // Fast node lookup dictionary
  const fullNodeMap = useMemo(() => {
    const map = new Map<string, GraphNode>();
    allGraphNodes.forEach(n => map.set(n.id, n));
    return map;
  }, [allGraphNodes]);

  // Location select options
  const locationOptions = useMemo(() => {
    return locations.map(loc => ({
      id: loc.id,
      label: loc.label || loc.id,
      subtext: `Tầng ${loc.floor} ${loc.type ? `• ${loc.type}` : ""}`
    }));
  }, [locations]);

  // Destination type options
  const destinationOptions = useMemo(() => {
    return destinationsList.map(dest => ({
      id: dest.code,
      label: dest.label,
      subtext: `${dest.count} phòng khả dụng`
    }));
  }, [destinationsList]);

  // Add destination slot
  const handleAddDestination = () => {
    const unused = destinationsList.find(d => !selectedDestinations.includes(d.code));
    if (unused) {
      setSelectedDestinations(prev => [...prev, unused.code]);
    } else if (destinationsList.length > 0) {
      setSelectedDestinations(prev => [...prev, destinationsList[0].code]);
    }
  };

  // Remove destination slot
  const handleRemoveDestination = (index: number) => {
    setSelectedDestinations(prev => prev.filter((_, i) => i !== index));
  };

  // Update destination slot
  const handleUpdateDestination = (index: number, newCode: string) => {
    setSelectedDestinations(prev => {
      const updated = [...prev];
      updated[index] = newCode;
      return updated;
    });
  };

  // Handle Find Route API call
  const handleFindRoute = async () => {
    if (!startNodeId) {
      setErrorMessage("Vui lòng chọn vị trí hiện tại của bạn.");
      return;
    }
    if (selectedDestinations.length === 0) {
      setErrorMessage("Vui lòng thêm ít nhất một phòng cần đến.");
      return;
    }

    setIsSearching(true);
    setErrorMessage(null);

    try {
      const response = await fetch(`${API_BASE_URL}/routing`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          startNodeId,
          destinations: selectedDestinations
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Không thể tìm đường đi phù hợp.");
      }

      setRouteResult(data);
      
      // Auto-switch to floor of start node or first touched floor
      if (data.nodes && data.nodes.length > 0) {
        const startNode = data.nodes[0];
        setActiveFloor(startNode.floor);
      }
      setTransform({ x: 0, y: 0, scale: 1 });
    } catch (err: any) {
      console.error("Routing error:", err);
      setErrorMessage(err.message || "Không tìm thấy đường đi phù hợp.");
      setRouteResult(null);
    } finally {
      setIsSearching(false);
    }
  };

  // Reset route and return map to clean initial state
  const handleResetRoute = () => {
    setRouteResult(null);
    setErrorMessage(null);
    setTransform({ x: 0, y: 0, scale: 1 });
  };

  // Pan controls
  const handlePanPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    setIsPanning(true);
    e.currentTarget.setPointerCapture(e.pointerId);
    setPanStart({ x: e.clientX - transform.x, y: e.clientY - transform.y });
  };

  const handlePanPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isPanning) return;
    setTransform(prev => ({ ...prev, x: e.clientX - panStart.x, y: e.clientY - panStart.y }));
  };

  const handlePanPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    setIsPanning(false);
    e.currentTarget.releasePointerCapture(e.pointerId);
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const newScale = Math.min(Math.max(0.4, transform.scale * (1 + -e.deltaY * 0.002)), 4);
    if (containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const dx = (mx - transform.x) * (newScale / transform.scale - 1);
      const dy = (my - transform.y) * (newScale / transform.scale - 1);
      setTransform(t => ({ x: t.x - dx, y: t.y - dy, scale: newScale }));
    }
  };

  // Get current active floor details
  const currentFloorMeta = useMemo(() => {
    return floors.find(f => f.id === activeFloor) || floors[0];
  }, [floors, activeFloor]);

  // Filter full graph debug nodes & edges for active floor
  const debugActiveFloorNodes = useMemo(() => {
    return allGraphNodes.filter(n => n.floor === activeFloor);
  }, [allGraphNodes, activeFloor]);

  const debugActiveFloorEdges = useMemo(() => {
    return allGraphEdges.filter(e => {
      const u = fullNodeMap.get(e.from);
      const v = fullNodeMap.get(e.to);
      return u && v && u.floor === activeFloor && v.floor === activeFloor;
    });
  }, [allGraphEdges, fullNodeMap, activeFloor]);

  // Map route node objects by ID for fast coordinate lookup
  const routeNodeMap = useMemo(() => {
    const map = new Map<string, GraphNode>();
    if (routeResult && routeResult.nodes) {
      routeResult.nodes.forEach(n => map.set(n.id, n));
    }
    return map;
  }, [routeResult]);

  // Group totalPath into continuous polylines per floor section to render smooth, unbroken animated lines
  const activeFloorPolylines = useMemo(() => {
    if (!routeResult || !routeResult.totalPath || routeResult.totalPath.length < 2) return [];

    const polylines: { points: string; nodes: GraphNode[] }[] = [];
    const path = routeResult.totalPath;
    let currentGroup: GraphNode[] = [];

    for (let i = 0; i < path.length; i++) {
      const u = routeNodeMap.get(path[i]);
      if (u && u.floor === activeFloor) {
        currentGroup.push(u);
      } else {
        if (currentGroup.length >= 2) {
          polylines.push({
            points: currentGroup.map(n => `${n.x},${n.y}`).join(" "),
            nodes: [...currentGroup]
          });
        }
        currentGroup = [];
      }
    }
    if (currentGroup.length >= 2) {
      polylines.push({
        points: currentGroup.map(n => `${n.x},${n.y}`).join(" "),
        nodes: [...currentGroup]
      });
    }

    return polylines;
  }, [routeResult, routeNodeMap, activeFloor]);

  // Filter route nodes to display on active floor
  const activeFloorRouteNodes = useMemo(() => {
    if (!routeResult || !routeResult.nodes) return [];
    return routeResult.nodes.filter(n => n.floor === activeFloor);
  }, [routeResult, activeFloor]);

  return (
    <div className="h-[100dvh] w-full flex flex-col md:flex-row overflow-hidden bg-background font-sans text-foreground">
      
      {/* LEFT MAIN PANEL: MAP CANVAS */}
      <div className="flex-1 relative flex flex-col overflow-hidden bg-slate-950 select-none">
        
        {/* FLOOR SWITCHER BAR & DEBUG TOGGLE */}
        <div className="absolute top-4 left-4 z-20 flex flex-wrap items-center gap-3 bg-slate-900/90 backdrop-blur-md px-4 py-2.5 rounded-2xl border border-slate-700/60 shadow-xl">
          <div className="flex items-center gap-2 pr-3 border-r border-slate-700">
            <Building2 className="w-5 h-5 text-sky-400" />
            <span className="text-sm font-bold text-slate-100 tracking-wide">BỆNH VIỆN</span>
          </div>
          
          <div className="flex items-center gap-1 bg-slate-800/80 p-1 rounded-xl border border-slate-700/50">
            {floors.map(f => {
              const hasRouteOnFloor = routeResult?.touchedFloors?.includes(f.id);
              return (
                <button
                  key={f.id}
                  onClick={() => setActiveFloor(f.id)}
                  className={cn(
                    "flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all duration-200",
                    activeFloor === f.id
                      ? "bg-sky-500 text-white shadow-md shadow-sky-500/20"
                      : "text-slate-400 hover:text-slate-200 hover:bg-slate-700/50"
                  )}
                >
                  <Layers className="w-3.5 h-3.5" />
                  {f.name}
                  {hasRouteOnFloor && (
                    <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
                  )}
                </button>
              );
            })}
          </div>

          {/* SHOW GRAPH DEBUG TOGGLE */}
          <button
            onClick={() => setShowGraph(prev => !prev)}
            className={cn(
              "flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all border shadow-sm",
              showGraph
                ? "bg-amber-500 text-slate-950 border-amber-400 shadow-amber-500/30"
                : "bg-slate-800/80 text-slate-300 border-slate-700 hover:bg-slate-700"
            )}
            title="Bật/Tắt chế độ kiểm tra toàn bộ Graph (Debug Mode)"
          >
            {showGraph ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            {showGraph ? "Graph Debug: ON" : "Show Graph"}
          </button>
        </div>

        {/* MAP PAN & ZOOM CONTAINER */}
        <div
          className="flex-1 relative overflow-hidden cursor-grab active:cursor-grabbing flex items-center justify-center"
          ref={containerRef}
          onPointerDown={handlePanPointerDown}
          onPointerMove={handlePanPointerMove}
          onPointerUp={handlePanPointerUp}
          onPointerLeave={handlePanPointerUp}
          onWheel={handleWheel}
          style={{ touchAction: "none" }}
        >
          <div
            className="origin-center transition-transform duration-75 will-change-transform flex items-center justify-center"
            style={{
              transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.scale})`
            }}
          >
            {/* EXACT ASPECT RATIO CONTAINER MATCHING MAP DIMENSIONS */}
            <div
              className="relative shadow-2xl rounded-lg overflow-hidden bg-slate-900 border border-slate-800"
              style={{
                width: `${currentFloorMeta.width}px`,
                height: `${currentFloorMeta.height}px`
              }}
            >
              {/* ORIGINAL UNTOUCHED MAP EDITOR EXPORT IMAGE */}
              <img
                src={getFloorImageSrc(activeFloor, currentFloorMeta.image)}
                alt={currentFloorMeta.name}
                width={currentFloorMeta.width}
                height={currentFloorMeta.height}
                className="block max-w-none pointer-events-none opacity-90 transition-opacity duration-300"
              />

              {/* SVG OVERLAY - STACKED EXACTLY ON TOP OF IMAGE */}
              <svg
                viewBox={`0 0 ${currentFloorMeta.width} ${currentFloorMeta.height}`}
                width={currentFloorMeta.width}
                height={currentFloorMeta.height}
                className="absolute inset-0 pointer-events-none z-10"
              >
                <defs>
                  <linearGradient id="routeGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#f59e0b" />
                    <stop offset="50%" stopColor="#ef4444" />
                    <stop offset="100%" stopColor="#ec4899" />
                  </linearGradient>
                  <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
                    <feGaussianBlur stdDeviation="3" result="blur" />
                    <feComposite in="SourceGraphic" in2="blur" operator="over" />
                  </filter>
                </defs>

                {/* 1. FULL GRAPH DEBUG MODE (SHOW ALL NODES & EDGES FROM GRAPH.JSON) */}
                {showGraph && (
                  <g className="opacity-80">
                    {/* Render ALL graph edges for active floor */}
                    {debugActiveFloorEdges.map(e => {
                      const u = fullNodeMap.get(e.from);
                      const v = fullNodeMap.get(e.to);
                      if (!u || !v) return null;
                      return (
                        <line
                          key={`debug-edge-${e.id}`}
                          x1={u.x}
                          y1={u.y}
                          x2={v.x}
                          y2={v.y}
                          stroke="#38bdf8"
                          strokeWidth="2"
                          strokeDasharray="4 2"
                        />
                      );
                    })}

                    {/* Render ALL graph nodes for active floor */}
                    {debugActiveFloorNodes.map(n => (
                      <g key={`debug-node-${n.id}`}>
                        <circle
                          cx={n.x}
                          cy={n.y}
                          r="4"
                          fill="#38bdf8"
                          stroke="#0284c7"
                          strokeWidth="1.5"
                        />
                        <text
                          x={n.x}
                          y={n.y - 6}
                          fill="#f0f9ff"
                          fontSize="9"
                          fontWeight="bold"
                          textAnchor="middle"
                          className="drop-shadow"
                        >
                          {n.id}
                        </text>
                      </g>
                    ))}
                  </g>
                )}

                {/* 2. ROUTE LINES FOR ACTIVE FLOOR (STRICT CONTINUOUS GRAPH-EDGE POLYLINE) */}
                {routeResult && activeFloorPolylines.map((poly, idx) => (
                  <g key={`route-polyline-${idx}`}>
                    {/* Thick glow background line */}
                    <polyline
                      points={poly.points}
                      fill="none"
                      stroke="#fbbf24"
                      strokeWidth="10"
                      strokeOpacity="0.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      filter="url(#glow)"
                    />
                    {/* Continuous animated dashed path line */}
                    <polyline
                      points={poly.points}
                      fill="none"
                      stroke="url(#routeGradient)"
                      strokeWidth="6"
                      strokeDasharray="12 8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="path-pulse"
                    />
                  </g>
                ))}

                {/* 3. ROUTE NODE MARKERS FOR ACTIVE FLOOR */}
                {routeResult && activeFloorRouteNodes.map((n) => {
                  const isStart = n.id === routeResult.startNodeId;
                  const isSelectedDest = routeResult.selectedRooms.includes(n.id);
                  const isElevatorOrStair = n.type === "ELEVATOR" || n.type === "STAIR";

                  if (isStart) {
                    return (
                      <g key={`marker-${n.id}`} className="pointer-events-auto">
                        <circle cx={n.x} cy={n.y} r="22" fill="#22c55e" fillOpacity="0.25" className="animate-ping" />
                        <circle cx={n.x} cy={n.y} r="14" fill="#22c55e" stroke="#ffffff" strokeWidth="3" />
                        <circle cx={n.x} cy={n.y} r="5" fill="#ffffff" />
                        <rect x={n.x - 45} y={n.y - 36} width="90" height="20" rx="6" fill="#15803d" />
                        <text x={n.x} y={n.y - 23} fill="#ffffff" fontSize="10" fontWeight="bold" textAnchor="middle">
                          VỊ TRÍ HIỆN TẠI
                        </text>
                      </g>
                    );
                  }

                  if (isSelectedDest) {
                    return (
                      <g key={`marker-${n.id}`} className="pointer-events-auto">
                        <circle cx={n.x} cy={n.y} r="20" fill="#ef4444" fillOpacity="0.3" className="animate-pulse" />
                        <circle cx={n.x} cy={n.y} r="12" fill="#ef4444" stroke="#ffffff" strokeWidth="3" />
                        <circle cx={n.x} cy={n.y} r="4" fill="#ffffff" />
                        <rect x={n.x - 50} y={n.y - 36} width="100" height="22" rx="6" fill="#b91c1c" />
                        <text x={n.x} y={n.y - 21} fill="#ffffff" fontSize="11" fontWeight="bold" textAnchor="middle">
                          {n.label || n.id}
                        </text>
                      </g>
                    );
                  }

                  if (isElevatorOrStair) {
                    return (
                      <g key={`marker-${n.id}`} className="pointer-events-auto">
                        <circle cx={n.x} cy={n.y} r="10" fill="#8b5cf6" stroke="#ffffff" strokeWidth="2.5" />
                        <text x={n.x} y={n.y + 18} fill="#ddd6fe" fontSize="9" fontWeight="bold" textAnchor="middle">
                          {n.type === "ELEVATOR" ? "Thang máy" : "Cầu thang"}
                        </text>
                      </g>
                    );
                  }

                  // Intermediate route node
                  return (
                    <circle
                      key={`marker-${n.id}`}
                      cx={n.x}
                      cy={n.y}
                      r="4.5"
                      fill="#fbbf24"
                      stroke="#78350f"
                      strokeWidth="1.5"
                    />
                  );
                })}
              </svg>
            </div>
          </div>
        </div>

        {/* MAP CONTROLS OVERLAY */}
        <div className="absolute top-4 right-4 z-20 flex flex-col gap-1.5 bg-slate-900/90 backdrop-blur-md p-1.5 rounded-2xl border border-slate-700/60 shadow-xl">
          <button
            onClick={() => setTransform(t => ({ ...t, scale: t.scale * 1.25 }))}
            className="p-2.5 hover:bg-slate-800 rounded-xl text-slate-200 transition-colors"
            title="Phóng to"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            onClick={() => setTransform(t => ({ ...t, scale: t.scale / 1.25 }))}
            className="p-2.5 hover:bg-slate-800 rounded-xl text-slate-200 transition-colors"
            title="Thu nhỏ"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <div className="h-px w-full bg-slate-800 my-0.5" />
          <button
            onClick={() => setTransform({ x: 0, y: 0, scale: 1 })}
            className="p-2.5 hover:bg-slate-800 rounded-xl text-slate-200 transition-colors"
            title="Đặt lại góc nhìn"
          >
            <Maximize className="w-4 h-4" />
          </button>
        </div>

        {/* FLOOR TRANSITION NOTIFICATION BANNER */}
        {routeResult && routeResult.floorTransitions && routeResult.floorTransitions.length > 0 && (
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-20 bg-slate-900/95 backdrop-blur-md px-5 py-3 rounded-2xl border border-indigo-500/40 shadow-2xl flex items-center gap-4 text-xs">
            <div className="p-2 rounded-xl bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
              <Zap className="w-4 h-4 animate-bounce" />
            </div>
            <div>
              <p className="font-bold text-slate-100 flex items-center gap-1.5">
                Lộ trình di chuyển liên tầng!
              </p>
              <p className="text-slate-400 mt-0.5">
                {routeResult.floorTransitions.map((t, idx) => (
                  <span key={idx} className="mr-2">
                    Đi {t.type === "ELEVATOR" ? "Thang máy" : "Cầu thang bộ"} ({t.fromNode} ➔ {t.toNode}) để lên Tầng {t.toFloor}
                  </span>
                ))}
              </p>
            </div>
            <button
              onClick={() => {
                const targetFloor = activeFloor === 1 ? 2 : 1;
                setActiveFloor(targetFloor);
              }}
              className="ml-2 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold px-3 py-1.5 rounded-xl transition-all shadow-md shadow-indigo-600/30 flex items-center gap-1"
            >
              Chuyển Tầng {activeFloor === 1 ? 2 : 1} <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* RIGHT SIDEBAR: NAVIGATION INPUTS & RESULTS */}
      <div className="h-[50dvh] md:h-[100dvh] w-full md:w-[440px] bg-card border-t md:border-t-0 md:border-l border-border flex flex-col z-20 shadow-2xl shrink-0">
        
        {/* HEADER */}
        <div className="p-6 border-b border-border bg-card/80 backdrop-blur-sm">
          <div className="flex items-center gap-3">
            <div className="bg-primary/10 p-3 rounded-2xl border border-primary/20 text-primary">
              <Navigation className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
                Hệ Thống Dẫn Đường
              </h1>
              <p className="text-xs text-muted-foreground mt-0.5">
                Tìm đường đi tối ưu giữa các phòng bệnh viện
              </p>
            </div>
          </div>
        </div>

        {/* CONTENT SCROLL AREA */}
        <div className="p-6 flex-1 overflow-y-auto space-y-6">
          
          {/* INPUT FORM */}
          <div className="space-y-4">
            
            {/* CURRENT LOCATION */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-foreground uppercase tracking-wider flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                  <MapPin className="w-4 h-4" /> Vị trí hiện tại
                </span>
                <span className="text-[10px] text-muted-foreground font-normal">Xuất phát</span>
              </label>
              <SearchableSelect
                options={locationOptions}
                value={startNodeId}
                onChange={v => setStartNodeId(v)}
                placeholder="Chọn phòng xuất phát..."
                disabled={loadingMeta}
              />
            </div>

            {/* DESTINATIONS LIST */}
            <div className="space-y-3 pt-2 border-t border-border/60">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-foreground uppercase tracking-wider flex items-center gap-1.5 text-rose-600 dark:text-rose-400">
                  <Building2 className="w-4 h-4" /> Các phòng cần đi
                </label>
                <span className="text-xs text-muted-foreground">({selectedDestinations.length} phòng)</span>
              </div>

              {selectedDestinations.map((destCode, idx) => (
                <div key={idx} className="flex items-center gap-2 animate-in fade-in slide-in-from-top-1 duration-200">
                  <div className="w-6 h-6 rounded-full bg-rose-500/10 text-rose-600 font-bold text-xs flex items-center justify-center shrink-0 border border-rose-500/20">
                    {idx + 1}
                  </div>
                  <div className="flex-1">
                    <SearchableSelect
                      options={destinationOptions}
                      value={destCode}
                      onChange={val => handleUpdateDestination(idx, val)}
                      placeholder="Chọn loại phòng..."
                      disabled={loadingMeta}
                    />
                  </div>
                  {selectedDestinations.length > 1 && (
                    <button
                      onClick={() => handleRemoveDestination(idx)}
                      className="p-2.5 hover:bg-destructive/10 text-muted-foreground hover:text-destructive rounded-xl transition-colors shrink-0 border border-transparent hover:border-destructive/20"
                      title="Xóa điểm này"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}

              {/* ADD DESTINATION BUTTON */}
              <button
                onClick={handleAddDestination}
                className="w-full py-2.5 px-3 rounded-xl border border-dashed border-primary/40 bg-primary/5 hover:bg-primary/10 text-primary font-semibold text-xs transition-colors flex items-center justify-center gap-2"
              >
                <Plus className="w-4 h-4" /> Thêm điểm đến
              </button>
            </div>

            {/* ACTION BUTTONS */}
            <div className="pt-3 flex gap-3">
              <button
                onClick={handleFindRoute}
                disabled={isSearching || !startNodeId || selectedDestinations.length === 0}
                className="flex-1 bg-primary text-primary-foreground h-12 rounded-xl font-bold hover:bg-primary/90 flex items-center justify-center gap-2 transition-all shadow-md shadow-primary/20 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSearching ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" /> Đang tính toán...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" /> TÌM ĐƯỜNG
                  </>
                )}
              </button>

              {routeResult && (
                <button
                  onClick={handleResetRoute}
                  className="px-4 h-12 border border-border bg-background hover:bg-accent rounded-xl text-muted-foreground hover:text-foreground font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors"
                  title="Xóa lộ trình"
                >
                  <X className="w-4 h-4" /> Xóa
                </button>
              )}
            </div>

            {/* ERROR MESSAGE DISPLAY */}
            {errorMessage && (
              <div className="p-4 bg-destructive/10 border border-destructive/20 text-destructive rounded-2xl text-xs font-medium flex items-start gap-2.5 animate-in fade-in duration-200">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <div className="flex-1">{errorMessage}</div>
              </div>
            )}
          </div>

          {/* ROUTE RESULT PANEL */}
          {routeResult && routeResult.success && (
            <div className="mt-6 space-y-4 animate-in fade-in slide-in-from-bottom-3 duration-300">
              <div className="p-4 bg-muted/40 rounded-2xl border border-border space-y-3">
                <div className="flex items-center justify-between pb-3 border-b border-border">
                  <span className="text-xs font-bold text-foreground uppercase tracking-wider flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500" /> Kết Quả Lộ Trình
                  </span>
                  <span className="text-xs font-bold text-primary bg-primary/10 px-2.5 py-1 rounded-full border border-primary/20">
                    Tổng: {routeResult.totalCost} m
                  </span>
                </div>

                {/* SELECTED ROOM SEQUENCE */}
                <div className="space-y-2 pt-1">
                  <p className="text-[11px] text-muted-foreground font-semibold uppercase tracking-wider">
                    Thứ tự tham quan đề xuất:
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-bold px-2.5 py-1 rounded-lg border border-emerald-500/20">
                      {routeResult.startLabel}
                    </span>
                    <ChevronRight className="w-3.5 h-3.5 text-muted-foreground" />
                    {routeResult.segments.map((seg, idx) => (
                      <React.Fragment key={idx}>
                        <span className="text-xs bg-rose-500/15 text-rose-700 dark:text-rose-300 font-bold px-2.5 py-1 rounded-lg border border-rose-500/20">
                          {seg.toLabel}
                        </span>
                        {idx < routeResult.segments.length - 1 && (
                          <ChevronRight className="w-3.5 h-3.5 text-muted-foreground" />
                        )}
                      </React.Fragment>
                    ))}
                  </div>
                </div>

                {/* SEGMENT DETAILS */}
                <div className="space-y-3 pt-3 border-t border-border/60">
                  <p className="text-[11px] text-muted-foreground font-semibold uppercase tracking-wider">
                    Chi tiết từng chặng:
                  </p>
                  <div className="space-y-2">
                    {routeResult.segments.map((seg, idx) => (
                      <div
                        key={idx}
                        className="p-3 bg-background/80 rounded-xl border border-border/70 text-xs flex items-center justify-between"
                      >
                        <div className="flex items-center gap-2 font-semibold text-foreground">
                          <span className="w-5 h-5 rounded-full bg-primary/10 text-primary text-[10px] flex items-center justify-center">
                            {idx + 1}
                          </span>
                          <span>{seg.fromLabel}</span>
                          <ArrowRight className="w-3.5 h-3.5 text-muted-foreground" />
                          <span className="text-rose-600 dark:text-rose-400">{seg.toLabel}</span>
                        </div>
                        <span className="text-muted-foreground font-medium">{seg.cost} m</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* FOOTER LEGEND */}
        <div className="p-4 border-t border-border bg-card/80 backdrop-blur-sm text-center">
          <div className="flex flex-wrap items-center justify-center gap-4 text-[11px] font-medium text-muted-foreground">
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded-full bg-emerald-500 border border-white" /> Xuất phát
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded-full bg-rose-500 border border-white" /> Điểm đến
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-3.5 h-1.5 bg-amber-400 rounded-full" /> Đường đi
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-3.5 h-1.5 border border-dashed border-sky-400" /> Graph Debug
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
