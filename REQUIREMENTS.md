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
- Server environment variables: `RESEND_API_KEY` and `SENDER_EMAIL`.
- Do not add Gmail SMTP, Gmail API, Google App Passwords, Nodemailer SMTP, Firebase email delivery, or alternate/fallback email providers.
- Registration requires a real server-generated six-digit email OTP.
- OTP expires after 10 minutes, is single-use, has a five-attempt limit and a 45-second resend cooldown.
- Passwords are salted and hashed server-side; session tokens are signed and kept out of localStorage.
- Existing verified users can log in and restore their own saved progress.
- Forgot-password and password-reset verification use Resend OTP.
- Never return OTP codes in production API responses.
- Pending OTPs, account records and rate-limit state must use durable shared storage before production multi-instance/restart reliability is claimed. Current in-memory OTP/rate-limit state and encrypted local-file account storage are not sufficient for horizontally scaled or ephemeral hosting.

## Android automatic updater — Google Play compliant

- Android binary updates must use Google Play In-App Updates (Play Core), not self-downloaded APK installation.
- On startup and from Settings, query Google Play for the available version.
- Use an immediate update when Google Play permits it for critical updates; otherwise use a flexible update and complete/restart after Google Play reports the download is ready.
- Let Google Play manage download, signature validation and installation.
- Do not request `REQUEST_INSTALL_PACKAGES`.
- Do not download APKs from GitHub and do not use FileProvider or an external package installer for self-updates.
- Do not depend on a GitHub `update.json` file for Android app updates.
- Play In-App Updates work for installations delivered by Google Play and supported internal app-sharing tracks. A sideloaded APK is not expected to receive Play Store update information.
- Web/PWA asset updates remain separate and can refresh without replacing the Android binary.
- Keep the same application ID and established signing key across releases.
- Increment Android `versionCode` on every successful release build.
- Produce a signed APK for device testing and a signed Android App Bundle (AAB) for Google Play Console.

## Release validation checklist

A release is not complete until:
1. Web production build and TypeScript checks pass.
2. Android release APK and AAB both build and are signed.
3. The APK package ID is verified as `com.riyaz.rssliquidflowpro`; the signing certificate matches the established key.
4. The AAB is uploaded to a Google Play internal testing track and installed through Play.
5. A newer internal-test version is detected by the app and the Play In-App Update flow completes on a real Android device.
6. Registration, OTP delivery, OTP verification, login, password reset and progress restore pass a real inbox end-to-end test.
7. Rewarded ads grant each reward only after an actual AdMob reward event; no banners appear; interstitial cadence is 20 first-time level clears.
8. Existing player progress survives app updates and account sign-in.
9. Gameplay smoke tests cover level generation, valid/invalid pours, 75% fill cap, completed jar caps, victory and retry/life handling.
