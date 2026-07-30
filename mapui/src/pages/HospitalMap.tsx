import React, { useState, useMemo, useRef, useCallback, useEffect } from "react";
import * as PopoverPrimitive from "@radix-ui/react-popover";
import { Search, MapPin, Navigation, Map as MapIcon, X, ZoomIn, ZoomOut, Maximize, Check, ChevronsUpDown, Building2, Edit3, Copy, Eye } from "lucide-react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import floorplanImg from "@assets/t1_1785397917353.png";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// --------------------------------------------------------
// MAP DATA
// --------------------------------------------------------
const INITIAL_ROOMS = [
  { id: "Phòng khám 100", name: "Phòng khám 100", bbox: [670, 10, 160, 60] as [number,number,number,number] },
  { id: "Phòng hồ sơ 101", name: "Phòng hồ sơ 101", bbox: [670, 90, 160, 60] as [number,number,number,number] },
  { id: "Phòng hồ sơ 102", name: "Phòng hồ sơ 102", bbox: [670, 215, 160, 65] as [number,number,number,number] },
  { id: "Phòng siêu âm 112", name: "Phòng siêu âm 112", bbox: [10, 10, 110, 60] as [number,number,number,number] },
  { id: "Phòng X quang 110-111", name: "Phòng X quang 110-111", bbox: [10, 120, 110, 65] as [number,number,number,number] },
  { id: "Phòng siêu âm 109", name: "Phòng siêu âm 109", bbox: [85, 215, 115, 70] as [number,number,number,number] },
  { id: "Khu vệ sinh-1", name: "Khu vệ sinh-1", bbox: [10, 320, 110, 75] as [number,number,number,number] },
  { id: "Lối thoát hiểm-1", name: "Lối thoát hiểm-1", bbox: [10, 435, 100, 45] as [number,number,number,number] },
  { id: "115 Phòng cấp cứu", name: "115 Phòng cấp cứu", bbox: [10, 540, 110, 60] as [number,number,number,number] },
  { id: "Cầu thang bộ-1", name: "Cầu thang bộ-1", bbox: [10, 620, 110, 55] as [number,number,number,number] },
  { id: "Khoa dược", name: "Khoa dược", bbox: [10, 760, 110, 60] as [number,number,number,number] },
  { id: "Nhà thuốc", name: "Nhà thuốc", bbox: [125, 760, 90, 60] as [number,number,number,number] },
  { id: "Khu vực kỹ thuật-2", name: "Khu vực kỹ thuật-2", bbox: [670, 345, 150, 65] as [number,number,number,number] },
  { id: "Lối thoát hiểm-2", name: "Lối thoát hiểm-2", bbox: [660, 435, 110, 45] as [number,number,number,number] },
  { id: "Nhà vệ sinh-2", name: "Nhà vệ sinh-2", bbox: [840, 435, 110, 80] as [number,number,number,number] },
  { id: "Thang máy-1", name: "Thang máy-1", bbox: [750, 545, 140, 60] as [number,number,number,number] },
  { id: "Cầu thang bộ-2", name: "Cầu thang bộ-2", bbox: [670, 625, 140, 55] as [number,number,number,number] },
  { id: "Quầy lễ tân", name: "Quầy lễ tân", bbox: [610, 740, 80, 80] as [number,number,number,number] },
  { id: "Khu vực kỹ thuật-1", name: "Khu vực kỹ thuật-1", bbox: [700, 760, 150, 60] as [number,number,number,number] },
  { id: "Sảnh chờ-1", name: "Sảnh chờ-1", bbox: [380, 10, 120, 60] as [number,number,number,number] },
  { id: "Khu vực ghế ngồi (trái)", name: "Khu vực ghế ngồi (trái)", bbox: [240, 10, 110, 80] as [number,number,number,number] },
  { id: "Khu vực ghế ngồi (phải)", name: "Khu vực ghế ngồi (phải)", bbox: [510, 10, 110, 80] as [number,number,number,number] },
  { id: "Quầy thu ngân", name: "Quầy thu ngân", bbox: [240, 165, 360, 70] as [number,number,number,number] },
  { id: "Phòng siêu âm 108", name: "Phòng siêu âm 108", bbox: [245, 250, 170, 90] as [number,number,number,number] },
  { id: "Phòng khám 103", name: "Phòng khám 103", bbox: [420, 250, 180, 90] as [number,number,number,number] },
  { id: "Phòng siêu âm 107", name: "Phòng siêu âm 107", bbox: [245, 350, 170, 90] as [number,number,number,number] },
  { id: "Phòng khám 104", name: "Phòng khám 104", bbox: [420, 350, 180, 90] as [number,number,number,number] },
  { id: "Phòng khám 106", name: "Phòng khám 106", bbox: [245, 450, 170, 90] as [number,number,number,number] },
  { id: "Phòng khám 105", name: "Phòng khám 105", bbox: [420, 450, 180, 90] as [number,number,number,number] },
  { id: "Thang máy-3", name: "Thang máy-3", bbox: [245, 550, 100, 70] as [number,number,number,number] },
  { id: "Thang máy-2", name: "Thang máy-2", bbox: [355, 550, 100, 70] as [number,number,number,number] },
  { id: "Quầy thông tin", name: "Quầy thông tin", bbox: [460, 550, 120, 70] as [number,number,number,number] },
  { id: "Khu vực ghế ngồi (dưới)", name: "Khu vực ghế ngồi (dưới)", bbox: [245, 700, 340, 75] as [number,number,number,number] },
  { id: "Sảnh chính-2", name: "Sảnh chính-2", bbox: [310, 800, 270, 55] as [number,number,number,number] },
];

