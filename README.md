# Dusk Archers

A fast-paced 2D HTML5 Canvas archery game wrapped for Android using [Capacitor](https://capacitorjs.com/), with fully automated CI/CD APK builds via GitHub Actions.

## Download Latest APK

Every push to `main` automatically builds and publishes a fresh Android APK:

- **Direct APK Download:** [DuskArchers.apk](https://github.com/muteekhan06/dusk-archers/releases/download/latest/DuskArchers.apk)
- **All Releases:** [GitHub Releases](https://github.com/muteekhan06/dusk-archers/releases)
- **CI/CD Builds:** [GitHub Actions](https://github.com/muteekhan06/dusk-archers/actions)

## Game Features

- **4 Game Modes:** Campaign, Survival, Boss Rush, and local 2-Player Duel (split-screen touch controls)
- **Physics & Combat:** Verlet ragdoll physics, dynamic wind, headshot slow-motion zoom, rage mode combos, destructible enemy pillars, and floating obstacles
- **Enemy Archetypes:** Sniper, Rusher, Dodger, Shielder, Teleporter, Elite variants, and Boss encounters
- **Chaos Events:** Wind Shifts, Earthquakes, and Meteor Showers
- **7 Biomes:** Dusk, Desert, Snow Peaks, Lava Cave, Sky Islands, Haunted Swamp, and Neon City
- **Progression & Shop:** 7 Skins, 10 Arrow types (Fire, Triple, Bouncing, Explosive, Homing, Piercing, Black Hole, Chain Lightning, Clone), 7 Bows, 6 Trails, 5 Hit Effects, 4 Upgrades, Daily Login Streaks, and 9 Missions
- **Procedural Audio:** Synthesized Web Audio API sound effects and dynamic background music

## Project Structure

```text
.
├── .github/workflows/build.yml   # Automated CI/CD APK build & GitHub Release pipeline
├── assets/                       # Adaptive Android app icon assets
├── www/index.html                # Complete HTML5 Canvas game source
├── capacitor.config.json         # Capacitor Android app configuration
└── package.json                  # Capacitor dependencies
```

## Local Android Build

Requires Node.js 20+, Java 17, and Android SDK / Android Studio:

```bash
npm install
npx cap add android
npx --yes @capacitor/assets generate --android --iconBackgroundColor '#101010' --iconBackgroundColorDark '#101010'
npx cap sync android
cd android && ./gradlew assembleDebug
```

The generated APK will be at `android/app/build/outputs/apk/debug/app-debug.apk`.
