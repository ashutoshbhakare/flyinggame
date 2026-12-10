/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Flak Buster '94 - Retro Pixel-Art Sprite Rendering Engine
 * Programmatic canvas rendering of 8-bit armored tanks, fighter aircraft, bosses, bullets, and powerups.
 */

import { PlayerTank, Enemy, Bullet, Powerup } from './types';

export class SpriteRenderer {
  /**
   * Draw the Anti-Air Tank "TITAN-88"
   */
  public static drawPlayerTank(ctx: CanvasRenderingContext2D, tank: PlayerTank, time: number) {
    ctx.save();
    ctx.translate(tank.x, tank.y);

    // Hit flash / Invulnerability blinking
    if (tank.invulnerableTime > 0 && Math.floor(time / 60) % 2 === 0) {
      ctx.globalAlpha = 0.5;
    }

    const w = tank.width;
    const h = tank.height;

    // Headlight cone beams hitting the night sky/ground
    ctx.save();
    const grad = ctx.createLinearGradient(0, 0, 0, -120);
    grad.addColorStop(0, 'rgba(254, 240, 138, 0.25)');
    grad.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-w * 0.35, -h * 0.2);
    ctx.lineTo(-w * 0.8, -120);
    ctx.lineTo(w * 0.8, -120);
    ctx.lineTo(w * 0.35, -h * 0.2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 1. TREADS (Left and Right)
    const treadWidth = 10;
    const treadHeight = h;
    const treadY = -h / 2;

    // Draw Left Tread
    this.drawTread(ctx, -w / 2, treadY, treadWidth, treadHeight, tank.treadOffset);
    // Draw Right Tread
    this.drawTread(ctx, w / 2 - treadWidth, treadY, treadWidth, treadHeight, tank.treadOffset);

    // 2. MAIN HULL (Armored green/camo chassis)
    const hullX = -w / 2 + treadWidth - 2;
    const hullW = w - (treadWidth * 2) + 4;
    const hullY = -h / 2 + 4;
    const hullH = h - 6;

    // Armor base
    ctx.fillStyle = '#1e3a1e'; // Deep olive drab
    ctx.fillRect(hullX, hullY, hullW, hullH);

    // Camo highlight plates
    ctx.fillStyle = '#346337'; // Forest green
    ctx.fillRect(hullX + 4, hullY + 4, hullW - 8, hullH - 12);
    ctx.fillStyle = '#4d7c0f'; // Bright olive
    ctx.fillRect(hullX + 6, hullY + 8, hullW * 0.4, 6);
    ctx.fillRect(hullX + hullW * 0.5, hullY + 16, hullW * 0.35, 6);

    // Hull border/panel seams
    ctx.fillStyle = '#0f1712';
    ctx.fillRect(hullX, hullY, hullW, 2);
    ctx.fillRect(hullX, hullY + hullH - 2, hullW, 2);
    ctx.fillRect(hullX + 2, hullY + hullH * 0.5, hullW - 4, 1);

    // 3. DUAL FLAK CANNON BARRELS (Extending upward with recoil)
    const barrelWidth = 4;
    const barrelLength = 26;
    const barrelLRecoil = tank.barrelRecoilL;
    const barrelRRecoil = tank.barrelRecoilR;

    // Left Barrel
    ctx.fillStyle = '#475569';
    ctx.fillRect(-8, -h / 2 - barrelLength + barrelLRecoil, barrelWidth, barrelLength - barrelLRecoil);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(-8, -h / 2 - barrelLength + barrelLRecoil, 1, barrelLength - barrelLRecoil);
    // Left Muzzle Brake
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-9, -h / 2 - barrelLength + barrelLRecoil - 2, barrelWidth + 2, 3);

    // Right Barrel
    ctx.fillStyle = '#475569';
    ctx.fillRect(4, -h / 2 - barrelLength + barrelRRecoil, barrelWidth, barrelLength - barrelRRecoil);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(4, -h / 2 - barrelLength + barrelRRecoil, 1, barrelLength - barrelRRecoil);
    // Right Muzzle Brake
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(3, -h / 2 - barrelLength + barrelRRecoil - 2, barrelWidth + 2, 3);

