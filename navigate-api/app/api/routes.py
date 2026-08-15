from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel, Field
from typing import List, Dict, Any, Optional

from app.core.graph_loader import GraphLoader
from app.model.graph import Graph
from app.services.queue_service import QueueService
from app.services.candidate_selector import CandidateSelector
from app.services.combination_generator import CombinationGenerator
from app.services.planner_service import PlannerService

router = APIRouter(prefix="/api")

# Singleton graph instance loaded at startup
_graph_instance: Optional[Graph] = None
_queue_service_instance: Optional[QueueService] = None


def get_graph() -> Graph:
    global _graph_instance
    if _graph_instance is None:
        _graph_instance = GraphLoader.load("app/data/graph.json")
    return _graph_instance


def get_queue_service() -> QueueService:
    global _queue_service_instance
    if _queue_service_instance is None:
        _queue_service_instance = QueueService()
    return _queue_service_instance


# Room type labels in Vietnamese for display
ROOM_TYPE_LABELS = {
    "CLINIC": "Phòng khám",
    "ULTRASOUND": "Phòng siêu âm",
    "XRAY": "Phòng X-quang",
    "EMERGENCY": "Phòng cấp cứu",
    "PHARMACY": "Nhà thuốc",
    "PHARMACY_DEPARTMENT": "Khoa dược",
    "RECEPTION": "Quầy lễ tân",
    "BLOOD-COLLECTION": "Phòng lấy máu",
    "ELEVATOR": "Thang máy",
    "STAIR": "Cầu thang bộ",
    "EXIT": "Lối thoát hiểm",
}


class RouteRequest(BaseModel):
    startNodeId: str = Field(..., description="ID của node bắt đầu")
    destinations: List[str] = Field(..., description="Danh sách các loại phòng cần đến")


@router.get("/maps")
def get_maps(graph: Graph = Depends(get_graph)):
    """
    Trả về thông tin tầng, danh sách vị trí bắt đầu và các loại phòng đích.
    """
    floors = [
        {"id": 1, "name": "Tầng 1", "image": "http://localhost:8080/static/tang1.png?v=2", "width": 831, "height": 726},
        {"id": 2, "name": "Tầng 2", "image": "http://localhost:8080/static/tang2.png?v=2", "width": 722, "height": 724},
    ]

    # Vị trí người dùng có thể chọn làm điểm bắt đầu (Phòng, Cổng, Lễ tân, v.v.)
    selectable_locations = []
    for node in graph.nodes.values():
        if node.type in ["ROOM", "RECEPTION", "EMERGENCY", "ENTRANCE", "EXIT"] or node.label or node.room_type:
            display_name = node.label if node.label else (ROOM_TYPE_LABELS.get(node.room_type, node.id))
            selectable_locations.append({
                "id": node.id,
                "label": display_name,
                "floor": node.floor,
                "type": node.type,
                "roomType": node.room_type,
                "x": node.x,
                "y": node.y
            })

    # Sắp xếp theo floor và label
    selectable_locations.sort(key=lambda x: (x["floor"], x["label"]))

    # Danh sách các room_type người dùng có thể chọn làm đích
    available_destinations = []
    for room_type in graph.room_type_index.keys():
        if room_type in ["ELEVATOR", "STAIR", "EXIT"]:
            continue  # không hiển thị thang máy/cầu thang làm phòng cần đi
        nodes = graph.room_type_index[room_type]
        floors_info = sorted(list(set(n.floor for n in nodes)))
        floor_str = f" (Tầng {', '.join(str(f) for f in floors_info)})"
        
        available_destinations.append({
            "code": room_type,
            "label": ROOM_TYPE_LABELS.get(room_type, room_type) + floor_str,
            "count": len(nodes),
            "floors": floors_info
        })

    available_destinations.sort(key=lambda x: x["label"])

    return {
        "floors": floors,
        "locations": selectable_locations,
        "destinations": available_destinations
    }


