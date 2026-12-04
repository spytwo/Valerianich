from fastapi import WebSocket, WebSocketDisconnect


class ConnectionManager:
    def __init__(self):
        self.active_connections: dict[
            tuple[int, int],
            set[WebSocket],
        ] = {}

    async def connect(
        self,
        conversation_id: int,
        user_id: int,
        websocket: WebSocket,
    ):
        await websocket.accept()

        key = (conversation_id, user_id)

        self.active_connections.setdefault(key, set()).add(websocket)

    def disconnect(
        self,
        conversation_id: int,
        user_id: int,
        websocket: WebSocket,
    ):
        key = (conversation_id, user_id)
        connections = self.active_connections.get(key)

        if connections is None:
            return

        connections.discard(websocket)

        if not connections:
            del self.active_connections[key]

    async def send_personal_message(
        self,
        message: dict,
        conversation_id: int,
        user_id: int,
    ):
        key = (conversation_id, user_id)
        connections = self.active_connections.get(key)

        if not connections:
            return

        for websocket in connections.copy():
            try:
                await websocket.send_json(message)
            except (WebSocketDisconnect, RuntimeError):
                self.disconnect(
                    conversation_id,
                    user_id,
                    websocket,
                )


manager = ConnectionManager()
