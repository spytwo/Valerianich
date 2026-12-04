up:
    docker compose up -d

down:
    docker compose down

fix:
    docker compose exec app uv run ruff format
    docker compose exec app uv run ruff check --fix

migration:
    docker compose exec app uv run alembic upgrade head

create_user:
    docker compose exec app uv run python -m app.create_user

create_conversation:
    docker compose exec app uv run python -m app.create_conversation id_1 id_2
