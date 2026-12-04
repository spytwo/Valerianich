up:
    docker compose up -d

down:
    docker compose down

fix:
    docker compose exec app uv run ruff format
    docker compose exec app uv run ruff check --fix

# docker compose exec app uv run python -m app.create_user
# docker compose exec app uv run python -m app.create_conversation 1 2
# docker compose exec -it app uv run python -m app.delete_conversation 2 3

# При пересоздании БД, сначала остановить контейнер, удалить файл .db, запустить контейнер и выполнить миграции
# docker compose exec app uv run alembic upgrade head