@router.get("/graph")
def get_full_graph(graph: Graph = Depends(get_graph)):
    """
    Trả về toàn bộ node và edge của graph.
    """
    nodes_data = [
        {
            "id": n.id,
            "building": n.building,
            "floor": n.floor,
            "x": n.x,
            "y": n.y,
            "label": n.label,
            "type": n.type,
            "roomType": n.room_type
        }
        for n in graph.nodes.values()
    ]

    edges_data = []
    seen_edges = set()
    for from_id, edge_list in graph.adjacency.items():
        for edge in edge_list:
            edge_key = tuple(sorted([edge.from_node, edge.to_node]))
            if edge_key not in seen_edges:
                seen_edges.add(edge_key)
                edges_data.append({
                    "id": edge.id,
                    "from": edge.from_node,
                    "to": edge.to_node,
                    "distance": edge.distance,
                    "edgeType": edge.edge_type,
                    "bidirectional": edge.bidirectional
                })

    return {
        "nodes": nodes_data,
        "edges": edges_data
    }


@router.post("/routing")
def calculate_route(
    req: RouteRequest,
    graph: Graph = Depends(get_graph),
    queue_service: QueueService = Depends(get_queue_service)
):
    """
    API tìm đường tối ưu dựa trên routing core hiện tại.
    """
    if req.startNodeId not in graph.nodes:
        raise HTTPException(status_code=400, detail=f"Vị trí bắt đầu '{req.startNodeId}' không tồn tại trong hệ thống.")

    if not req.destinations:
        raise HTTPException(status_code=400, detail="Vui lòng chọn ít nhất một loại phòng làm điểm đến.")

    selector = CandidateSelector(queue_service)
    try:
        candidates = selector.select(graph, req.destinations)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    combinations = CombinationGenerator.generate(candidates)
    if not combinations:
        raise HTTPException(status_code=400, detail="Không thể tạo lộ trình kết hợp cho các phòng đã chọn.")

    result = PlannerService.plan(
        graph=graph,
        current=req.startNodeId,
        combinations=combinations
    )

    if result is None or not result.total_path or result.total_cost == float('inf'):
        raise HTTPException(status_code=404, detail="Không tìm thấy đường đi thích hợp kết nối các điểm đã chọn.")

    # Parse route nodes with complete metadata
    route_nodes = []
    for node_id in result.total_path:
        n = graph.nodes[node_id]
        route_nodes.append({
            "id": n.id,
            "building": n.building,
            "floor": n.floor,
            "x": n.x,
            "y": n.y,
            "label": n.label,
            "type": n.type,
            "roomType": n.room_type
        })

    # Format segments
    segments_data = []
    for seg in result.segments:
        seg_nodes = []
        for node_id in seg.path:
            n = graph.nodes[node_id]
            seg_nodes.append({
                "id": n.id,
                "building": n.building,
                "floor": n.floor,
                "x": n.x,
                "y": n.y,
                "label": n.label,
                "type": n.type,
                "roomType": n.room_type
            })
        segments_data.append({
            "fromRoom": seg.from_room,
            "fromLabel": graph.nodes[seg.from_room].label or seg.from_room,
            "toRoom": seg.to_room,
            "toLabel": graph.nodes[seg.to_room].label or seg.to_room,
            "cost": round(seg.cost, 2),
            "path": seg.path,
            "nodes": seg_nodes
        })

    # Track floor transitions along total_path
    floor_transitions = []
    for i in range(len(result.total_path) - 1):
        n1 = graph.nodes[result.total_path[i]]
        n2 = graph.nodes[result.total_path[i + 1]]
        if n1.floor != n2.floor:
            floor_transitions.append({
                "index": i,
                "fromNode": n1.id,
                "fromFloor": n1.floor,
                "toNode": n2.id,
                "toFloor": n2.floor,
                "type": n1.type if n1.type in ["ELEVATOR", "STAIR"] else n2.type
            })

    touched_floors = sorted(list(set(n["floor"] for n in route_nodes)))

    return {
        "success": True,
        "startNodeId": req.startNodeId,
        "startLabel": graph.nodes[req.startNodeId].label or req.startNodeId,
        "selectedRooms": result.selected_rooms,
        "totalCost": round(result.total_cost, 2),
        "totalPath": result.total_path,
        "nodes": route_nodes,
        "segments": segments_data,
        "touchedFloors": touched_floors,
        "floorTransitions": floor_transitions
    }
