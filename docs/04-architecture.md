# Architecture

One backend application keeps the system cheap to run and simple to maintain.

```mermaid
flowchart TD
  app["Mobile app, iOS and Android<br/>Expo, React Native, TypeScript"]
  tg["Telegram bot<br/>Login and reminders"]
  api["Spring Boot backend, Java 21<br/>auth, groups, payments, draws, notices"]
  db[("PostgreSQL<br/>daily off-server backup")]
  app <-->|HTTPS, REST| api
  tg <-->|Webhook and Bot API| api
  api --> db
```

- Spring Security, Spring Data, Flyway and OpenAPI.
- Backend and database run in Docker on one server, behind an HTTPS proxy.
- Push notifications go through Expo's push service.
- The server decides every draw and payment status, never the phone.
