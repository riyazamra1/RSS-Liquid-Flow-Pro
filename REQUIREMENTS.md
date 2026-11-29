# RSS Liquid Flow Pro — Product and Release Requirements

## Product identity

- Product: RSS Liquid Flow Pro
- Android application ID: `com.riyaz.rssliquidflowpro`
- This is the only Liquid Flow Android application to maintain for this project.
- Do not migrate, overwrite, or publish the legacy `com.riyaz.rssliquidflow` application from the separate repository.
- Preserve existing player progress and account-linked progress during updates and migrations.

## Core game requirements

- Full-screen, polished, mobile-first liquid-sorting puzzle game.
- Keep the animated four-chapter feature showcase and registration/login entry flow.
- Infinite progressively harder generated levels; unlocked earlier levels remain replayable.
- Level journey/map uses stars, locks, difficulty indicators and clear progression.
- Five standard lives; one life refills every 30 minutes, subject to the existing daily refill rules.
- Players can send and receive lives from friends within the daily limits.
- Rewarded ads can contribute toward one extra life: exactly three successfully earned rewarded ads grant one life. Closing or failing an ad must not count.
- Keep jars centered and responsive, with five jars per row where screen width permits.
- Liquid units represent 15% of jar volume; a jar must never exceed five units (75% fill), leaving 25% headspace.
- A cap appears only on a completed, full, single-colour jar and remains visible.
- A valid same-colour full run pours as one continuous fast liquid-pour animation.
- The receiving jar must be positioned below the source jar for a valid pour.
- Preserve liquid physics/animation, victory celebration, level progression, sound/music controls, settings and saved progress.
- On victory, show the completion celebration and offer/perform the configured next-level transition without losing progress.

## Advertising policy — strict

RSS Liquid Flow Pro must never display persistent or always-on banner advertisements.

### Non-rewarded interstitial ads
- First interstitial opportunity only after 20 newly completed levels.
- After that, at most one interstitial opportunity per additional 20 newly completed levels (levels 40, 60, 80, ...).
- Show only at the natural level-complete / next-level transition, never during active puzzle play, onboarding, login, registration, or settings.
- Apply a minimum 90-second cooldown.
- If no ad is available at a milestone, skip it and continue gameplay. Do not repeatedly retry on every following level.

### Optional rewarded ads
A player must deliberately choose each rewarded action. Only grant a reward after the native AdMob SDK confirms the reward item.

- Extra jar: one extra jar for the current puzzle.
- Extra time: +30 seconds when a timed level is running out of time.
- Extra moves: additional moves when a level runs out of moves.
- Extra life: each completed rewarded ad advances the 3-ad counter; the third successfully earned ad grants +1 life. The counter must survive app restarts.
- Prize wheel: three free spins per day plus at most one additional spin per day after a successfully earned rewarded ad.
- No fake countdowns, simulated ads, automatic fallback rewards, or reward grants after dismissing an ad without earning it.
- If an ad is unavailable or fails, explain that clearly and leave the player's resources unchanged.
- Collect Google UMP consent before requesting ads. Use Google's official test IDs in development only.

### AdMob build configuration
Production Android builds use these environment variables:
- `VITE_GOOGLE_ADMOB_APP_ID`
- `VITE_GOOGLE_ADMOB_INTERSTITIAL_ID`
- `VITE_GOOGLE_ADMOB_REWARDED_ID`

There is intentionally no banner ad unit requirement. The AdMob App ID must be added to AndroidManifest. Production IDs must never be replaced by Google's test IDs.

## Registration, login and email verification

- Resend is the only outgoing email provider.
- Sender must be `RSS Liquid Flow <verify@rssapps.net>`.
- RSS Core must use its existing `RESEND_API_KEY` binding and send verification/recovery mail from `Razeen Secure Solution - Verification <verify@rssapps.net>`.
- Do not add Gmail SMTP, Gmail API, Google App Passwords, Nodemailer SMTP, Firebase email delivery, or alternate/fallback email providers.
- Registration requires a real server-generated six-digit email OTP.
- OTP expires after 10 minutes, is single-use, has a five-attempt limit and a 45-second resend cooldown.
- Passwords and OTPs are salted and hashed server-side; opaque, expiring, revocable RSS Core D1 sessions are kept out of localStorage.
- Existing verified users can log in and restore their own saved progress.
- Forgot-password and password-reset verification use Resend OTP.
- Never return OTP codes in production API responses.
- Pending registration OTPs, account records, resend throttles and password-reset challenges must use durable shared storage. RSS Liquid Flow Pro uses the existing RSS Core D1 database; the legacy local Express account store is not authoritative for the app.