const INITIAL_NODES: Record<string, {x: number, y: number}> = {
  A1:  {x: 220, y: 50},  A2:  {x: 220, y: 115}, A3:  {x: 220, y: 168},
  A4:  {x: 430, y: 168}, A5:  {x: 640, y: 168},  A6:  {x: 640, y: 240},
  A7:  {x: 640, y: 295}, A8:  {x: 640, y: 340},  A9:  {x: 640, y: 395},
  A10: {x: 640, y: 445}, A11: {x: 640, y: 490},  A12: {x: 640, y: 540},
  A13: {x: 640, y: 575}, A14: {x: 640, y: 655},  A15: {x: 580, y: 605},
  A16: {x: 555, y: 655}, A17: {x: 510, y: 655},  A18: {x: 430, y: 655},
  A19: {x: 295, y: 655}, A20: {x: 590, y: 800},  A21: {x: 220, y: 800},
  A22: {x: 220, y: 760}, A23: {x: 220, y: 720},  A24: {x: 220, y: 675},
  A25: {x: 220, y: 645}, A26: {x: 220, y: 610},  A27: {x: 220, y: 575},
  A28: {x: 220, y: 540}, A29: {x: 220, y: 490},  A30: {x: 220, y: 445},
  A31: {x: 220, y: 395}, A32: {x: 220, y: 340},  A33: {x: 220, y: 295},
  A34: {x: 220, y: 240}, A35: {x: 175, y: 115},  A36: {x: 175, y: 65},
};

const EDGES: [string, string][] = [
  ["A1","A36"],["A36","A35"],["A35","A2"],["A1","A2"],
  ["A2","A3"],["A3","A4"],["A4","A5"],
  ["A3","A34"],["A34","A33"],["A33","A32"],["A32","A31"],
  ["A31","A30"],["A30","A29"],["A29","A28"],["A28","A27"],
  ["A27","A26"],["A26","A25"],["A25","A24"],["A24","A23"],
  ["A23","A22"],["A22","A21"],
  ["A5","A6"],["A6","A7"],["A7","A8"],["A8","A9"],
  ["A9","A10"],["A10","A11"],["A11","A12"],["A12","A13"],["A13","A14"],
  ["A14","A15"],["A15","A16"],["A16","A17"],["A18","A19"],
  ["A19","A25"],["A18","A16"],
  ["A17","A20"],["A21","A20"],
];

const ROOM_NODES: Record<string, string[]> = {
  "Phòng siêu âm 112":       ["A36"],
  "Phòng X quang 110-111":   ["A2"],
  "Phòng siêu âm 109":       ["A34"],
  "Khu vệ sinh-1":           ["A31"],
  "Lối thoát hiểm-1":        ["A29"],
  "115 Phòng cấp cứu":       ["A26"],
  "Cầu thang bộ-1":          ["A24"],
  "Khoa dược":               [],
  "Nhà thuốc":               ["A22"],
  "Khu vực ghế ngồi (trái)": ["A35"],
  "Sảnh chờ-1":              ["A4"],
  "Khu vực ghế ngồi (phải)": ["A5"],
  "Phòng khám 100":          ["A5"],
  "Phòng hồ sơ 101":         ["A5","A6"],
  "Quầy thu ngân":           ["A34","A4","A5","A6"],
  "Phòng hồ sơ 102":         ["A7"],
  "Phòng siêu âm 108":       ["A32"],
  "Phòng khám 103":          ["A7","A8"],
  "Khu vực kỹ thuật-2":      ["A9"],
  "Phòng siêu âm 107":       ["A30"],
  "Phòng khám 104":          ["A10"],
  "Lối thoát hiểm-2":        ["A11"],
  "Nhà vệ sinh-2":           ["A11"],
  "Phòng khám 106":          ["A28"],
  "Phòng khám 105":          ["A12"],
  "Thang máy-1":             ["A13"],
  "Thang máy-3":             ["A27"],
  "Thang máy-2":             ["A18"],
  "Quầy thông tin":          ["A13"],
  "Cầu thang bộ-2":          ["A14","A17"],
  "Khu vực ghế ngồi (dưới)": ["A19","A23"],
  "Quầy lễ tân":             ["A20"],
  "Khu vực kỹ thuật-1":      ["A20"],
  "Sảnh chính-2":            ["A20","A21"],
};