    // Secondary Weapon pods based on weapon tier
    if (tank.weaponTier >= 3) {
      // Missile pods on outer hull
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(-w / 2 - 2, -h * 0.2, 5, 12);
      ctx.fillRect(w / 2 - 3, -h * 0.2, 5, 12);
      // Red missile tips
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-w / 2, -h * 0.2 - 2, 3, 2);
      ctx.fillRect(w / 2 - 1, -h * 0.2 - 2, 3, 2);
    }

    // 4. ROTATING TURRET CUPOLA
    ctx.fillStyle = '#142918';
    ctx.fillRect(-12, -10, 24, 20);
    ctx.fillStyle = '#22c55e'; // Neon green commander hatch visor
    ctx.fillRect(-8, -6, 16, 4);

    // Rotating Radar Dish
    const radarAngle = (time / 200) % (Math.PI * 2);
    const radarW = Math.cos(radarAngle) * 8;
    ctx.fillStyle = '#38bdf8'; // Cyan radar
    ctx.fillRect(-1, -16, 2, 6); // Mast
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(radarW - 3, -18, 6, 2); // Dish crossbar

    // 5. Headlight Lenses
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(-w * 0.35, -h / 2 + 1, 4, 3);
    ctx.fillRect(w * 0.35 - 4, -h / 2 + 1, 4, 3);

    // 6. ENERGY SHIELD DOME (If equipped)
    if (tank.shieldHp > 0) {
      this.drawEnergyShield(ctx, 0, 0, w * 0.8, tank.shieldHp, time);
    }

    ctx.restore();
  }

  /**
   * Caterpillar tread with moving links
   */
  private static drawTread(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, offset: number) {
    // Tread background
    ctx.fillStyle = '#090d0b';
    ctx.fillRect(x, y, w, h);

    // Tread rubber border
    ctx.fillStyle = '#27272a';
    ctx.fillRect(x + 1, y, w - 2, h);

    // Moving tread track pads
    const padHeight = 5;
    const numPads = Math.ceil(h / padHeight) + 1;
    const scrollY = (offset % padHeight);

    ctx.fillStyle = '#52525b';
    for (let i = -1; i < numPads; i++) {
      const py = y + i * padHeight + scrollY;
      if (py >= y && py + 2 <= y + h) {
        ctx.fillRect(x + 1, py, w - 2, 2);
      }
    }

    // Sprocket road wheels
    ctx.fillStyle = '#71717a';
    const wheelR = 3;
    const wheelCount = 4;
    const spacing = (h - 8) / (wheelCount - 1);
    for (let i = 0; i < wheelCount; i++) {
      const wy = y + 4 + i * spacing;
      ctx.fillRect(x + w / 2 - wheelR / 2, wy - wheelR / 2, wheelR, wheelR);
    }
  }

  /**
   * Energy Shield Forcefield
   */
  private static drawEnergyShield(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, hp: number, time: number) {
    ctx.save();
    const pulse = Math.sin(time / 150) * 0.15 + 0.85;
    const radius = r * pulse;

    // Glowing cyan/blue outer ring
    ctx.strokeStyle = hp > 1 ? '#06b6d4' : '#f59e0b'; // Cyan or Amber if low
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();

    // Hexagonal forcefield segments
    ctx.strokeStyle = hp > 1 ? 'rgba(34, 211, 238, 0.4)' : 'rgba(251, 191, 36, 0.4)';
    ctx.lineWidth = 1;
    const hexCount = 6;
    for (let i = 0; i < hexCount; i++) {
      const angle = (i * Math.PI * 2) / hexCount + (time / 1000);
      const x1 = cx + Math.cos(angle) * (radius * 0.85);
      const y1 = cy + Math.sin(angle) * (radius * 0.85);
      ctx.strokeRect(x1 - 4, y1 - 4, 8, 8);
    }

    // Interior glow
    ctx.fillStyle = hp > 1 ? 'rgba(6, 182, 212, 0.12)' : 'rgba(245, 158, 11, 0.15)';
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  /**
   * Render Enemy Aircraft based on Type
   */
  public static drawEnemy(ctx: CanvasRenderingContext2D, enemy: Enemy, time: number) {
    ctx.save();
    ctx.translate(enemy.x, enemy.y);

    switch (enemy.type) {
      case 'INTERCEPTOR':
        this.drawInterceptor(ctx, enemy, time);
        break;
      case 'DIVE_BOMBER':
        this.drawDiveBomber(ctx, enemy, time);
        break;
      case 'STEALTH_JET':
        this.drawStealthJet(ctx, enemy, time);
        break;
      case 'HEAVY_BOMBER':
        this.drawHeavyBomber(ctx, enemy, time);
        break;
      case 'ACE_FIGHTER':
        this.drawAceFighter(ctx, enemy, time);
        break;
      case 'BOSS_BEHEMOTH':
        this.drawBossBehemoth(ctx, enemy, time);
        break;
      case 'BOSS_VALKYRIE':
        this.drawBossValkyrie(ctx, enemy, time);
        break;
    }

    // Health bar for tougher enemies & bosses
    if (enemy.maxHp > 1 && !enemy.isBoss) {
      const barW = Math.max(24, enemy.width * 0.7);
      const barH = 3;
      const barY = -enemy.height / 2 - 8;
      const hpRatio = Math.max(0, enemy.hp / enemy.maxHp);

      ctx.fillStyle = 'rgba(0,0,0,0.7)';
      ctx.fillRect(-barW / 2, barY, barW, barH);
      ctx.fillStyle = hpRatio > 0.5 ? '#22c55e' : hpRatio > 0.25 ? '#eab308' : '#ef4444';
      ctx.fillRect(-barW / 2, barY, barW * hpRatio, barH);
    }

    ctx.restore();
  }

  /**
   * 1. Interceptor (Sleek Delta-Wing Jet Fighter, e.g. MiG-21 / Mirage)
   */
  private static drawInterceptor(ctx: CanvasRenderingContext2D, e: Enemy, time: number) {
    const w = e.width;
    const h = e.height;

    // Afterburner Jet Fire (Pointing upward since jet flies down)
    const flameH = (Math.sin(time / 60) * 4) + 12;
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.moveTo(-4, -h / 2);
    ctx.lineTo(0, -h / 2 - flameH);
    ctx.lineTo(4, -h / 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(-2, -h / 2 - flameH * 0.5, 4, flameH * 0.5);

    // Delta Wings
    ctx.fillStyle = '#475569'; // Slate Blue/Grey
    ctx.beginPath();
    ctx.moveTo(0, h / 2); // Nose pointing downward
    ctx.lineTo(-w / 2, -h * 0.2); // Wing tip left
    ctx.lineTo(-w / 2, -h / 2 + 4);
    ctx.lineTo(w / 2, -h / 2 + 4);
    ctx.lineTo(w / 2, -h * 0.2); // Wing tip right
    ctx.closePath();
    ctx.fill();

    // Wing highlights
    ctx.fillStyle = '#64748b';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.3);
    ctx.lineTo(-w * 0.4, -h * 0.1);
    ctx.lineTo(w * 0.4, -h * 0.1);
    ctx.closePath();
    ctx.fill();

    // Fuselage
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(-4, -h / 2 + 2, 8, h - 4);

    // Cockpit Canopy (Glowing retro amber glass)
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(-2, 0, 4, 8);

    // Wingtip Missile rails
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(-w / 2, -h * 0.2 - 2, 2, 8);
    ctx.fillRect(w / 2 - 2, -h * 0.2 - 2, 2, 8);
  }

  /**
   * 2. Dive Bomber (Inverted Gull Wings, Ground Attack Bombs)
   */
  private static drawDiveBomber(ctx: CanvasRenderingContext2D, e: Enemy, time: number) {
    const w = e.width;
    const h = e.height;

    // Propeller at the nose (bottom, spinning rapidly)
    const propSpin = Math.sin(time / 20) * 12;
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(-propSpin / 2, h / 2 - 1, propSpin, 2);

    // Inverted Gull Wings
    ctx.fillStyle = '#3f3f46'; // Camo dark zinc
    ctx.beginPath();
    ctx.moveTo(0, h * 0.4);
    ctx.lineTo(-w * 0.25, h * 0.1);
    ctx.lineTo(-w / 2, -h * 0.15);
    ctx.lineTo(-w / 2, -h * 0.35);
    ctx.lineTo(w / 2, -h * 0.35);
    ctx.lineTo(w / 2, -h * 0.15);
    ctx.lineTo(w * 0.25, h * 0.1);
    ctx.closePath();
    ctx.fill();

    // Yellow identification stripes on wings (Authentic WWII/90s arcade)
    ctx.fillStyle = '#eab308';
    ctx.fillRect(-w * 0.42, -h * 0.25, 4, 10);
    ctx.fillRect(w * 0.42 - 4, -h * 0.25, 4, 10);

    // Central Fuselage
    ctx.fillStyle = '#27272a';
    ctx.fillRect(-6, -h / 2 + 2, 12, h - 4);

    // Tail plane
    ctx.fillStyle = '#52525b';
    ctx.fillRect(-w * 0.25, -h / 2, w * 0.5, 4);

    // Cockpit
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(-3, -h * 0.1, 6, 12);

    // Underwing Dropped Bomb racks
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(-w * 0.25, 2, 4, 8);
    ctx.fillRect(w * 0.25 - 4, 2, 4, 8);
  }

  /**
   * 3. Stealth Jet (Angular F-117 Nighthawk style, glowing neon edges)
   */
  private static drawStealthJet(ctx: CanvasRenderingContext2D, e: Enemy, time: number) {
    const w = e.width;
    const h = e.height;

    // Subtle cloaking flicker
    const alpha = (Math.sin(time / 250) * 0.25 + 0.75);
    ctx.globalAlpha = alpha;

    // Diamond faceted fuselage
    ctx.fillStyle = '#09090b'; // Jet black
    ctx.beginPath();
    ctx.moveTo(0, h / 2); // Sharp nose
    ctx.lineTo(-w / 2, -h * 0.15); // Left sweep
    ctx.lineTo(-w * 0.3, -h / 2); // Left tail
    ctx.lineTo(0, -h * 0.25); // Inverted exhaust notch
    ctx.lineTo(w * 0.3, -h / 2); // Right tail
    ctx.lineTo(w / 2, -h * 0.15); // Right sweep
    ctx.closePath();
    ctx.fill();

    // Magenta Neon Facet Edge Lines
    ctx.strokeStyle = '#d946ef';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Twin Stealth Exhaust slit glow
    ctx.fillStyle = '#c026d3';
    ctx.fillRect(-6, -h * 0.3, 4, 3);
    ctx.fillRect(2, -h * 0.3, 4, 3);

    // Cockpit faceted glass
    ctx.fillStyle = '#86198f';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.3);
    ctx.lineTo(-3, h * 0.05);
    ctx.lineTo(3, h * 0.05);
    ctx.closePath();
    ctx.fill();
  }

  /**
   * 4. Heavy Flying Fortress (Multi-engine massive bomber)
   */
  private static drawHeavyBomber(ctx: CanvasRenderingContext2D, e: Enemy, time: number) {
    const w = e.width;
    const h = e.height;

    // Wide Wings
    ctx.fillStyle = '#334155';
    ctx.fillRect(-w / 2, -h * 0.1, w, 16);

    // Wing dihedral bevels
    ctx.fillStyle = '#475569';
    ctx.fillRect(-w / 2 + 4, -h * 0.08, w - 8, 12);

    // 4 Turbine Engines with propeller or exhaust
    const engines = [-w * 0.38, -w * 0.2, w * 0.2, w * 0.38];
    engines.forEach((ex) => {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(ex - 4, -h * 0.2, 8, 22);

      // Spinning prop blade
      const pSpin = Math.sin(time / 15 + ex) * 10;
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(ex - pSpin / 2, 2, pSpin, 2);
    });

    // Huge Fuselage
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.moveTo(0, h / 2);
    ctx.lineTo(-10, h * 0.3);
    ctx.lineTo(-12, -h / 2);
    ctx.lineTo(12, -h / 2);
    ctx.lineTo(10, h * 0.3);
    ctx.closePath();
    ctx.fill();

    // Tail Fins
    ctx.fillStyle = '#334155';
    ctx.fillRect(-w * 0.2, -h / 2 - 4, w * 0.4, 6);

    // Rotating dorsal gun turret
    const turretAngle = (time / 300) % (Math.PI * 2);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-6, -6, 12, 12);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(Math.cos(turretAngle) * 5 - 1, Math.sin(turretAngle) * 5 - 1, 3, 3);

    // Greenhouse Glass Cockpit
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(-6, h * 0.15, 12, 8);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-1, h * 0.15, 2, 8); // Window strut
  }

  /**
   * 5. Ace Fighter (Crimson Red Su-47 forward swept fighter)
   */
  private static drawAceFighter(ctx: CanvasRenderingContext2D, e: Enemy, time: number) {
    const w = e.width;
    const h = e.height;

    // Twin Afterburner Flames
    const fLen = (Math.sin(time / 50) * 5) + 16;
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(-7, -h / 2 - fLen, 5, fLen);
    ctx.fillRect(2, -h / 2 - fLen, 5, fLen);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(-6, -h / 2 - fLen * 0.5, 3, fLen * 0.5);
    ctx.fillRect(3, -h / 2 - fLen * 0.5, 3, fLen * 0.5);

    // Forward Swept Wings (Characteristic 90s experimental fighter)
    ctx.fillStyle = '#b91c1c'; // Vivid Crimson Red
    ctx.beginPath();
    ctx.moveTo(0, h / 2);
    ctx.lineTo(-w / 2, h * 0.1); // Swept forward!
    ctx.lineTo(-w / 2, -h * 0.1);
    ctx.lineTo(-w * 0.2, -h * 0.3);
    ctx.lineTo(w * 0.2, -h * 0.3);
    ctx.lineTo(w / 2, -h * 0.1);
    ctx.lineTo(w / 2, h * 0.1);
    ctx.closePath();
    ctx.fill();

    // Gold Ace Decals / Stripes
    ctx.fillStyle = '#fde047';
    ctx.fillRect(-w * 0.4, 0, 3, 10);
    ctx.fillRect(w * 0.4 - 3, 0, 3, 10);

    // Fuselage
    ctx.fillStyle = '#7f1d1d';
    ctx.fillRect(-5, -h / 2 + 4, 10, h - 8);

    // Twin Tail Rudders
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(-12, -h / 2, 4, 12);
    ctx.fillRect(8, -h / 2, 4, 12);

    // Cockpit
    ctx.fillStyle = '#06b6d4';
    ctx.fillRect(-3, 2, 6, 10);
  }

  /**
   * 6. BOSS: "BEHEMOTH-94" Flying Super-Dreadnought
   */
  private static drawBossBehemoth(ctx: CanvasRenderingContext2D, e: Enemy, time: number) {
    const w = e.width;
    const h = e.height;

    // Pulsing danger undercarriage lighting
    const glow = Math.sin(time / 200) * 0.3 + 0.7;

    // Sub-parts / Main body wings
    ctx.fillStyle = '#1c1917'; // Armor Black
    ctx.fillRect(-w / 2, -h * 0.2, w, 32);

    // Armored wing plating
    ctx.fillStyle = '#44403c';
    ctx.fillRect(-w / 2 + 8, -h * 0.18, w - 16, 26);

    // Red warning caution hazard stripes on wings
    ctx.fillStyle = '#eab308';
    const stripeCount = 12;
    for (let i = 0; i < stripeCount; i++) {
      const sx = -w / 2 + 16 + i * 20;
      ctx.fillRect(sx, -h * 0.14, 8, 4);
    }

    // Heavy Engine Pods with thruster fire
    const engineX = [-w * 0.35, -w * 0.18, w * 0.18, w * 0.35];
    engineX.forEach((ex) => {
      ctx.fillStyle = '#292524';
      ctx.fillRect(ex - 10, -h * 0.35, 20, 38);

      // Jet exhaust fire
      const exFire = (Math.sin(time / 40 + ex) * 6) + 18;
      ctx.fillStyle = '#f97316';
      ctx.fillRect(ex - 6, -h * 0.35 - exFire, 12, exFire);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(ex - 3, -h * 0.35 - exFire * 0.6, 6, exFire * 0.6);
    });

    // Massive Central Hull
    ctx.fillStyle = '#292524';
    ctx.beginPath();
    ctx.moveTo(0, h / 2);
    ctx.lineTo(-w * 0.2, h * 0.1);
    ctx.lineTo(-w * 0.22, -h / 2);
    ctx.lineTo(w * 0.22, -h / 2);
    ctx.lineTo(w * 0.2, h * 0.1);
    ctx.closePath();
    ctx.fill();

    // Central Core / Reactor (Weakpoint that pulses bright cyan or red when enraged)
    const isEnraged = (e.hp / e.maxHp) < 0.4;
    ctx.fillStyle = isEnraged ? `rgba(239, 68, 68, ${glow})` : `rgba(6, 182, 212, ${glow})`;
    ctx.beginPath();
    ctx.arc(0, 0, 16, 0, Math.PI * 2);
    ctx.fill();

    // Reactor Core Frame
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Twin Rotating Flak Turrets on Wings
    const turretL = (time / 250);
    const turretR = -(time / 250);

    // Left Wing Turret
    ctx.fillStyle = '#0c0a09';
    ctx.fillRect(-w * 0.3 - 8, -6, 16, 16);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(-w * 0.3 + Math.cos(turretL) * 10 - 2, Math.sin(turretL) * 10 - 2, 4, 4);

    // Right Wing Turret
    ctx.fillStyle = '#0c0a09';
    ctx.fillRect(w * 0.3 - 8, -6, 16, 16);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(w * 0.3 + Math.cos(turretR) * 10 - 2, Math.sin(turretR) * 10 - 2, 4, 4);

    // Commander Bridge Canopy at nose
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(-12, h * 0.25, 24, 10);
  }

  /**
   * 7. BOSS: "SHADOW VALKYRIE" Supersonic Stealth Dreadnought
   */
  private static drawBossValkyrie(ctx: CanvasRenderingContext2D, e: Enemy, time: number) {
    const w = e.width;
    const h = e.height;

    // Stealth Aura Distortion
    const pulse = Math.sin(time / 150) * 0.2 + 0.8;

    // Angular Stealth Flying Wing
    ctx.fillStyle = '#09090b';
    ctx.beginPath();
    ctx.moveTo(0, h / 2); // Front spearhead
    ctx.lineTo(-w / 2, 0); // Wing tip
    ctx.lineTo(-w * 0.35, -h / 2); // Rear left
    ctx.lineTo(0, -h * 0.15); // Rear center notch
    ctx.lineTo(w * 0.35, -h / 2); // Rear right
    ctx.lineTo(w / 2, 0); // Right wing tip
    ctx.closePath();
    ctx.fill();

    // Violet / Ultraviolet Plasma Edge Tracing
    ctx.strokeStyle = `rgba(168, 85, 247, ${pulse})`;
    ctx.lineWidth = 3;
    ctx.stroke();

    // Twin Plasma Thruster banks
    ctx.fillStyle = '#a855f7';
    ctx.fillRect(-w * 0.25, -h * 0.45, 12, 6);
    ctx.fillRect(w * 0.25 - 12, -h * 0.45, 12, 6);

    // Drone Launch Bays (Flashing green/cyan)
    ctx.fillStyle = '#10b981';
    ctx.fillRect(-w * 0.15, -4, 8, 8);
    ctx.fillRect(w * 0.15 - 8, -4, 8, 8);

    // Central AI Core Eye
    ctx.fillStyle = '#ec4899';
    ctx.beginPath();
    ctx.arc(0, h * 0.1, 8, 0, Math.PI * 2);
    ctx.fill();
  }

  /**
   * Draw Projectiles & Ordnance
   */
  public static drawBullet(ctx: CanvasRenderingContext2D, b: Bullet, time: number) {
    ctx.save();
    ctx.translate(b.x, b.y);

    if (b.isPlayer) {
      if (b.isMissile) {
        // Homing Micro-Missile
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(-2, -6, 4, 12);
        ctx.fillStyle = '#ef4444'; // Red nose
        ctx.fillRect(-2, -8, 4, 3);
        // Rocket trail fire
        ctx.fillStyle = '#f97316';
        ctx.fillRect(-1, 6, 2, 6);
      } else {
        // High-velocity Flak / Vulcan shell (Bright neon yellow / cyan tracer)
        ctx.fillStyle = b.color;
        ctx.fillRect(-b.radius, -b.radius * 2, b.radius * 2, b.radius * 4);

        // Core white heat
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-b.radius * 0.5, -b.radius * 1.5, b.radius, b.radius * 2);
      }
    } else {
      if (b.isBomb) {
        // Heavy Gravity Bomb dropped by bombers
        ctx.fillStyle = '#18181b';
        ctx.beginPath();
        ctx.ellipse(0, 0, 5, 8, 0, 0, Math.PI * 2);
        ctx.fill();
        // Red fin
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(-4, -8, 8, 3);
        // Blinking nose fuse
        if (Math.floor(time / 80) % 2 === 0) {
          ctx.fillStyle = '#fef08a';
          ctx.fillRect(-1, 6, 2, 3);
        }
      } else {
        // Enemy Energy Tracer (Glowing red/magenta plasma sphere)
        ctx.fillStyle = b.color || '#ef4444';
        ctx.beginPath();
        ctx.arc(0, 0, b.radius, 0, Math.PI * 2);
        ctx.fill();

        // White hot center
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(1, b.radius * 0.4), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  /**
   * Draw Retro Arcade Powerup Crates with blinking icons
   */
  public static drawPowerup(ctx: CanvasRenderingContext2D, p: Powerup, time: number) {
    ctx.save();
    ctx.translate(p.x, p.y);

    const size = p.width;
    const half = size / 2;

    // Floating bobbing motion
    const bob = Math.sin(time / 160 + p.pulseTimer) * 3;
    ctx.translate(0, bob);

    // Box outer color based on type
    let boxColor = '#3b82f6';
    let label = 'P';
    let textColor = '#ffffff';

    switch (p.type) {
      case 'WEAPON':
        boxColor = '#eab308'; // Amber/Gold
        label = 'P';
        textColor = '#000000';
        break;
      case 'SHIELD':
        boxColor = '#06b6d4'; // Cyan
        label = 'S';
        textColor = '#000000';
        break;
      case 'NUKE':
        boxColor = '#dc2626'; // Red
        label = 'B'; // Bomb
        textColor = '#ffffff';
        break;
      case 'REPAIR':
        boxColor = '#22c55e'; // Green
        label = '+';
        textColor = '#ffffff';
        break;
      case 'MEDAL':
        boxColor = '#f59e0b'; // Gold
        label = '★';
        textColor = '#000000';
        break;
    }

    // Outer glow
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.fillRect(-half + 2, -half + 2, size, size);

    // Main crate body
    ctx.fillStyle = boxColor;
    ctx.fillRect(-half, -half, size, size);

    // Retro beveled border
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-half, -half, size, 2);
    ctx.fillRect(-half, -half, 2, size);
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(-half, half - 2, size, 2);
    ctx.fillRect(half - 2, -half, 2, size);

    // Label Letter
    ctx.fillStyle = textColor;
    ctx.font = 'bold 12px "Press Start 2P", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 0, 1);

    ctx.restore();
  }
}
