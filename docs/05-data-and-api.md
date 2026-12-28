# Data model and API

Money is stored as whole santim or exact decimals, never floating point, and history is append-only.

## Tables

| Table | Key fields | Rule |
| --- | --- | --- |
| users | id, phone, telegram_id, name, phone_verified | Phone is unique |
| devices | user_id, token_hash, pin_hash, failed_tries | PIN works only on a known device |
| sessions | user_id, device_id, token_hash, expires_at | Tokens stored hashed, 30 days |
| login_requests | start_code, poll_hash, confirm_hash, expires_at | Single use, 5 minutes |
| equbs | id, name, amount, period, size, status, collector_id | Terms lock at start |
| memberships | equb_id, user_id, status, received_round | One per user per equb |
| rounds | id, equb_id, number, due_date, status | Number is unique per equb |
| payments | id, round_id, user_id, amount, method, reference, status | Status changes are logged |
| payment_events | payment_id, actor_id, action, at | Append-only |
| draws | round_id, eligible_ids, winner_id, at | One per round |
| invites | equb_id, code_hash, expires_at, used_at | Single use |

A payment moves from submitted to confirmed or rejected. A rejected payment can be submitted again as a new record. The collector can reverse a mistaken confirmation before the draw.

## Endpoints (under `/api/v1`)

| Method and path | Who | Does |
| --- | --- | --- |
| `POST /auth/telegram/start` | Anyone | Returns the bot link |
| `POST /auth/telegram/complete` | Anyone with the code | Signs in |
| `POST /telegram/webhook` | Telegram | Receives bot messages |
| `POST /auth/invite` | Anyone with an invite | Creates an account without Telegram |
| `POST /auth/pin` | Known device | Signs in with PIN |
| `PUT /me/pin` | User | Sets the PIN |
| `GET /me` | User | Your profile |
| `DELETE /me/session` | User | Signs out |
| `POST /equbs` | User | Creates an equb |
| `GET /equbs` | User | Lists your equbs |
| `GET /equbs/{id}` | Member | Group, members and current round |
| `POST /equbs/{id}/invites` | Collector | Creates an invite |
| `POST /invites/accept` | User | Requests to join |
| `POST /equbs/{id}/members/{userId}/approve` | Collector | Approves a request |
| `DELETE /equbs/{id}/members/{userId}` | Collector | Declines a request |
| `POST /equbs/{id}/start` | Collector | Locks terms and opens round 1 |
| `GET /rounds/{id}/payments` | Member | Payments and their history |
| `POST /rounds/{id}/payments` | Member or collector | Records a payment |
| `POST /payments/{id}/confirm` | Collector | Confirms |
| `POST /payments/{id}/reject` | Collector | Rejects |
| `POST /payments/{id}/reverse` | Collector | Undoes a confirmation before the draw |
| `POST /rounds/{id}/draw` | Collector | Runs the draw once |
| `GET /equbs/{id}/draws` | Member | Draw history |

Money is sent as `amountSantim` (100 santim = 1 ETB). Send the session token as `Authorization: Bearer <token>`.

The full request and response shapes will be written as an OpenAPI file.
