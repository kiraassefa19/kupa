# Features, flows and rules

A payment counts only after the collector confirms it, and a draw opens only when every member's payment is confirmed.

## Joining

1. The member taps **Continue with Telegram** and shares their phone number with the bot.
2. The bot replies with a 6-digit code, which they type into the app. This stops someone who sends another person a login link from getting into that account.
3. They set a 4-digit PIN.
4. They open an invite link, and the collector approves them.

A member without Telegram signs in with a one-time invite code from the collector, their phone number and name, then set a PIN.

## One round

1. Each member pays the collector by telebirr, CBE Birr or cash.
2. The member records it, with a transaction number if they have one.
3. The collector confirms it, or marks it as not received.
4. When all payments are confirmed, the collector starts the draw.
5. The server picks one member who has not yet received, and everyone is told.

## Rules

- Each member receives exactly once per cycle.
- The member count, amount and schedule are fixed once round 1 starts.
- Payment records are never edited or deleted. A mistake is fixed by a new correcting entry.
- A draw cannot be re-run. The server stores the eligible names, the winner and the time.
- The collector can also record a payment for a member who has no phone.
