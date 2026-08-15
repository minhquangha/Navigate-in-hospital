import heapq
from math import inf

from app.model.graph import Graph
from app.model.path_result import PathResult


class Dijkstra:

    @staticmethod
    def shortest_path(graph: Graph, start: str, end: str) -> PathResult:
        """
        Tìm đường đi ngắn nhất giữa 2 node bằng thuật toán Dijkstra.
        Nếu start và end thuộc 2 tầng khác nhau, sử dụng logic multi-floor routing
        để đánh giá tất cả các cặp điểm chuyển tầng (ELEVATOR, STAIR).
        """
        # Kiểm tra node tồn tại
        if start not in graph.nodes:
            raise ValueError(f"Start node '{start}' không tồn tại.")

        if end not in graph.nodes:
            raise ValueError(f"End node '{end}' không tồn tại.")

        start_node = graph.nodes[start]
        end_node = graph.nodes[end]

        if start_node.floor != end_node.floor:
            return Dijkstra._multi_floor_shortest_path(graph, start, end)

        return Dijkstra._single_floor_shortest_path(graph, start, end)

    @staticmethod
    def _single_floor_shortest_path(graph: Graph, start: str, end: str) -> PathResult:
        distance = {node_id: inf for node_id in graph.nodes}
        previous: dict[str, str] = {}
        visited: set[str] = set()

        distance[start] = 0

        priority_queue: list[tuple[float, str]] = []
        heapq.heappush(priority_queue, (0, start))

        while priority_queue:
            current_cost, current = heapq.heappop(priority_queue)

            if current in visited:
                continue

            visited.add(current)

            if current == end:
                break

            for edge in graph.adjacency.get(current, []):
                neighbor = edge.to_node

                if neighbor in visited:
                    continue

                new_cost = current_cost + edge.cost

                if new_cost < distance[neighbor]:
                    distance[neighbor] = new_cost
                    previous[neighbor] = current
                    heapq.heappush(priority_queue, (new_cost, neighbor))

        if distance[end] == inf:
            return PathResult(path=[], total_cost=inf)

        path = []
        current = end
        while current != start:
            path.append(current)
            current = previous[current]

        path.append(start)
        path.reverse()

        return PathResult(path=path, total_cost=distance[end])

    @staticmethod
    def _multi_floor_shortest_path(graph: Graph, start: str, end: str) -> PathResult:
        start_node = graph.nodes[start]
        end_node = graph.nodes[end]

        # 1. Tìm tất cả các cặp chuyển tầng hợp lệ (T1 ở start_floor, T2 ở end_floor)
        transfer_pairs = []
        seen_pairs = set()

        for from_id, edges in graph.adjacency.items():
            n1 = graph.nodes.get(from_id)
            if not n1 or n1.floor != start_node.floor:
                continue

            for edge in edges:
                n2 = graph.nodes.get(edge.to_node)
                if not n2 or n2.floor != end_node.floor:
                    continue

                is_transfer = (
                    n1.type in ["ELEVATOR", "STAIR"] or
                    n2.type in ["ELEVATOR", "STAIR"] or
                    edge.edge_type in ["ELEVATOR", "STAIR"]
                )

                same_type = (
                    n1.type == n2.type or
                    n1.room_type == n2.room_type or
                    edge.edge_type in [n1.type, n2.type]
                )

                if is_transfer and same_type:
                    pair_key = (n1.id, n2.id)
                    if pair_key not in seen_pairs:
                        seen_pairs.add(pair_key)
                        transfer_pairs.append((n1, n2, edge))

        if not transfer_pairs:
            return Dijkstra._single_floor_shortest_path(graph, start, end)

        best_result = None
        best_eval_cost = inf

        # Trọng số chi phí leo thang bộ so với đi thang máy
        STAIR_WEIGHT = 1.3

        for n1, n2, edge in transfer_pairs:
            res1 = Dijkstra._single_floor_shortest_path(graph, start, n1.id)
            if not res1.path or res1.total_cost == inf:
                continue

            res2 = Dijkstra._single_floor_shortest_path(graph, n2.id, end)
            if not res2.path or res2.total_cost == inf:
                continue

            raw_cost = res1.total_cost + edge.cost + res2.total_cost
            full_path = res1.path + res2.path

            is_stair = (n1.type == "STAIR" or edge.edge_type == "STAIR")
            weight = STAIR_WEIGHT if is_stair else 1.0

            eval_cost = res1.total_cost * weight + edge.cost + res2.total_cost

            if eval_cost < best_eval_cost:
                best_eval_cost = eval_cost
                best_result = PathResult(path=full_path, total_cost=raw_cost)

        if best_result is None:
            return Dijkstra._single_floor_shortest_path(graph, start, end)

        return best_result
