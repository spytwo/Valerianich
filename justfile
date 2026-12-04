up:
    docker compose up -d

down:
    docker compose down

create:
    docker compose exec app uv run python -m app.create_user

fix:
    docker compose exec app uv run ruff format
    docker compose exec app uv run ruff check --fix

# docker compose exec app uv run python -m app.create_conversation 1 3