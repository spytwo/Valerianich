# Valerianich

Private messenger for personal communication between family members.

Built with FastAPI, SQLAlchemy, SQLite, WebSockets, and vanilla JavaScript.

## Requirements

The following tools are required:

- [Docker](https://docs.docker.com/get-docker/)
- [Docker Compose](https://docs.docker.com/compose/)
- [just](https://github.com/casey/just)

## Setup

Start the application:

```bash
just up
```

## User Management

Create a user:

```bash
just create_user
```

## Conversations

Create a direct conversation between two users:

```bash
just create_conversation USER_ID_1 USER_ID_2
```