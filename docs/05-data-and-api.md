# Data model and API

Money is stored as whole santim or exact decimals, never floating point, and history is append-only.

## Tables

| Table | Key fields | Rule |
| --- | --- | --- |
| users | id, phone, telegram_id, pin_hash, name | Phone is unique |
| equbs | id, name, amount, period, size, status, collector_id | Terms lock at start |
| memberships | equb_id, user_id, status, received_round | One per user per equb |
| rounds | id, equb_id, number, due_date, status | Number is unique per equb |
| payments | id, round_id, user_id, amount, method, reference, status | Status changes are logged |
| payment_events | payment_id, actor_id, action, at | Append-only |
| draws | round_id, eligible_ids, winner_id, at | One per round |
| invites | equb_id, code_hash, expires_at, used_at | Single use |

A payment moves from submitted to confirmed or rejected. A rejected payment can be submitted again as a new record.

## Endpoints (under `/api/v1`)

| Method and path | Who | Does |
| --- | --- | --- |
| `POST /auth/telegram/start` | Anyone | Begins Telegram login |
| `POST /auth/pin` | Signed-up user | Signs in with phone and PIN |
| `POST /equbs` | User | Creates an equb |
| `GET /equbs` | Member | Lists your equbs |
| `GET /equbs/{id}` | Member | Group, turns and current round |
| `POST /equbs/{id}/invites` | Collector | Creates an invite |
| `POST /invites/accept` | User | Requests to join |
| `POST /equbs/{id}/start` | Collector | Locks terms and opens round 1 |
| `POST /rounds/{id}/payments` | Member or collector | Records a payment |
| `POST /payments/{id}/confirm` | Collector | Confirms |
| `POST /payments/{id}/reject` | Collector | Rejects |
| `POST /rounds/{id}/draw` | Collector | Runs the draw once |
| `GET /equbs/{id}/history` | Member | Payments and draws |

The full request and response shapes will be written as an OpenAPI file.
