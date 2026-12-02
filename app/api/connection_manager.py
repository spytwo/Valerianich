from fastapi import WebSocket


class ConnectionManager:
    def __init__(self):
        self.active_connections: dict[int, set[WebSocket]] = {}

    async def connect(self, user_id: int, websocket: WebSocket):
        await websocket.accept()

        if user_id not in self.active_connections:
            self.active_connections[user_id] = set()

        self.active_connections[user_id].add(websocket)

    def disconnect(self, user_id: int, websocket: WebSocket):
        connections = self.active_connections.get(user_id)

        if connections is None:
            return

        connections.discard(websocket)

        if not connections:
            del self.active_connections[user_id]

    async def send_personal_message(self, message: dict, user_id: int):
        connections = self.active_connections.get(user_id, set())

        for websocket in connections.copy():
            await websocket.send_json(message)


manager = ConnectionManager()
