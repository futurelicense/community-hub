# MyVila Android app

One app for residents, guards and estate managers. It is a native shell around
https://myvila.vilanow.com: after sign-in each person lands on their own home, and every
website deploy updates the app with no new APK.

- `www/index.html` — animated launch screen; then opens the site (`www/offline.html` when offline)
- `assets/` — icon and native splash sources; regenerate with `npm run assets`
- `android/` — the Android project (Capacitor 9)

## Build

GitHub Actions (`.github/workflows/android.yml`) builds an APK on every push that changes
`mobile/`, or on demand from the Actions tab. Download it from the run's artifacts.

Release builds need two repository secrets: `MYVILA_KEYSTORE_BASE64` (the base64 PKCS#12
keystore) and `MYVILA_KEYSTORE_PASSWORD`. Without them the workflow builds a debug APK for
testing. Keep the keystore safe: every update must be signed with the same key, or phones
refuse to install it over the existing app.

Local build (needs JDK 21 and the Android SDK): `npm ci && npx cap sync android && cd android && ./gradlew assembleDebug`.
