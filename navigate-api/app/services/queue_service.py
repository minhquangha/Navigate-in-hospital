import random
class QueueService:
    def __init__(self):
        self._queues = {}

    def get_queue(self, room_id: str) -> int:

        if room_id not in self._queues:
            self._queues[room_id] = random.randint(0, 10)

        return self._queues[room_id]

    def update_queue(self, room_id: str, value: int):

        self._queues[room_id] = value