// --------------------------------------------------------
// DIJKSTRA
// --------------------------------------------------------
function calculateShortestPath(
  startRoom: string, endRoom: string,
  rooms: typeof INITIAL_ROOMS,
  nodes: typeof INITIAL_NODES
) {
  if (!startRoom || !endRoom || startRoom === endRoom)
    return { path: [], distance: 0, error: null };

  const graph: Record<string, Record<string, number>> = {};
  const addEdge = (u: string, v: string, w: number) => {
    if (!graph[u]) graph[u] = {};
    if (!graph[v]) graph[v] = {};
    graph[u][v] = w; graph[v][u] = w;
  };

  EDGES.forEach(([u, v]) => {
    if (nodes[u] && nodes[v])
      addEdge(u, v, Math.hypot(nodes[u].x - nodes[v].x, nodes[u].y - nodes[v].y));
  });

  Object.entries(ROOM_NODES).forEach(([roomId, nodeIds]) => {
    const room = rooms.find(r => r.id === roomId);
    if (!room) return;
    const cx = room.bbox[0] + room.bbox[2] / 2;
    const cy = room.bbox[1] + room.bbox[3] / 2;
    nodeIds.forEach(nodeId => {
      if (nodes[nodeId])
        addEdge(roomId, nodeId, Math.hypot(cx - nodes[nodeId].x, cy - nodes[nodeId].y) * 0.5);
    });
  });

  const distances: Record<string, number> = {};
  const previous: Record<string, string | null> = {};
  const unvisited = new Set<string>();
  Object.keys(graph).forEach(n => { distances[n] = Infinity; previous[n] = null; unvisited.add(n); });

  if (!graph[startRoom] || !graph[endRoom])
    return { path: [], distance: 0, error: "Không tìm thấy đường đi cho phòng này." };

  distances[startRoom] = 0;
  while (unvisited.size > 0) {
    let curr: string | null = null, minD = Infinity;
    for (const n of unvisited) if (distances[n] < minD) { minD = distances[n]; curr = n; }
    if (curr === null || curr === endRoom) break;
    unvisited.delete(curr);
    for (const nb in graph[curr]) {
      const alt = distances[curr] + graph[curr][nb];
      if (alt < distances[nb]) { distances[nb] = alt; previous[nb] = curr; }
    }
  }

  if (distances[endRoom] === Infinity)
    return { path: [], distance: 0, error: "Không tìm thấy đường đi." };

  const path: string[] = [];
  let cur: string | null = endRoom;
  while (cur !== null) { path.unshift(cur); cur = previous[cur]; }
  return { path, distance: distances[endRoom], error: null };
}

