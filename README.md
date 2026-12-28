# Kupa

Kupa (ዘመናዊ እቁብ) runs an equb on iOS and Android: who has paid, whose turn it is and who has already received. It records payments and **does not hold money**.

**Status:** the backend API is tested. The mobile app works against it in a web preview and still needs testing on phones.

## Layout

| Folder | Contents |
| --- | --- |
| `backend/` | Spring Boot API (Java 21, PostgreSQL) |
| `mobile/` | Expo / React Native app |
| `docs/` | Product and technical design |

## Documentation

1. [Overview](docs/01-overview.md)
2. [Features, flows and rules](docs/02-features.md)
3. [Mobile UI and UX](docs/03-design.md)
4. [Architecture](docs/04-architecture.md)
5. [Data model and API](docs/05-data-and-api.md)
6. [Security, privacy and legal](docs/06-security-and-legal.md)
7. [Costs, build plan and open decisions](docs/07-plan.md)
