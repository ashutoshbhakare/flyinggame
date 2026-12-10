# FLAK BUSTER '94: Retro 8-Bit Anti-Air Arcade

An authentic 90s vertical arcade ground-to-air shooter built with clean HTML5 Canvas, modern JavaScript (ES6+), and a procedural Web Audio API 8-bit chiptune synthesizer.

---

## 🕹️ Game Overview

In **Flak Buster '94**, you command the tracked Heavy Anti-Air Tank **"TITAN-88"** defending Sector 7 against waves of enemy air forces, heavy bombers, and colossal flying dreadnoughts.

### Core Features:
- **Zero Asset Dependencies:** All sprites (tank with recoiling dual barrels & animated treads, jet fighters, bombers, boss superfortresses, craters, tracers) are rendered programmatically via Canvas 2D.
- **Procedural 8-Bit Synthesizer:** Real-time Web Audio API engine synthesizing flak cannon pops, laser discharges, deep explosive rumbles, powerup arpeggios, boss klaxon sirens, and driving 90s chiptune battle music.
- **Retro Arcade Juice:** Quadratic screen shake trauma, red damage flashes, white EMP shockwaves, floating score combos (`+500 2x COMBO`), and dynamic CRT scanline simulation.
- **Weapon & Powerup Progression:**
  - **Tier 1:** Dual 30mm Flak Cannon
  - **Tier 2:** Triple High-Velocity Gatling
  - **Tier 3:** Quad Heavy Vulcan + Angled Flak Barrels
  - **Tier 4:** Twin Plasma Beams + Micro-Missile Launchers
  - **Tier 5:** Overdrive 5-Way Plasma + Homing Anti-Air Missiles
  - **Crates:** `[P]` Weapon Powerup, `[S]` Energy Shield, `[B]` Tactical EMP Bomb, `[+]` Armor Repair, `[★]` Ace Medal.
- **State Machine:** Title Attract Screen, Dynamic Gameplay, Tactical Pause, Wave Cleared Bonus, and Game Over Screen with `localStorage` High Score saving.

---

## 🎮 Controls

| Action | Keyboard | Touch / Mobile |
| :--- | :--- | :--- |
| **Move Tank** | Left/Right Arrow or `A` / `D` | On-screen `◄` / `►` buttons |
| **Fire Anti-Air Cannon** | `Spacebar` or `Z` (Auto-fire supported) | `FIRE` dome button |
| **Deploy EMP Bomb** | `B`, `X`, or `E` | `BOMB` dome button |
| **Pause Game** | `P` | `PAUSE` button |
| **Mute / Unmute** | `M` | Speaker icon |
| **Start / Restart** | `Spacebar` or `Enter` | Tap `FIRE` button |

---

## 📦 Standalone Single-File Edition

The game is available as a single self-contained HTML file located at:
```
public/flak-buster-94-standalone.html
```

You can download it directly from the top bar of the application and double-click to play locally in any browser offline.

---

## 🛠️ Customization & Extension

1. **Adding New Aircraft:**
   - In `src/game/sprites.ts`, add a new drawing subroutine (e.g. `drawHelicopter` or `drawKamikazeDrone`).
   - In `src/game/engine.ts`, register the new type in `EnemyType` and adjust the spawn probabilities in `spawnEnemyGroup()`.

2. **Adjusting Difficulty & Fire Rates:**
   - Modify the wave multiplier in `src/game/engine.ts` under `startWave()` and `enemyShoot()`.
   - Adjust `fireCooldown` and projectile speeds to tweak pacing.

3. **Audio Synthesis Tuning:**
   - Inspect `src/game/sound.ts`. Change oscillator wave types (`'square'`, `'sawtooth'`, `'triangle'`) and envelope frequencies to craft custom chiptune SFX and melodies.