## Android automatic updater — RSS-managed sideload updates

- Do not use Google Play In-App Updates or Google Play as the update source.
- The Android app checks the public RSS GitHub Release manifest at startup, on app resume, and every six hours while running.
- Manifest URL: `https://github.com/riyazamra1/RSS-Liquid-Flow-Pro/releases/latest/download/update.json`.
- The manifest must include the exact package ID, monotonically increasing versionCode, versionName, APK HTTPS URL, and SHA-256 checksum.
- The app downloads the APK in the background, validates the checksum before installation, and opens Android's native package installer using a FileProvider URI.
- Android's `REQUEST_INSTALL_PACKAGES` special access is required. The user must explicitly approve this permission and confirm each installation; the app must never attempt to bypass Android's security prompt.
- The APK package ID must remain `com.riyaz.rssliquidflowpro`, and every update must use the same established signing certificate. Android's package installer performs the signature compatibility check.
- Build versionCode must increase on every CI build/release. Publish the signed APK and `update.json` to the fixed `rss-liquid-flow-pro-latest` GitHub Release.
- Keep web/PWA asset updates separate from Android APK updates.

## Account, OTP and cloud progress requirements

- Use the existing RSS Core project key `rss-liquid-flow` and the existing `rss-central` D1 database; do not create another database or account.
- Registration, login, email verification, password reset and session validation must be server-side and use Resend only.
- Registration OTP: six digits, ten-minute expiry, one-time use, maximum five attempts, 45-second resend cooldown. Store only a keyed hash of the OTP and persist OTP, rate-limit, account and session records in shared D1 storage.
- Sender must be `verify@rssapps.net`; no Gmail, SMTP, Firebase Auth or alternative email provider.
- Passwords must be salted and hashed server-side; bearer sessions must be random, expiring, revocable and stored hashed or otherwise protected at rest.
- Player progress must sync to RSS Core D1 per authenticated account. Store the complete versioned PlayerProgress snapshot, revision, updated timestamp and project scope; merge monotonically so completed levels, best scores, stars and unlocked levels never regress.
- Restore cloud progress on login and after reinstall/new device. Keep local progress available offline and queue sync until connectivity returns.
- Guest progress must never overwrite an existing signed-in account's cloud progress without an explicit conflict-safe merge.

## AdMob production configuration

- Production Android release requires valid `VITE_GOOGLE_ADMOB_APP_ID`, `VITE_GOOGLE_ADMOB_INTERSTITIAL_ID`, and `VITE_GOOGLE_ADMOB_REWARDED_ID` GitHub Actions secrets.
- Non-main CI builds may use Google's official test IDs only. Main/release builds must reject missing or malformed production IDs and must never fall back to test IDs.
- No banner ad unit or persistent banner display is permitted.

## Release validation checklist

A release is not complete until:
1. Web production build and TypeScript checks pass.
2. Android release APK builds, is signed with the established key, and passes `apksigner` verification.
3. The APK package ID is verified as `com.riyaz.rssliquidflowpro`; the signing certificate matches the established key.
4. A signed APK is uploaded as a GitHub Release asset with an `update.json` manifest; Android installs it through the system package installer after checksum verification.
5. A newer RSS GitHub Release version is detected, downloaded, SHA-256 verified and handed to Android's package installer on a real Android device.
6. Registration, OTP delivery, OTP verification, login, password reset and progress restore pass a real inbox end-to-end test.
7. Rewarded ads grant each reward only after an actual AdMob reward event; no banners appear; interstitial cadence is 20 first-time level clears.
8. Existing player progress survives app updates and account sign-in.
9. Gameplay smoke tests cover level generation, valid/invalid pours, 75% fill cap, completed jar caps, victory and retry/life handling.
