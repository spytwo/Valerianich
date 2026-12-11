# Local development
local_up:
    docker compose up -d

local_down:
    docker compose down

local_migration:
    docker compose exec app uv run alembic upgrade head

local_fix:
    docker compose exec app uv run ruff format
    docker compose exec app uv run ruff check --fix

local_create_user:
    docker compose exec app uv run python -m app.create_user

local_create_conversation user1 user2:
    docker compose exec app uv run python -m app.create_conversation {{user1}} {{user2}}

# Production
up:
    #!/usr/bin/env bash
    set -euo pipefail

    if [ ! -f .env ]; then
        umask 077
        touch .env
    fi

    if ! grep -q '^SECRET_KEY=.' .env; then
        sed -i '/^SECRET_KEY=/d' .env
        printf 'SECRET_KEY=%s\n' "$(openssl rand -hex 32)" >> .env
        echo "SECRET_KEY generated."
    fi

    chmod 600 .env
    mkdir -p data

    docker compose -f compose.production.yaml up -d --build

    docker compose -f compose.production.yaml exec -T app uv run alembic upgrade head

    echo "Valerianich deployed successfully!"

down:
    docker compose -f compose.production.yaml down

migration:
    docker compose -f compose.production.yaml exec -T app uv run alembic upgrade head

create_user:
    docker compose -f compose.production.yaml exec app uv run python -m app.create_user

create_conversation user1 user2:
    docker compose -f compose.production.yaml exec app uv run python -m app.create_conversation {{user1}} {{user2}}