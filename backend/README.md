# Kupa backend

Spring Boot 4, Java 21, PostgreSQL. Endpoints are listed in [the API doc](../docs/05-data-and-api.md).

## Run

```sh
cp .env.example .env        # then edit it
set -a; . ./.env; set +a
docker compose up -d        # PostgreSQL on localhost:5432
./mvnw spring-boot:run      # http://localhost:8080
```

Flyway creates the tables on first start.

- Health: http://localhost:8080/actuator/health
- Swagger UI: http://localhost:8080/swagger-ui.html (click **Authorize** and paste a session token)
- OpenAPI spec: http://localhost:8080/v3/api-docs

The docs are public. Set `KUPA_API_DOCS=false` in production to turn them off.

## Test with a phone

Needs PostgreSQL installed, but no Docker. The phone must be on the same network.

```sh
dev/run.sh          # database and backend on port 8095
dev/demo.sh code    # in another terminal: an invite code for the first account
dev/demo.sh fill    # after creating an equb in the app: fill it with demo members
```

## Test

The tests use a real PostgreSQL database and leave their data in it, so use a separate one.

```sh
docker compose exec db createdb -U kupa kupa_test
KUPA_DB_URL=jdbc:postgresql://localhost:5432/kupa_test ./mvnw test
```

## Telegram

Create a bot with @BotFather, fill in the three `KUPA_TELEGRAM_*` values, then point Telegram at a public HTTPS address:

```sh
curl "https://api.telegram.org/bot$KUPA_TELEGRAM_BOT_TOKEN/setWebhook" \
  -d url=https://YOUR-HOST/api/v1/telegram/webhook \
  -d secret_token="$KUPA_TELEGRAM_WEBHOOK_SECRET"
```

## Not done yet

- Rate limiting on the sign-in endpoints
- Reminders and the activity feed
- Account deletion
- Dockerfile, HTTPS proxy and backups
- A committed OpenAPI file (the running app serves one)
