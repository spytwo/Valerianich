# Valerianich

Private messenger for personal communication between family members.

Built with FastAPI, SQLAlchemy, SQLite, WebSockets, and vanilla JavaScript.

## Setup

Start the application:

```bash
just up
```

Create the database and apply migrations:

```bash
just migration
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
