from app.model.graph import Graph
from app.model.node import Node
from app.services.queue_service import QueueService


class CandidateSelector:

    def __init__(self, queue_service: QueueService):
        self.queue_service = queue_service

    def select(
        self,
        graph: Graph,
        room_types: list[str]
    ) -> dict[str, list[Node]]:

        result = {}

        for room_type in room_types:

            rooms = graph.room_type_index.get(room_type, [])

            if not rooms:
                raise ValueError(f"Không có phòng loại {room_type}")

            queue_map = {}

            min_queue = float("inf")

            for room in rooms:

                q = self.queue_service.get_queue(room.id)

                queue_map[room.id] = q

                if q < min_queue:
                    min_queue = q

            result[room_type] = [
                room
                for room in rooms
                if queue_map[room.id] == min_queue
            ]

        return result