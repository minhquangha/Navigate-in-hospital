from app.core.graph_loader import GraphLoader
from app.core.dijkstra import Dijkstra
from app.model.graph import Graph
from app.services.queue_service import QueueService
from app.services.candidate_selector import CandidateSelector
from app.services.combination_generator import CombinationGenerator
graph = GraphLoader.load("app/data/graph.json")

queue = QueueService()

selector = CandidateSelector(queue)

candidate = selector.select(
    graph,
    [
        "CLINIC",
        "ULTRASOUND",
        "XRAY",
        "PHARMACY",
        "BLOOD-COLLECTION"
        
    ]
)

generator = CombinationGenerator()

routes = generator.generate(candidate)

print(len(routes))

for r in routes:
    print([node.id for node in r])

