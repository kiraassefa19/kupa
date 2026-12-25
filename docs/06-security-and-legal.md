# Security, privacy and legal

The main risks are account takeover, a collector abusing their role and disputed records.

- **Login:** accept a Telegram contact only when it belongs to the sender. Login requests expire in a few minutes and work once.
- **PIN:** stored hashed. Lock after 5 wrong tries, and tie it to a device that has signed in before.
- **Access:** every request checks membership and role on the server.
- **Draw:** uses a secure random generator, runs once and is visible to all members.
- **Collector:** every action is logged and shown to the group.
- **Transport and storage:** HTTPS only, secrets outside the code and encrypted backups.
- **Privacy:** collect only name, phone number and Telegram ID. Members see each other's names, not phone numbers.

## To confirm with a lawyer before launch

- [ ] Does Ethiopia's Personal Data Protection Proclamation (No. 1321/2024) require the server to be in Ethiopia?
- [ ] Does a record-only equb app need any National Bank of Ethiopia licence?
- [ ] What terms should cover a member who receives the pot and stops paying?