// --------------------------------------------------------
// COMBOBOX
// --------------------------------------------------------
function Combobox({ value, onChange, options, placeholder }: {
  value: string; onChange: (v: string) => void; options: string[]; placeholder: string;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const filtered = useMemo(() =>
    options.filter(o => o.toLowerCase().includes(search.toLowerCase())), [options, search]);

  return (
    <PopoverPrimitive.Root open={open} onOpenChange={setOpen}>
      <PopoverPrimitive.Trigger asChild>
        <button className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm hover:bg-accent/50 transition-colors">
          <span className="truncate">{value || placeholder}</span>
          <ChevronsUpDown className="h-4 w-4 shrink-0 opacity-50" />
        </button>
      </PopoverPrimitive.Trigger>
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content sideOffset={4} className="z-50 w-[var(--radix-popover-trigger-width)] rounded-md border bg-popover text-popover-foreground shadow-md outline-none">
          <div className="flex flex-col">
            <div className="flex items-center border-b px-3">
              <Search className="mr-2 h-4 w-4 shrink-0 opacity-50" />
              <input className="flex h-10 w-full rounded-md bg-transparent py-3 text-sm outline-none placeholder:text-muted-foreground"
                placeholder="Tìm kiếm..." value={search} onChange={e => setSearch(e.target.value)} />
            </div>
            <div className="max-h-[300px] overflow-y-auto p-1">
              {filtered.length === 0 && <div className="py-6 text-center text-sm">Không tìm thấy phòng.</div>}
              {filtered.map(opt => (
                <div key={opt} className="relative flex cursor-default select-none items-center rounded-sm px-2 py-2 text-sm hover:bg-accent hover:text-accent-foreground"
                  onClick={() => { onChange(opt); setOpen(false); setSearch(""); }}>
                  <Check className={cn("mr-2 h-4 w-4", value === opt ? "opacity-100 text-primary" : "opacity-0")} />
                  {opt}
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
  // Navigation state
  const [startRoom, setStartRoom] = useState("");
  const [endRoom, setEndRoom] = useState("");
  const [computedPath, setComputedPath] = useState<{path: string[], distance: number, error: string | null} | null>(null);

  // Pan/zoom state
  const [transform, setTransform] = useState({ x: 0, y: 0, scale: 1 });
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  // Edit mode state
  const [editMode, setEditMode] = useState(false);
  const [floorOpacity, setFloorOpacity] = useState(0.15);
  const [rooms, setRooms] = useState(() => {
    try {
      const saved = localStorage.getItem('hmap-rooms');
      if (saved) return JSON.parse(saved);
    } catch {}
    return INITIAL_ROOMS.map(r => ({ ...r, bbox: [...r.bbox] as [number,number,number,number] }));
  });
  const [nodes, setNodes] = useState<Record<string, {x: number, y: number}>>(() => {
    try {
      const saved = localStorage.getItem('hmap-nodes');
      if (saved) return JSON.parse(saved);
    } catch {}
    return { ...INITIAL_NODES };
  });
  const [copied, setCopied] = useState(false);

  // Persist to localStorage on change
  useEffect(() => {
    localStorage.setItem('hmap-rooms', JSON.stringify(rooms));
  }, [rooms]);
  useEffect(() => {
    localStorage.setItem('hmap-nodes', JSON.stringify(nodes));
  }, [nodes]);

  // Drag state for edit mode
  const dragRef = useRef<{
    type: 'room' | 'node' | 'room-resize';
    id: string;
    startSvgX: number; startSvgY: number;
    origX: number; origY: number;
    origW?: number; origH?: number;
  } | null>(null);

  const allRoomNames = useMemo(() => rooms.map(r => r.name).sort((a, b) => a.localeCompare(b, 'vi')), [rooms]);

  // Convert client coords to SVG coords
  const clientToSvg = useCallback((clientX: number, clientY: number) => {
    if (!svgRef.current) return { x: 0, y: 0 };
    const pt = svgRef.current.createSVGPoint();
    pt.x = clientX; pt.y = clientY;
    const svgP = pt.matrixTransform(svgRef.current.getScreenCTM()!.inverse());
    return { x: svgP.x, y: svgP.y };
  }, []);

  // Use window-level listeners so drag never breaks when cursor leaves SVG
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (!dragRef.current) return;
      const svgPos = clientToSvg(e.clientX, e.clientY);
      const dx = svgPos.x - dragRef.current.startSvgX;
      const dy = svgPos.y - dragRef.current.startSvgY;
      const { type, id, origX, origY, origW, origH } = dragRef.current;
      if (type === 'room') {
        setRooms(prev => prev.map(r => r.id === id
          ? { ...r, bbox: [Math.round(origX + dx), Math.round(origY + dy), r.bbox[2], r.bbox[3]] as [number,number,number,number] }
          : r));
      } else if (type === 'room-resize') {
        setRooms(prev => prev.map(r => r.id === id
          ? { ...r, bbox: [r.bbox[0], r.bbox[1], Math.max(20, Math.round(origW! + dx)), Math.max(20, Math.round(origH! + dy))] as [number,number,number,number] }
          : r));
      } else if (type === 'node') {
        setNodes(prev => ({ ...prev, [id]: { x: Math.round(origX + dx), y: Math.round(origY + dy) } }));
      }
    };
    const onUp = () => { dragRef.current = null; };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => { window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp); };
  }, [clientToSvg]);

  const handleRoomPointerDown = useCallback((e: React.PointerEvent, roomId: string) => {
    if (!editMode) return;
    e.stopPropagation(); e.preventDefault();
    const svgPos = clientToSvg(e.clientX, e.clientY);
    const room = rooms.find(r => r.id === roomId)!;
    dragRef.current = { type: 'room', id: roomId, startSvgX: svgPos.x, startSvgY: svgPos.y, origX: room.bbox[0], origY: room.bbox[1] };
  }, [editMode, rooms, clientToSvg]);

  const handleResizePointerDown = useCallback((e: React.PointerEvent, roomId: string) => {
    if (!editMode) return;
    e.stopPropagation(); e.preventDefault();
    const svgPos = clientToSvg(e.clientX, e.clientY);
    const room = rooms.find(r => r.id === roomId)!;
    dragRef.current = { type: 'room-resize', id: roomId, startSvgX: svgPos.x, startSvgY: svgPos.y, origX: room.bbox[0], origY: room.bbox[1], origW: room.bbox[2], origH: room.bbox[3] };
  }, [editMode, rooms, clientToSvg]);

  const handleNodePointerDown = useCallback((e: React.PointerEvent, nodeId: string) => {
    if (!editMode) return;
    e.stopPropagation(); e.preventDefault();
    const svgPos = clientToSvg(e.clientX, e.clientY);
    const node = nodes[nodeId];
    dragRef.current = { type: 'node', id: nodeId, startSvgX: svgPos.x, startSvgY: svgPos.y, origX: node.x, origY: node.y };
  }, [editMode, nodes, clientToSvg]);

  // Copy JSON to clipboard
  const handleCopyJson = useCallback(() => {
    const roomsJson = rooms.map(r => `  { id: "${r.id}", name: "${r.name}", bbox: [${r.bbox.join(', ')}] }`).join(',\n');
    const nodesJson = Object.entries(nodes).map(([k, v]) => `  ${k}: {x: ${v.x}, y: ${v.y}}`).join(',\n');
    const output = `const ROOMS = [\n${roomsJson}\n];\n\nconst NODES = {\n${nodesJson}\n};`;
    navigator.clipboard.writeText(output).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }, [rooms, nodes]);

  const handleReset = useCallback(() => {
    if (!confirm('Đặt lại về dữ liệu gốc?')) return;
    localStorage.removeItem('hmap-rooms');
    localStorage.removeItem('hmap-nodes');
    setRooms(INITIAL_ROOMS.map(r => ({ ...r, bbox: [...r.bbox] as [number,number,number,number] })));
    setNodes({ ...INITIAL_NODES });
  }, []);

  // Pan events (only when not in edit mode)
  const handlePanPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (editMode) return;
    setIsPanning(true);
    e.currentTarget.setPointerCapture(e.pointerId);
    setPanStart({ x: e.clientX - transform.x, y: e.clientY - transform.y });
  };
  const handlePanPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (editMode || !isPanning) return;
    setTransform(prev => ({ ...prev, x: e.clientX - panStart.x, y: e.clientY - panStart.y }));
  };
  const handlePanPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    setIsPanning(false);
    e.currentTarget.releasePointerCapture(e.pointerId);
  };
  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const newScale = Math.min(Math.max(0.3, transform.scale * (1 + -e.deltaY * 0.002)), 4);
    if (containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      const mx = e.clientX - rect.left, my = e.clientY - rect.top;
      const dx = (mx - transform.x) * (newScale / transform.scale - 1);
      const dy = (my - transform.y) * (newScale / transform.scale - 1);
      setTransform(t => ({ x: t.x - dx, y: t.y - dy, scale: newScale }));
    }
  };

  const handleFindRoute = () => {
    if (startRoom && endRoom)
      setComputedPath(calculateShortestPath(startRoom, endRoom, rooms, nodes));
  };
  const handleClear = () => {
    setStartRoom(""); setEndRoom(""); setComputedPath(null);
    setTransform({ x: 0, y: 0, scale: 1 });
  };

  const shortestPath = computedPath?.path || [];

  // Sảnh chờ-1 special stub
  const s1U = shortestPath.indexOf("Sảnh chờ-1");
  const s1V = shortestPath.indexOf("A4");
  const s1Path = s1U !== -1 && s1V !== -1 && Math.abs(s1U - s1V) === 1;

  return (
    <div className="h-[100dvh] w-full flex flex-col md:flex-row overflow-hidden bg-background font-sans text-foreground">

      {/* LEFT PANEL: SVG MAP */}
      <div
        className={cn("flex-1 relative overflow-hidden bg-[#fafafa] dark:bg-[#0a0a0a]", !editMode && "cursor-grab active:cursor-grabbing")}
        ref={containerRef}
        onPointerDown={handlePanPointerDown}
        onPointerMove={handlePanPointerMove}
        onPointerUp={handlePanPointerUp}
        onPointerLeave={handlePanPointerUp}
        onWheel={handleWheel}
        style={{ touchAction: 'none' }}
      >
        <div className="w-full h-full origin-top-left will-change-transform"
          style={{ transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.scale})` }}>
          <svg ref={svgRef} viewBox="0 0 1000 870" width="1000" height="870" className="max-w-none block">
            <image href={floorplanImg} width="1000" height="870" opacity={floorOpacity} className="pointer-events-none" />

            {/* Corridor edges */}
            <g>
              {EDGES.map(([u, v]) => {
                const pu = shortestPath.indexOf(u), pv = shortestPath.indexOf(v);
                const isPath = pu !== -1 && pv !== -1 && Math.abs(pu - pv) === 1;
                const au = isPath && pu > pv ? v : u, av = isPath && pu > pv ? u : v;
                return (
                  <line key={`${u}-${v}`}
                    x1={nodes[au]?.x} y1={nodes[au]?.y} x2={nodes[av]?.x} y2={nodes[av]?.y}
                    stroke={isPath ? "#facc15" : "#22c55e"} strokeWidth={isPath ? 5 : 4}
                    strokeDasharray={isPath ? "10" : "none"}
                    className={cn(isPath ? "path-pulse" : "opacity-30")} strokeLinecap="round" />
                );
              })}
            </g>

            {/* Sảnh chờ-1 stub */}
            <line x1={nodes.A4?.x} y1={70} x2={nodes.A4?.x} y2={nodes.A4?.y}
              stroke={s1Path ? "#facc15" : "#22c55e"} strokeWidth={s1Path ? 5 : 4}
              strokeDasharray={s1Path ? "10" : "none"}
              className={cn(s1Path ? "path-pulse" : "opacity-30")} strokeLinecap="round" />

            {/* Room-to-node connections */}
            <g>
              {Object.entries(ROOM_NODES).flatMap(([roomId, nodeIds]) =>
                nodeIds.map(nodeId => {
                  if (roomId === "Sảnh chờ-1" && nodeId === "A4") return null;
                  const room = rooms.find(r => r.id === roomId);
                  if (!room || !nodes[nodeId]) return null;
                  const cx = room.bbox[0] + room.bbox[2] / 2, cy = room.bbox[1] + room.bbox[3] / 2;
                  const pr = shortestPath.indexOf(roomId), pn = shortestPath.indexOf(nodeId);
                  const isPath = pr !== -1 && pn !== -1 && Math.abs(pr - pn) === 1;
                  const rev = isPath && pr > pn;
                  return (
                    <line key={`${roomId}-${nodeId}`}
                      x1={rev ? nodes[nodeId].x : cx} y1={rev ? nodes[nodeId].y : cy}
                      x2={rev ? cx : nodes[nodeId].x} y2={rev ? cy : nodes[nodeId].y}
                      stroke={isPath ? "#facc15" : "#22c55e"} strokeWidth={isPath ? 5 : 2}
                      strokeDasharray={isPath ? "10" : "none"}
                      className={cn(isPath ? "path-pulse" : "opacity-20")} strokeLinecap="round" />
                  );
                })
              )}
            </g>

            {/* Rooms */}
            <g>
              {rooms.map(({ id, name, bbox: [x, y, w, h] }) => {
                const isStart = startRoom === id, isEnd = endRoom === id;
                const isInPath = shortestPath.includes(id);
                return (
                  <g key={id} style={editMode ? { cursor: 'move' } : {}}>
                    <rect x={x} y={y} width={w} height={h} rx={6}
                      className={cn("stroke-border transition-colors duration-300",
                        isStart ? "fill-primary/20 stroke-primary/50" :
                        isEnd ? "fill-destructive/20 stroke-destructive/50" :
                        isInPath ? "fill-yellow-500/10 stroke-yellow-500/50" :
                        "fill-card/90 hover:fill-accent"
                      )}
                      onPointerDown={editMode ? e => handleRoomPointerDown(e, id) : undefined}
                    />
                    <text x={x + w/2} y={y + h/2} textAnchor="middle" dominantBaseline="middle"
                      className={cn("text-[10px] pointer-events-none",
                        (isStart || isEnd) ? "fill-foreground font-bold" : "fill-foreground/80 font-medium"
                      )}>
                      {name}
                    </text>
                    {/* Resize handle (bottom-right corner) */}
                    {editMode && (
                      <rect x={x + w - 8} y={y + h - 8} width={10} height={10} rx={2}
                        fill="#3b82f6" opacity={0.8} style={{ cursor: 'se-resize' }}
                        onPointerDown={e => handleResizePointerDown(e, id)} />
                    )}
                  </g>
                );
              })}
            </g>

            {/* Nodes */}
            <g>
              {Object.entries(nodes).map(([id, pos]) => {
                const isPath = shortestPath.includes(id);
                return (
                  <g key={id} className="group">
                    <circle cx={pos.x} cy={pos.y} r={editMode ? 7 : (isPath ? 5 : 3)}
                      fill={isPath ? "#facc15" : (editMode ? "#f97316" : "white")}
                      stroke={isPath ? "#ca8a04" : (editMode ? "#ea580c" : "#22c55e")}
                      strokeWidth={1.5} className="transition-all"
                      style={editMode ? { cursor: 'move' } : {}}
                      onPointerDown={editMode ? e => handleNodePointerDown(e, id) : undefined}
                    />
                    <text x={pos.x} y={pos.y - 10} fontSize="9" textAnchor="middle"
                      className={cn("fill-foreground font-bold pointer-events-none", editMode ? "opacity-100" : "opacity-0 group-hover:opacity-100")}>
                      {id}
                    </text>
                  </g>
                );
              })}
            </g>

            {/* Start/End markers */}
            {computedPath && [
              { room: startRoom, cls: "fill-primary/20", dot: "fill-primary" },
              { room: endRoom,   cls: "fill-destructive/20", dot: "fill-destructive" },
            ].map(({ room, cls, dot }) => {
              const r = rooms.find(r => r.id === room);
              if (!r) return null;
              const cx = r.bbox[0] + r.bbox[2]/2, cy = r.bbox[1] + r.bbox[3]/2;
              return (
                <g key={room}>
                  <circle cx={cx} cy={cy} r={28} className={cn(cls, "animate-pulse pointer-events-none")} />
                  <circle cx={cx} cy={cy} r={6} className={cn(dot, "pointer-events-none")} />
                  <circle cx={cx} cy={cy} r={2} className="fill-white pointer-events-none" />
                </g>
              );
            })}
          </svg>
        </div>

        {/* Map controls */}
        <div className="absolute top-4 right-4 flex flex-col gap-1 bg-card/90 backdrop-blur-sm p-1 rounded-lg shadow-sm border border-border z-10">
          <button onClick={() => setTransform(t => ({...t, scale: t.scale * 1.2}))} className="p-2 hover:bg-accent rounded-md text-foreground transition-colors" title="Phóng to"><ZoomIn className="w-5 h-5" /></button>
          <button onClick={() => setTransform(t => ({...t, scale: t.scale / 1.2}))} className="p-2 hover:bg-accent rounded-md text-foreground transition-colors" title="Thu nhỏ"><ZoomOut className="w-5 h-5" /></button>
          <div className="h-px w-full bg-border my-1" />
          <button onClick={() => setTransform({ x: 0, y: 0, scale: 1 })} className="p-2 hover:bg-accent rounded-md text-foreground transition-colors" title="Khôi phục"><Maximize className="w-5 h-5" /></button>
        </div>

        {/* Edit mode toolbar */}
        {editMode && (
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2 bg-card/95 backdrop-blur-sm px-4 py-2 rounded-full shadow-lg border border-border z-10">
            <span className="text-xs text-muted-foreground mr-1">Nền:</span>
            <input type="range" min={0.05} max={1} step={0.05} value={floorOpacity}
              onChange={e => setFloorOpacity(Number(e.target.value))} className="w-24 accent-primary" />
            <div className="w-px h-5 bg-border mx-1" />
            <button onClick={handleCopyJson}
              className={cn("flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full font-medium transition-colors",
                copied ? "bg-green-500 text-white" : "bg-primary text-primary-foreground hover:bg-primary/90")}>
              <Copy className="w-3.5 h-3.5" />
              {copied ? "Đã copy!" : "Copy JSON"}
            </button>
            <button onClick={handleReset}
              className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full font-medium border border-border bg-background text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors">
              <X className="w-3.5 h-3.5" /> Reset
            </button>
          </div>
        )}
      </div>

      {/* RIGHT PANEL */}
      <div className="h-[50dvh] md:h-[100dvh] w-full md:w-[420px] bg-card border-t md:border-t-0 md:border-l border-border flex flex-col z-20 shadow-2xl md:shadow-[-4px_0_24px_rgba(0,0,0,0.05)] shrink-0">

        {/* Header */}
        <div className="p-6 border-b border-border bg-card">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-primary/10 p-2.5 rounded-xl border border-primary/20">
                <MapIcon className="w-6 h-6 text-primary" />
              </div>
              <div>
                <h1 className="text-xl font-bold tracking-tight text-foreground">Bản đồ Bệnh viện</h1>
                <p className="text-sm text-muted-foreground mt-0.5">Tìm đường đi giữa các phòng</p>
              </div>
            </div>
            {/* Edit mode toggle */}
            <button
              onClick={() => setEditMode(e => !e)}
              className={cn("flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full border font-medium transition-colors",
                editMode
                  ? "bg-orange-500 text-white border-orange-500"
                  : "bg-background text-muted-foreground border-border hover:bg-accent"
              )}
              title="Chế độ chỉnh sửa"
            >
              {editMode ? <Eye className="w-3.5 h-3.5" /> : <Edit3 className="w-3.5 h-3.5" />}
              {editMode ? "Xem" : "Sửa"}
            </button>
          </div>
          {editMode && (
            <div className="mt-3 p-3 bg-orange-50 dark:bg-orange-950/30 rounded-lg border border-orange-200 dark:border-orange-800 text-xs text-orange-700 dark:text-orange-400 space-y-1">
              <p className="font-semibold">Chế độ chỉnh sửa đang bật</p>
              <p>• <b>Kéo phòng</b> (hình chữ nhật) để di chuyển</p>
              <p>• <b>Kéo góc xanh</b> (góc dưới phải) để resize</p>
              <p>• <b>Kéo node cam</b> để di chuyển</p>
              <p>• Nhấn <b>Copy JSON</b> ở dưới màn hình để lưu</p>
            </div>
          )}
        </div>

        {/* Form */}
        <div className="p-6 flex-1 overflow-y-auto">
          <div className="space-y-5">
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground flex items-center gap-2">
                <MapPin className="w-4 h-4 text-primary" /> Điểm bắt đầu
              </label>
              <Combobox options={allRoomNames} value={startRoom} onChange={v => { setStartRoom(v); setComputedPath(null); }} placeholder="Chọn phòng..." />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground flex items-center gap-2">
                <Navigation className="w-4 h-4 text-destructive" /> Điểm kết thúc
              </label>
              <Combobox options={allRoomNames} value={endRoom} onChange={v => { setEndRoom(v); setComputedPath(null); }} placeholder="Chọn phòng..." />
            </div>
            <div className="pt-2 flex gap-3">
              <button className="flex-1 bg-primary text-primary-foreground h-11 rounded-md font-medium hover:bg-primary/90 flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
                onClick={handleFindRoute} disabled={!startRoom || !endRoom}>
                <Search className="w-4 h-4" /> Tìm đường
              </button>
              <button className="w-11 h-11 border border-input bg-background flex items-center justify-center rounded-md hover:bg-accent transition-colors text-muted-foreground"
                onClick={handleClear} title="Xóa">
                <X className="w-4 h-4" />
              </button>
            </div>

            {computedPath?.error && (
              <div className="p-4 mt-6 bg-destructive/10 border border-destructive/20 text-destructive rounded-lg text-sm font-medium flex items-center gap-2">
                <X className="w-4 h-4 shrink-0" />{computedPath.error}
              </div>
            )}

            {computedPath && computedPath.path.length > 0 && (
              <div className="mt-8 space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
                <h3 className="font-semibold text-foreground flex items-center gap-2 border-b border-border pb-3">
                  <Navigation className="w-4 h-4 text-primary" /> Lộ trình
                </h3>
                <div className="bg-muted/40 rounded-xl p-5 border border-border/50">
                  <div className="text-sm font-medium text-foreground mb-6 bg-background px-3 py-2 rounded-md border border-border inline-flex items-center gap-2 shadow-sm">
                    Khoảng cách ước tính: <span className="text-primary font-bold">{(computedPath.distance * 0.1).toFixed(0)} mét</span>
                  </div>
                  <div className="relative border-l-2 border-border/70 ml-3 pl-6 space-y-7 py-2">
                    {computedPath.path.map((step, idx) => {
                      const isRoom = rooms.some(r => r.id === step);
                      const isStart = idx === 0, isEnd = idx === computedPath.path.length - 1;
                      return (
                        <div key={`${step}-${idx}`} className="relative">
                          <div className={cn("absolute -left-[35px] top-1/2 -translate-y-1/2 w-6 h-6 rounded-full flex items-center justify-center shadow-sm border-2 border-card",
                            isStart ? "bg-primary text-primary-foreground" : isEnd ? "bg-destructive text-destructive-foreground" : "bg-yellow-400 text-yellow-900")}>
                            {isStart || isEnd ? <Building2 className="w-3 h-3" /> : <div className="w-1.5 h-1.5 rounded-full bg-yellow-900" />}
                          </div>
                          <div className={cn("text-sm", isRoom ? "font-bold text-foreground" : "text-muted-foreground")}>{step}</div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Legend */}
        <div className="p-4 border-t border-border bg-card">
          <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-muted-foreground justify-center">
            <div className="flex items-center gap-2"><div className="w-4 h-1.5 bg-[#22c55e] rounded-full opacity-50" /> Hành lang</div>
            <div className="flex items-center gap-2"><div className="w-4 h-1.5 bg-[#facc15] rounded-full" /> Đường đi</div>
            <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full border-[1.5px] border-[#22c55e] bg-white" /> Node</div>
          </div>
        </div>
      </div>
    </div>
  );
}
