# Kupa mobile

Expo (React Native, TypeScript) app for Android 7 and newer, and iOS. It talks to the [backend](../backend/).

## Run

Start the backend first, then:

```sh
npm install
npx expo start
```

Scan the QR code with Expo Go on a phone on the same network. In development the app looks for the backend on port 8080 of the computer running Expo. To use another address, set `EXPO_PUBLIC_API_URL` (see `.env.example`). Release builds require it, and it must be https.

## Test APK

With the Android SDK and Java 21 installed:

```sh
./build-test-apk.sh            # writes dist/kupa-test.apk
```

It builds in this computer's current network address, so rebuild if that changes. To run the backend for it, see "Test with a phone" in the backend README. The test APK allows plain http and is signed with the debug key: do not publish it.

## Check

```sh
npm run typecheck
npx expo-doctor
```

## Layout

| Path | Contents |
| --- | --- |
| `src/app/` | Screens. Each file is a route |
| `src/components/` | Shared UI, PIN pad and wheels |
| `src/lib/` | API client, sign-in state, date and money formatting |

## Not done yet

- Testing on real Android and iOS devices
- Kupa app icon and splash screen (the Expo defaults are still in place)
- Push reminders, Amharic interface, account deletion
