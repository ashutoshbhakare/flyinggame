/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Flak Buster '94 - Complete Arcade Game Engine
 */

import { 
  GameState, 
  PlayerTank, 
  Enemy, 
  EnemyType, 
  Bullet, 
  Particle, 
  Powerup, 
  PowerupType, 
  FloatingText, 
  GroundFeature, 
  GameStats 
} from './types';
import { SpriteRenderer } from './sprites';
import { sound } from './sound';

export const CANVAS_WIDTH = 480;
export const CANVAS_HEIGHT = 640;

export class FlakBusterEngine {
  public canvas: HTMLCanvasElement;
  public ctx: CanvasRenderingContext2D;
  private animFrameId: number | null = null;
  private lastTime: number = 0;

  // Game States
  public state: GameState = 'START';
  public stats: GameStats = {
    score: 0,
    highScore: 10000,
    wave: 1,
    enemiesDefeated: 0,
    bossesDefeated: 0,
    accuracy: 0,
    shotsFired: 0,
    shotsHit: 0,
    comboCount: 0,
    comboTimer: 0,
  };

  // Entities
  public player: PlayerTank;
  public enemies: Enemy[] = [];
  public bullets: Bullet[] = [];
  public particles: Particle[] = [];
  public powerups: Powerup[] = [];
  public floatingTexts: FloatingText[] = [];
  public groundFeatures: GroundFeature[] = [];

  // Spawning & Waves
  private waveEnemiesTotal: number = 0;
  private waveEnemiesSpawned: number = 0;
  private spawnTimer: number = 0;
  private waveClearTimer: number = 0;
  private bossActive: boolean = false;
  private bossAlarmTimer: number = 0;

  // Visual Juice
  private screenTrauma: number = 0;
  private flashDamageAlpha: number = 0;
  private flashNukeAlpha: number = 0;
  private groundScrollY: number = 0;
  private cloudScrollY: number = 0;

  // Controls State
  private keys: Record<string, boolean> = {};
  public autoFire: boolean = true;
  private autoFireTimer: number = 0;

  // Callbacks for UI sync
  private onStateChange?: (state: GameState, stats: GameStats, player: PlayerTank) => void;

  constructor(canvas: HTMLCanvasElement, onStateChange?: (state: GameState, stats: GameStats, player: PlayerTank) => void) {
    this.canvas = canvas;
    this.canvas.width = CANVAS_WIDTH;
    this.canvas.height = CANVAS_HEIGHT;
    this.ctx = canvas.getContext('2d')!;
    this.onStateChange = onStateChange;

    // Load High Score
    try {
      const saved = localStorage.getItem('flak_buster_highscore');
      if (saved) {
        this.stats.highScore = parseInt(saved, 10) || 10000;
      }
    } catch {
      // Fallback
    }

    this.player = this.createDefaultPlayer();
    this.initGroundFeatures();
    this.setupInputListeners();
  }

  private createDefaultPlayer(): PlayerTank {
    return {
      x: CANVAS_WIDTH / 2,
      y: CANVAS_HEIGHT - 45,
      width: 44,
      height: 38,
      speed: 260,
      vx: 0,
      armor: 3,
      maxArmor: 3,
      lives: 3,
      shieldHp: 0,
      maxShieldHp: 2,
      weapon: 'STANDARD_FLAK',
      weaponTier: 1,
      nukes: 2,
      fireCooldown: 0,
      barrelRecoilL: 0,
      barrelRecoilR: 0,
      invulnerableTime: 0,
      treadOffset: 0,
      isFiring: false,
    };
  }

  private initGroundFeatures() {
    this.groundFeatures = [];
    // Generate craters, runway lines, sandbags
    for (let i = 0; i < 25; i++) {
      this.groundFeatures.push({
        x: Math.random() * CANVAS_WIDTH,
        y: Math.random() * CANVAS_HEIGHT * 2 - CANVAS_HEIGHT,
        type: Math.random() > 0.6 ? 'CRATER' : Math.random() > 0.4 ? 'RUNWAY_STRIPE' : 'DESERT_ROCK',
        size: Math.floor(Math.random() * 16) + 8,
      });
    }
  }

  private setupInputListeners() {
    window.addEventListener('keydown', (e) => {
      this.keys[e.code] = true;

      // Handle Instant Action Keys
      if (e.code === 'KeyP') {
        this.togglePause();
      } else if (e.code === 'KeyB' || e.code === 'KeyX' || e.code === 'KeyE') {
        this.triggerNuke();
      } else if (e.code === 'KeyM') {
        sound.toggleMute();
      } else if (e.code === 'Space' || e.code === 'Enter') {
        if (this.state === 'START' || this.state === 'GAME_OVER') {
          this.startNewGame();
        }
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
    });
  }

  // Mobile / Virtual Pad Inputs
  public setVirtualKey(code: string, pressed: boolean) {
    this.keys[code] = pressed;
    if (pressed) {
      if ((code === 'Space' || code === 'Enter') && (this.state === 'START' || this.state === 'GAME_OVER')) {
        this.startNewGame();
      } else if (code === 'KeyB') {
        this.triggerNuke();
      }
    }
  }

  public startNewGame() {
    sound.resume();
    sound.startMusic();
    this.state = 'PLAYING';
    this.stats.score = 0;
    this.stats.wave = 1;
    this.stats.enemiesDefeated = 0;
    this.stats.bossesDefeated = 0;
    this.stats.shotsFired = 0;
    this.stats.shotsHit = 0;
    this.stats.comboCount = 0;
    this.stats.comboTimer = 0;

    this.player = this.createDefaultPlayer();
    this.enemies = [];
    this.bullets = [];
    this.particles = [];
    this.powerups = [];
    this.floatingTexts = [];
    this.screenTrauma = 0;
    this.flashDamageAlpha = 0;
    this.flashNukeAlpha = 0;

    this.startWave(1);
    this.notifyState();
  }

  public togglePause() {
    if (this.state === 'PLAYING') {
      this.state = 'PAUSED';
      sound.stopMusic();
    } else if (this.state === 'PAUSED') {
      this.state = 'PLAYING';
      sound.startMusic();
    }
    this.notifyState();
  }

  private startWave(waveNum: number) {
    this.stats.wave = waveNum;
    this.bossActive = false;
    this.waveClearTimer = 0;

    const isBossWave = waveNum % 3 === 0;

    if (isBossWave) {
      this.bossActive = true;
      this.waveEnemiesTotal = 1;
      this.waveEnemiesSpawned = 0;
      this.bossAlarmTimer = 2.5; // Siren warning
      sound.playBossAlarm();
      this.addFloatingText('⚠ WARNING: BOSS APPROACHING ⚠', CANVAS_WIDTH / 2, 220, '#ef4444', 1.4);
    } else {
      this.waveEnemiesTotal = 12 + waveNum * 6;
      this.waveEnemiesSpawned = 0;
      this.spawnTimer = 1.0;
      this.addFloatingText(`WAVE ${waveNum}: SCRAMBLE!`, CANVAS_WIDTH / 2, 200, '#38bdf8', 1.2);
    }
  }

  public triggerNuke() {
    if (this.state !== 'PLAYING') return;
    if (this.player.nukes <= 0) {
      sound.playEnemyShoot(); // Dud click
      return;
    }

    this.player.nukes--;
    sound.playNuke();
    this.flashNukeAlpha = 1.0;
    this.screenTrauma = Math.min(1.0, this.screenTrauma + 0.8);

    // Destroy all enemy bullets
    this.bullets = this.bullets.filter(b => b.isPlayer);

    // Heavy damage to all enemies on screen
    for (const enemy of this.enemies) {
      const dmg = enemy.isBoss ? 25 : 999;
      enemy.hp -= dmg;
      this.createExplosionCluster(enemy.x, enemy.y, 8, '#ffffff');

      if (enemy.hp <= 0) {
        this.destroyEnemy(enemy);
      }
    }

    this.addFloatingText('TACTICAL EMP DETONATED!', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2, '#ffffff', 1.5);
    this.notifyState();
  }

  /**
   * Main Engine Loop
   */
  public start() {
    this.lastTime = performance.now();
    const loop = (now: number) => {
      const dt = Math.min((now - this.lastTime) / 1000, 0.1);
      this.lastTime = now;

      this.update(dt, now);
      this.render(now);

      this.animFrameId = requestAnimationFrame(loop);
    };
    this.animFrameId = requestAnimationFrame(loop);
  }

  public stop() {
    if (this.animFrameId !== null) {
      cancelAnimationFrame(this.animFrameId);
      this.animFrameId = null;
    }
    sound.stopMusic();
  }

  /**
   * Update Physics and Game Logic
   */
  private update(dt: number, time: number) {
    // Scroll terrain
    const scrollSpeed = 80;
    this.groundScrollY = (this.groundScrollY + scrollSpeed * dt) % 64;
    this.cloudScrollY = (this.cloudScrollY + scrollSpeed * 0.4 * dt) % CANVAS_HEIGHT;

    // Screen Trauma Decay
    if (this.screenTrauma > 0) {
      this.screenTrauma = Math.max(0, this.screenTrauma - 1.2 * dt);
    }
    if (this.flashDamageAlpha > 0) {
      this.flashDamageAlpha = Math.max(0, this.flashDamageAlpha - 3.0 * dt);
    }
    if (this.flashNukeAlpha > 0) {
      this.flashNukeAlpha = Math.max(0, this.flashNukeAlpha - 2.0 * dt);
    }

    // Floating text update
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.y += ft.vy * dt;
      ft.alpha -= 0.6 * dt;
      if (ft.alpha <= 0) {
        this.floatingTexts.splice(i, 1);
      }
    }

    // Particles update
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.gravity) p.vy += p.gravity * dt;
      p.life -= dt;
      p.alpha = Math.max(0, p.life / p.maxLife);
      if (p.life <= 0) {
        this.particles.splice(i, 1);
      }
    }

    if (this.state !== 'PLAYING') {
      return;
    }

    // Combo timer decay
    if (this.stats.comboTimer > 0) {
      this.stats.comboTimer -= dt;
      if (this.stats.comboTimer <= 0) {
        this.stats.comboCount = 0;
      }
    }

    // Player Movement
    let moveDir = 0;
    if (this.keys['ArrowLeft'] || this.keys['KeyA']) moveDir -= 1;
    if (this.keys['ArrowRight'] || this.keys['KeyD']) moveDir += 1;

    this.player.vx = moveDir * this.player.speed;
    this.player.x += this.player.vx * dt;

    // Bounds clamp
    const halfW = this.player.width / 2;
    if (this.player.x < halfW + 6) this.player.x = halfW + 6;
    if (this.player.x > CANVAS_WIDTH - halfW - 6) this.player.x = CANVAS_WIDTH - halfW - 6;

    // Treads track animation
    if (moveDir !== 0) {
      this.player.treadOffset += moveDir * 180 * dt;
      // Kick up sand/dust particles
      if (Math.random() < 0.4) {
        this.particles.push({
          x: this.player.x + (moveDir > 0 ? -halfW : halfW),
          y: this.player.y + this.player.height * 0.4,
          vx: -moveDir * (Math.random() * 40 + 20),
          vy: -(Math.random() * 20 + 10),
          size: Math.random() * 3 + 2,
          color: '#d97706',
          alpha: 0.6,
          life: 0.35,
          maxLife: 0.35,
          gravity: 80,
          type: 'SMOKE',
        });
      }
    }

    // Barrel Recoil decay
    this.player.barrelRecoilL = Math.max(0, this.player.barrelRecoilL - 40 * dt);
    this.player.barrelRecoilR = Math.max(0, this.player.barrelRecoilR - 40 * dt);
    if (this.player.invulnerableTime > 0) {
      this.player.invulnerableTime = Math.max(0, this.player.invulnerableTime - dt);
    }

    // Player Shooting
    const wantsFire = this.keys['Space'] || this.keys['KeyZ'] || this.autoFire;
    this.player.isFiring = wantsFire;

    if (this.player.fireCooldown > 0) {
      this.player.fireCooldown -= dt;
    }

    if (wantsFire && this.player.fireCooldown <= 0) {
      this.firePlayerWeapon();
    }

    // Bullets update
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];

      // Homing missile logic
      if (b.isMissile && b.isPlayer) {
        let target: Enemy | null = null;
        if (this.enemies.length > 0) {
          target = this.enemies[0]; // Nearest or primary
        }
        if (target) {
          const dx = target.x - b.x;
          b.vx += Math.sign(dx) * 350 * dt;
        }

        // Rocket exhaust particle
        if (Math.random() < 0.6) {
          this.particles.push({
            x: b.x,
            y: b.y + 6,
            vx: (Math.random() - 0.5) * 20,
            vy: Math.random() * 40 + 30,
            size: 3,
            color: '#f97316',
            alpha: 0.8,
            life: 0.2,
            maxLife: 0.2,
            type: 'SPARK',
          });
        }
      }

      b.x += b.vx * dt;
      b.y += b.vy * dt;

      // Remove off-screen
      if (b.y < -30 || b.y > CANVAS_HEIGHT + 30 || b.x < -30 || b.x > CANVAS_WIDTH + 30) {
        this.bullets.splice(i, 1);
      }
    }

    // Powerups update
    for (let i = this.powerups.length - 1; i >= 0; i--) {
      const p = this.powerups[i];
      p.y += p.vy * dt;
      p.pulseTimer += dt;

      // Check pickup collision with player
      const dx = Math.abs(p.x - this.player.x);
      const dy = Math.abs(p.y - this.player.y);
      if (dx < (p.width + this.player.width) / 2 && dy < (p.height + this.player.height) / 2) {
        this.applyPowerup(p.type);
        this.powerups.splice(i, 1);
        continue;
      }

      if (p.y > CANVAS_HEIGHT + 40) {
        this.powerups.splice(i, 1);
      }
    }

    // Wave Spawning Logic
    this.updateWaveSpawning(dt);

    // Enemies update
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      e.age += dt;

      // Movement patterns
      if (e.isBoss) {
        // Boss swoops slowly into top position and hovers left-right
        if (e.y < 120) {
          e.y += e.speedY * dt;
        } else {
          e.x = CANVAS_WIDTH / 2 + Math.sin(e.age * 1.2) * (CANVAS_WIDTH * 0.32);
        }
      } else if (e.type === 'DIVE_BOMBER') {
        // Wide sine wave diving attack
        e.y += e.speedY * dt;
        e.x = e.initialX + Math.sin(e.age * 3.5) * 60;
      } else if (e.type === 'ACE_FIGHTER') {
        // High speed strafe + zig zag
        e.y += e.speedY * dt;
        e.x = e.initialX + Math.sin(e.age * 5.0) * 110;
      } else if (e.type === 'STEALTH_JET') {
        // Fast direct cut-through
        e.y += e.speedY * dt;
        e.x += e.speedX * dt;
      } else {
        // Standard Interceptor / Heavy Bomber
        e.y += e.speedY * dt;
        e.x += e.speedX * dt;
      }

      // Enemy firing logic
      e.fireCooldown -= dt;
      if (e.fireCooldown <= 0 && e.y > 20 && e.y < CANVAS_HEIGHT - 120) {
        this.enemyShoot(e);
      }

      // Despawn if fly past bottom
      if (e.y > CANVAS_HEIGHT + 80) {
        this.enemies.splice(i, 1);
      }
    }

    // Collisions: Player Bullets vs Enemies
    this.checkBulletCollisions();

    // Collisions: Enemy Bullets & Enemy Collisions vs Player Tank
    this.checkPlayerCollisions();

    // Check Wave Clear
    if (this.waveEnemiesSpawned >= this.waveEnemiesTotal && this.enemies.length === 0) {
      this.waveClearTimer += dt;
      if (this.waveClearTimer > 1.8) {
        this.completeWave();
      }
    }
  }

  private firePlayerWeapon() {
    this.stats.shotsFired++;
    const tier = this.player.weaponTier;
    const py = this.player.y - this.player.height / 2;
    sound.playShoot(tier);

    // Trigger barrel recoil
    if (Math.random() > 0.5) {
      this.player.barrelRecoilL = 6;
    } else {
      this.player.barrelRecoilR = 6;
    }

    // Shell casing particle ejected sideways
    this.particles.push({
      x: this.player.x + (Math.random() > 0.5 ? 8 : -8),
      y: this.player.y - 10,
      vx: (Math.random() * 60 + 40) * (Math.random() > 0.5 ? 1 : -1),
      vy: -(Math.random() * 50 + 40),
      size: 2,
      color: '#facc15',
      alpha: 1,
      life: 0.5,
      maxLife: 0.5,
      gravity: 300,
      type: 'SHELL_CASING',
    });

    if (tier === 1) {
      // Dual Standard Flak
      this.player.fireCooldown = 0.16;
      this.bullets.push(
        { id: Math.random(), x: this.player.x - 7, y: py, vx: 0, vy: -650, radius: 2.5, color: '#fef08a', damage: 1, isPlayer: true },
        { id: Math.random(), x: this.player.x + 7, y: py, vx: 0, vy: -650, radius: 2.5, color: '#fef08a', damage: 1, isPlayer: true }
      );
    } else if (tier === 2) {
      // Triple High-Velocity Gatling
      this.player.fireCooldown = 0.12;
      this.bullets.push(
        { id: Math.random(), x: this.player.x - 9, y: py, vx: -25, vy: -700, radius: 2.5, color: '#38bdf8', damage: 1, isPlayer: true },
        { id: Math.random(), x: this.player.x, y: py - 4, vx: 0, vy: -720, radius: 3.0, color: '#38bdf8', damage: 1.2, isPlayer: true },
        { id: Math.random(), x: this.player.x + 9, y: py, vx: 25, vy: -700, radius: 2.5, color: '#38bdf8', damage: 1, isPlayer: true }
      );
    } else if (tier === 3) {
      // Quad Heavy Vulcan with Flak Angles
      this.player.fireCooldown = 0.14;
      this.bullets.push(
        { id: Math.random(), x: this.player.x - 12, y: py, vx: -120, vy: -680, radius: 3, color: '#fbbf24', damage: 1.2, isPlayer: true },
        { id: Math.random(), x: this.player.x - 4, y: py, vx: -20, vy: -750, radius: 3, color: '#fbbf24', damage: 1.2, isPlayer: true },
        { id: Math.random(), x: this.player.x + 4, y: py, vx: 20, vy: -750, radius: 3, color: '#fbbf24', damage: 1.2, isPlayer: true },
        { id: Math.random(), x: this.player.x + 12, y: py, vx: 120, vy: -680, radius: 3, color: '#fbbf24', damage: 1.2, isPlayer: true }
      );
    } else if (tier === 4) {
      // Twin Plasma Beams + Micro-Missile
      this.player.fireCooldown = 0.15;
      this.bullets.push(
        { id: Math.random(), x: this.player.x - 6, y: py, vx: 0, vy: -820, radius: 3.5, color: '#c084fc', damage: 2.0, isPlayer: true },
        { id: Math.random(), x: this.player.x + 6, y: py, vx: 0, vy: -820, radius: 3.5, color: '#c084fc', damage: 2.0, isPlayer: true }
      );
      // Pod missile
      this.bullets.push(
        { id: Math.random(), x: this.player.x - 20, y: py + 8, vx: -80, vy: -450, radius: 3, color: '#ef4444', damage: 3.5, isPlayer: true, isMissile: true },
        { id: Math.random(), x: this.player.x + 20, y: py + 8, vx: 80, vy: -450, radius: 3, color: '#ef4444', damage: 3.5, isPlayer: true, isMissile: true }
      );
    } else {
      // Tier 5: Max Overdrive 5-Way Plasma + Twin Homing Missiles
      this.player.fireCooldown = 0.12;
      const angles = [-200, -100, 0, 100, 200];
      angles.forEach((ax, idx) => {
        this.bullets.push({
          id: Math.random(),
          x: this.player.x + (idx - 2) * 6,
          y: py,
          vx: ax,
          vy: -800,
          radius: 3.5,
          color: '#22d3ee',
          damage: 1.8,
          isPlayer: true,
        });
      });
      // Heavy twin missiles
      this.bullets.push(
        { id: Math.random(), x: this.player.x - 22, y: py + 6, vx: -100, vy: -480, radius: 3.5, color: '#ef4444', damage: 4.0, isPlayer: true, isMissile: true },
        { id: Math.random(), x: this.player.x + 22, y: py + 6, vx: 100, vy: -480, radius: 3.5, color: '#ef4444', damage: 4.0, isPlayer: true, isMissile: true }
      );
    }
  }

  private enemyShoot(e: Enemy) {
    sound.playEnemyShoot();
    const rateFactor = Math.max(0.6, 1.8 - this.stats.wave * 0.08);

    if (e.isBoss) {
      e.fireCooldown = 0.8 * rateFactor;
      // Boss fires 4-way flak fan or twin cluster bombs
      const count = 5;
      for (let i = 0; i < count; i++) {
        const angle = ((i - 2) * 0.3) + Math.PI / 2;
        this.bullets.push({
          id: Math.random(),
          x: e.x + (i - 2) * 20,
          y: e.y + e.height * 0.3,
          vx: Math.cos(angle) * 220,
          vy: Math.sin(angle) * 220,
          radius: 3.5,
          color: '#ef4444',
          damage: 1,
          isPlayer: false,
        });
      }
    } else if (e.type === 'DIVE_BOMBER') {
      // Drops a heavy gravity bomb with fin
      e.fireCooldown = 1.4 * rateFactor;
      this.bullets.push({
        id: Math.random(),
        x: e.x,
        y: e.y + e.height / 2,
        vx: 0,
        vy: 190,
        radius: 4,
        color: '#dc2626',
        damage: 1,
        isPlayer: false,
        isBomb: true,
      });
    } else if (e.type === 'HEAVY_BOMBER') {
      // Twin turret fire
      e.fireCooldown = 1.2 * rateFactor;
      this.bullets.push(
        { id: Math.random(), x: e.x - 16, y: e.y + 10, vx: -30, vy: 230, radius: 3, color: '#f59e0b', damage: 1, isPlayer: false },
        { id: Math.random(), x: e.x + 16, y: e.y + 10, vx: 30, vy: 230, radius: 3, color: '#f59e0b', damage: 1, isPlayer: false }
      );
    } else if (e.type === 'ACE_FIGHTER') {
      // Aimed fast tracer at player tank
      e.fireCooldown = 1.0 * rateFactor;
      const angle = Math.atan2(this.player.y - e.y, this.player.x - e.x);
      this.bullets.push({
        id: Math.random(),
        x: e.x,
        y: e.y + 12,
        vx: Math.cos(angle) * 290,
        vy: Math.sin(angle) * 290,
        radius: 3,
        color: '#ef4444',
        damage: 1,
        isPlayer: false,
      });
    } else {
      // Standard Interceptor
      e.fireCooldown = 1.6 * rateFactor;
      this.bullets.push({
        id: Math.random(),
        x: e.x,
        y: e.y + 10,
        vx: 0,
        vy: 240,
        radius: 2.5,
        color: '#eab308',
        damage: 1,
        isPlayer: false,
      });
    }
  }

  private updateWaveSpawning(dt: number) {
    if (this.waveEnemiesSpawned >= this.waveEnemiesTotal) return;

    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      if (this.bossActive) {
        if (this.bossAlarmTimer > 0) {
          this.bossAlarmTimer -= dt;
          return;
        }
        this.spawnBoss();
        this.waveEnemiesSpawned++;
      } else {
        this.spawnEnemyGroup();
        this.spawnTimer = Math.max(0.6, 2.2 - this.stats.wave * 0.12);
      }
    }
  }

  private spawnBoss() {
    const isValkyrie = this.stats.wave >= 6 && this.stats.wave % 6 === 0;
    const bossType: EnemyType = isValkyrie ? 'BOSS_VALKYRIE' : 'BOSS_BEHEMOTH';
    const bossHp = 120 + this.stats.wave * 40;

    const boss: Enemy = {
      id: Math.random(),
      type: bossType,
      x: CANVAS_WIDTH / 2,
      y: -80,
      width: isValkyrie ? 140 : 160,
      height: isValkyrie ? 80 : 90,
      hp: bossHp,
      maxHp: bossHp,
      speedY: 60,
      speedX: 0,
      initialX: CANVAS_WIDTH / 2,
      age: 0,
      fireCooldown: 2.0,
      scoreValue: 5000 * this.stats.wave,
      colorTheme: '#ef4444',
      isBoss: true,
      bossPhase: 1,
      bossMaxPhases: 3,
      dropRate: 1.0,
    };

    this.enemies.push(boss);
  }

  private spawnEnemyGroup() {
    const w = this.stats.wave;
    const types: EnemyType[] = ['INTERCEPTOR'];

    if (w >= 2) types.push('DIVE_BOMBER');
    if (w >= 4) types.push('STEALTH_JET');
    if (w >= 5) types.push('HEAVY_BOMBER', 'ACE_FIGHTER');

    const chosenType = types[Math.floor(Math.random() * types.length)];
    const groupCount = chosenType === 'HEAVY_BOMBER' ? 1 : Math.min(4, Math.floor(Math.random() * 3) + 1);

    const startX = Math.random() * (CANVAS_WIDTH - 120) + 60;

    for (let i = 0; i < groupCount; i++) {
      if (this.waveEnemiesSpawned >= this.waveEnemiesTotal) break;

      let speedY = 140 + Math.random() * 40;
      let hp = 1;
      let scoreVal = 100;
      let enemyW = 32;
      let enemyH = 32;

      if (chosenType === 'DIVE_BOMBER') {
        speedY = 120;
        hp = 2;
        scoreVal = 250;
        enemyW = 36;
        enemyH = 34;
      } else if (chosenType === 'STEALTH_JET') {
        speedY = 190;
        hp = 2;
        scoreVal = 400;
        enemyW = 34;
        enemyH = 32;
      } else if (chosenType === 'HEAVY_BOMBER') {
        speedY = 75;
        hp = 8 + Math.floor(w * 1.5);
        scoreVal = 1200;
        enemyW = 68;
        enemyH = 50;
      } else if (chosenType === 'ACE_FIGHTER') {
        speedY = 160;
        hp = 3;
        scoreVal = 600;
        enemyW = 36;
        enemyH = 36;
      }

      this.enemies.push({
        id: Math.random(),
        type: chosenType,
        x: startX + (i - (groupCount - 1) / 2) * 36,
        y: -40 - (i * 24),
        width: enemyW,
        height: enemyH,
        hp,
        maxHp: hp,
        speedY,
        speedX: (Math.random() - 0.5) * 40,
        initialX: startX + (i - (groupCount - 1) / 2) * 36,
        age: 0,
        fireCooldown: Math.random() * 1.5 + 0.5,
        scoreValue: scoreVal,
        colorTheme: '#38bdf8',
        dropRate: chosenType === 'HEAVY_BOMBER' ? 0.9 : 0.18,
      });

      this.waveEnemiesSpawned++;
    }
  }

  private checkBulletCollisions() {
    for (let bi = this.bullets.length - 1; bi >= 0; bi--) {
      const b = this.bullets[bi];
      if (!b.isPlayer) continue;

      for (let ei = this.enemies.length - 1; ei >= 0; ei--) {
        const e = this.enemies[ei];

        const dx = Math.abs(b.x - e.x);
        const dy = Math.abs(b.y - e.y);

        if (dx < (b.radius + e.width / 2) && dy < (b.radius + e.height / 2)) {
          // Hit registered!
          this.stats.shotsHit++;
          e.hp -= b.damage;

          // Spark particle on hit
          this.createSparkCluster(b.x, b.y, 4, '#fef08a');
          sound.playShieldHit();

          // Remove bullet
          this.bullets.splice(bi, 1);

          // Check enemy defeat
          if (e.hp <= 0) {
            this.destroyEnemy(e);
          }
          break;
        }
      }
    }
  }

  private destroyEnemy(e: Enemy) {
    const idx = this.enemies.indexOf(e);
    if (idx !== -1) {
      this.enemies.splice(idx, 1);
    }

    this.stats.enemiesDefeated++;
    if (e.isBoss) {
      this.stats.bossesDefeated++;
      this.screenTrauma = 1.0;
      sound.playExplosion('boss');
      this.createExplosionCluster(e.x, e.y, 35, '#ff0055');
    } else {
      const size = e.maxHp > 4 ? 'large' : e.maxHp > 1 ? 'medium' : 'small';
      sound.playExplosion(size);
      this.screenTrauma = Math.min(1.0, this.screenTrauma + (e.maxHp > 4 ? 0.45 : 0.2));
      this.createExplosionCluster(e.x, e.y, e.maxHp > 4 ? 20 : 12, '#f97316');
    }

    // Combo system
    this.stats.comboCount++;
    this.stats.comboTimer = 2.5;
    const mult = Math.min(5, Math.floor(this.stats.comboCount / 3) + 1);
    const earnedScore = e.scoreValue * mult;
    this.stats.score += earnedScore;

    // Check High Score
    if (this.stats.score > this.stats.highScore) {
      this.stats.highScore = this.stats.score;
      try {
        localStorage.setItem('flak_buster_highscore', this.stats.highScore.toString());
      } catch {
        // Ignored
      }
    }

    // Floating score text
    const comboText = mult > 1 ? ` x${mult}` : '';
    this.addFloatingText(`+${earnedScore}${comboText}`, e.x, e.y, mult > 2 ? '#f59e0b' : '#ffffff', 1.0);

    // Chance to drop powerup
    const dropRate = e.dropRate ?? 0.18;
    if (Math.random() < dropRate) {
      this.spawnPowerup(e.x, e.y);
    }

    this.notifyState();
  }

  private spawnPowerup(x: number, y: number) {
    const roll = Math.random();
    let type: PowerupType = 'WEAPON';

    if (roll < 0.4) {
      type = 'WEAPON';
    } else if (roll < 0.65) {
      type = 'SHIELD';
    } else if (roll < 0.8) {
      type = 'NUKE';
    } else if (roll < 0.92) {
      type = 'REPAIR';
    } else {
      type = 'MEDAL';
    }

    this.powerups.push({
      id: Math.random(),
      type,
      x,
      y,
      width: 22,
      height: 22,
      vy: 65,
      pulseTimer: 0,
    });
  }

  private applyPowerup(type: PowerupType) {
    sound.playPowerup();

    switch (type) {
      case 'WEAPON':
        if (this.player.weaponTier < 5) {
          this.player.weaponTier++;
          this.addFloatingText(`WEAPON UPGRADE! [TIER ${this.player.weaponTier}]`, this.player.x, this.player.y - 40, '#facc15', 1.2);
        } else {
          this.stats.score += 2000;
          this.addFloatingText('MAX POWER BONUS +2000', this.player.x, this.player.y - 40, '#22d3ee', 1.2);
        }
        break;
      case 'SHIELD':
        this.player.shieldHp = 2;
        this.addFloatingText('ENERGY SHIELD ACTIVE!', this.player.x, this.player.y - 40, '#06b6d4', 1.2);
        break;
      case 'NUKE':
        this.player.nukes = Math.min(5, this.player.nukes + 1);
        this.addFloatingText('+1 TACTICAL EMP BOMB', this.player.x, this.player.y - 40, '#ef4444', 1.2);
        break;
      case 'REPAIR':
        if (this.player.armor < this.player.maxArmor) {
          this.player.armor++;
          this.addFloatingText('ARMOR REPAIRED!', this.player.x, this.player.y - 40, '#22c55e', 1.2);
        } else {
          this.stats.score += 1500;
          this.addFloatingText('FULL ARMOR BONUS +1500', this.player.x, this.player.y - 40, '#22c55e', 1.2);
        }
        break;
      case 'MEDAL':
        this.stats.score += 3000;
        this.addFloatingText('ACE MEDAL +3000!', this.player.x, this.player.y - 40, '#fbbf24', 1.3);
        break;
    }

    this.notifyState();
  }

  private checkPlayerCollisions() {
    if (this.player.invulnerableTime > 0) return;

    const pw = this.player.width * 0.75;
    const ph = this.player.height * 0.75;

    // Check Enemy Bullets
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      if (b.isPlayer) continue;

      const dx = Math.abs(b.x - this.player.x);
      const dy = Math.abs(b.y - this.player.y);

      if (dx < (b.radius + pw / 2) && dy < (b.radius + ph / 2)) {
        this.bullets.splice(i, 1);
        this.damagePlayer();
        break;
      }
    }

    // Check Enemy Aircraft Kamikaze / Ram
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      const dx = Math.abs(e.x - this.player.x);
      const dy = Math.abs(e.y - this.player.y);

      if (dx < (e.width + pw) / 2 && dy < (e.height + ph) / 2) {
        if (!e.isBoss) {
          e.hp = 0;
          this.destroyEnemy(e);
        }
        this.damagePlayer();
        break;
      }
    }
  }

  private damagePlayer() {
    // Shield absorption
    if (this.player.shieldHp > 0) {
      this.player.shieldHp--;
      sound.playShieldHit();
      this.screenTrauma = 0.35;
      this.addFloatingText('SHIELD DEFLECTED!', this.player.x, this.player.y - 30, '#06b6d4', 1.0);
      return;
    }

    // Hull damage
    this.player.armor--;
    sound.playHit();
    this.screenTrauma = 0.75;
    this.flashDamageAlpha = 0.6;
    this.player.invulnerableTime = 1.5;

    // Downgrade weapon slightly on hit (arcade classic penalty)
    if (this.player.weaponTier > 1) {
      this.player.weaponTier--;
    }

    if (this.player.armor <= 0) {
      // Lose Life
      this.player.lives--;
      sound.playExplosion('large');
      this.createExplosionCluster(this.player.x, this.player.y, 24, '#ef4444');

      if (this.player.lives <= 0) {
        this.gameOver();
      } else {
        // Respawn tank
        this.player.armor = this.player.maxArmor;
        this.player.invulnerableTime = 2.5;
        this.player.x = CANVAS_WIDTH / 2;
        this.addFloatingText('TANK DESTROYED - REINFORCING!', CANVAS_WIDTH / 2, CANVAS_HEIGHT - 90, '#ef4444', 1.2);
      }
    }

    this.notifyState();
  }

  private completeWave() {
    sound.playPowerup();
    this.stats.score += 1000 * this.stats.wave;
    this.addFloatingText(`WAVE ${this.stats.wave} CLEARED!`, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 40, '#22c55e', 1.5);
    this.addFloatingText(`+${1000 * this.stats.wave} DEFENSE BONUS`, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2, '#fef08a', 1.2);

    // Auto repair 1 armor if damaged
    if (this.player.armor < this.player.maxArmor) {
      this.player.armor++;
    }

    this.startWave(this.stats.wave + 1);
    this.notifyState();
  }

  private gameOver() {
    this.state = 'GAME_OVER';
    sound.stopMusic();
    sound.playGameOver();
    this.screenTrauma = 0.9;
    this.notifyState();
  }

  private createExplosionCluster(x: number, y: number, count: number, baseColor: string) {
    const colors = [baseColor, '#f97316', '#eab308', '#ffffff', '#27272a'];
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 180 + 40;
      this.particles.push({
        x: x + (Math.random() - 0.5) * 16,
        y: y + (Math.random() - 0.5) * 16,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: Math.random() * 5 + 3,
        color: colors[Math.floor(Math.random() * colors.length)],
        alpha: 1,
        life: Math.random() * 0.4 + 0.25,
        maxLife: 0.65,
        gravity: 80,
        type: 'PIXEL',
      });
    }

    // Blast smoke ring
    for (let i = 0; i < 4; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 10,
        y: y + (Math.random() - 0.5) * 10,
        vx: (Math.random() - 0.5) * 40,
        vy: -Math.random() * 30,
        size: Math.random() * 12 + 10,
        color: '#3f3f46',
        alpha: 0.7,
        life: 0.7,
        maxLife: 0.7,
        type: 'SMOKE',
      });
    }
  }

  private createSparkCluster(x: number, y: number, count: number, color: string) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 100 + 30;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 2,
        color,
        alpha: 1,
        life: 0.2,
        maxLife: 0.2,
        type: 'SPARK',
      });
    }
  }

  private addFloatingText(text: string, x: number, y: number, color: string, scale: number = 1.0) {
    this.floatingTexts.push({
      id: Math.random(),
      text,
      x,
      y,
      vy: -40,
      alpha: 1.0,
      color,
      scale,
    });
  }

  private notifyState() {
    if (this.onStateChange) {
      this.onStateChange(this.state, { ...this.stats }, { ...this.player });
    }
  }

  /**
   * Render Pipeline
   */
  private render(time: number) {
    const ctx = this.ctx;

    // Apply Screen Shake Camera Offset
    ctx.save();
    if (this.screenTrauma > 0) {
      const shakeMag = this.screenTrauma * this.screenTrauma * 16;
      const offsetX = (Math.random() * 2 - 1) * shakeMag;
      const offsetY = (Math.random() * 2 - 1) * shakeMag;
      ctx.translate(offsetX, offsetY);
    }

    // 1. Draw Ground / Scrolling Battlefield
    this.renderGround(ctx);

    // 2. Draw Ground Features / Sandbag Trenches / Runway Markings
    this.renderGroundFeatures(ctx);

    // 3. Draw Powerups
    for (const p of this.powerups) {
      SpriteRenderer.drawPowerup(ctx, p, time);
    }

    // 4. Draw Player Anti-Air Tank
    if (this.state === 'PLAYING' || this.state === 'PAUSED') {
      SpriteRenderer.drawPlayerTank(ctx, this.player, time);
    }

    // 5. Draw Enemies & Boss
    for (const e of this.enemies) {
      SpriteRenderer.drawEnemy(ctx, e, time);
    }

    // 6. Draw Bullets & Ordnance
    for (const b of this.bullets) {
      SpriteRenderer.drawBullet(ctx, b, time);
    }

    // 7. Draw Particles & Explosions
    this.renderParticles(ctx);

    // 8. Draw High-Altitude Cloud Shadows
    this.renderClouds(ctx);

    // 9. Floating Text
    this.renderFloatingText(ctx);

    // 10. Damage & Nuke Overlays
    if (this.flashDamageAlpha > 0) {
      ctx.fillStyle = `rgba(239, 68, 68, ${this.flashDamageAlpha})`;
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    }
    if (this.flashNukeAlpha > 0) {
      ctx.fillStyle = `rgba(255, 255, 255, ${this.flashNukeAlpha})`;
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    }

    // 11. In-Canvas HUD
    this.renderHUD(ctx, time);

    // 12. State Specific Overlays (Start / Pause / Game Over)
    if (this.state === 'START') {
      this.renderStartScreen(ctx, time);
    } else if (this.state === 'PAUSED') {
      this.renderPauseScreen(ctx);
    } else if (this.state === 'GAME_OVER') {
      this.renderGameOverScreen(ctx, time);
    }

    ctx.restore();
  }

  private renderGround(ctx: CanvasRenderingContext2D) {
    // 90s Desert Airfield / Warzone Terrain Grid
    ctx.fillStyle = '#181512'; // Deep arid desert brown/black
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Scrolling terrain grid lines (Authentic arcade tactical display)
    ctx.strokeStyle = '#29221d';
    ctx.lineWidth = 1;

    const gridSize = 32;
    const offsetY = this.groundScrollY;

    for (let x = 0; x < CANVAS_WIDTH; x += gridSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, CANVAS_HEIGHT);
      ctx.stroke();
    }

    for (let y = -gridSize; y < CANVAS_HEIGHT + gridSize; y += gridSize) {
      const curY = y + offsetY;
      ctx.beginPath();
      ctx.moveTo(0, curY);
      ctx.lineTo(CANVAS_WIDTH, curY);
      ctx.stroke();
    }

    // Center military airstrip runway
    const runwayW = 120;
    const runwayX = (CANVAS_WIDTH - runwayW) / 2;

    ctx.fillStyle = '#1c1917';
    ctx.fillRect(runwayX, 0, runwayW, CANVAS_HEIGHT);

    // Runway edge borders
    ctx.fillStyle = '#44403c';
    ctx.fillRect(runwayX, 0, 4, CANVAS_HEIGHT);
    ctx.fillRect(runwayX + runwayW - 4, 0, 4, CANVAS_HEIGHT);

    // Runway taxiway edge runway lights (pulsing yellow/cyan)
    const lightSpacing = 48;
    for (let y = -lightSpacing; y < CANVAS_HEIGHT + lightSpacing; y += lightSpacing) {
      const curY = y + offsetY;
      ctx.fillStyle = '#eab308';
      ctx.fillRect(runwayX - 3, curY, 3, 3);
      ctx.fillRect(runwayX + runwayW, curY, 3, 3);
    }

    // Runway Center Dashed Line
    ctx.fillStyle = '#e2e8f0';
    for (let y = -lightSpacing; y < CANVAS_HEIGHT + lightSpacing; y += lightSpacing) {
      const curY = y + offsetY;
      ctx.fillRect(CANVAS_WIDTH / 2 - 2, curY, 4, 20);
    }

    // Defense baseline trench where the tank rolls
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, CANVAS_HEIGHT - 65, CANVAS_WIDTH, 4);
    ctx.fillStyle = '#334155';
    ctx.fillRect(0, CANVAS_HEIGHT - 61, CANVAS_WIDTH, 2);
  }

  private renderGroundFeatures(ctx: CanvasRenderingContext2D) {
    for (const gf of this.groundFeatures) {
      const curY = (gf.y + this.groundScrollY * 2) % (CANVAS_HEIGHT + 100);
      if (gf.type === 'CRATER') {
        ctx.fillStyle = '#0a0806';
        ctx.beginPath();
        ctx.arc(gf.x, curY, gf.size / 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#362b20';
        ctx.stroke();
      } else if (gf.type === 'DESERT_ROCK') {
        ctx.fillStyle = '#443425';
        ctx.fillRect(gf.x, curY, gf.size, gf.size * 0.7);
      }
    }
  }

  private renderParticles(ctx: CanvasRenderingContext2D) {
    for (const p of this.particles) {
      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;

      if (p.type === 'SMOKE') {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      }
      ctx.restore();
    }
  }

  private renderClouds(ctx: CanvasRenderingContext2D) {
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.18)'; // Translucent cloud shadow
    const cy = this.cloudScrollY;

    // Cloud shadow 1
    ctx.beginPath();
    ctx.ellipse(120, cy, 90, 45, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cloud shadow 2
    ctx.beginPath();
    ctx.ellipse(360, (cy + 300) % CANVAS_HEIGHT, 110, 55, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  private renderFloatingText(ctx: CanvasRenderingContext2D) {
    for (const ft of this.floatingTexts) {
      ctx.save();
      ctx.globalAlpha = ft.alpha;
      ctx.fillStyle = ft.color;
      ctx.font = `bold ${Math.floor(10 * ft.scale)}px "Press Start 2P", monospace`;
      ctx.textAlign = 'center';
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }
  }

  private renderHUD(ctx: CanvasRenderingContext2D, time: number) {
    ctx.save();
    ctx.font = '10px "Press Start 2P", monospace';

    // Top HUD Bar background
    ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
    ctx.fillRect(0, 0, CANVAS_WIDTH, 28);
    ctx.fillStyle = '#334155';
    ctx.fillRect(0, 27, CANVAS_WIDTH, 1);

    // 1UP Score
    ctx.fillStyle = '#38bdf8'; // Cyan
    ctx.fillText('1UP', 10, 18);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(this.stats.score.toString().padStart(6, '0'), 50, 18);

    // HIGH SCORE
    ctx.fillStyle = '#ef4444'; // Red
    ctx.fillText('HI', 160, 18);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(this.stats.highScore.toString().padStart(6, '0'), 190, 18);

    // WAVE
    ctx.fillStyle = '#eab308'; // Amber
    ctx.fillText(`W:${this.stats.wave}`, 300, 18);

    // TACTICAL NUKES (Bomb icons)
    ctx.fillStyle = '#ef4444';
    ctx.fillText('B:', 365, 18);
    for (let i = 0; i < this.player.nukes; i++) {
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(390 + i * 11, 10, 8, 8);
    }

    // BOTTOM STATUS STRIP (Armor & Lives)
    ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
    ctx.fillRect(0, CANVAS_HEIGHT - 22, CANVAS_WIDTH, 22);
    ctx.fillStyle = '#334155';
    ctx.fillRect(0, CANVAS_HEIGHT - 22, CANVAS_WIDTH, 1);

    // LIVES (Icons of little green tanks)
    ctx.fillStyle = '#22c55e';
    ctx.fillText('LIVES:', 10, CANVAS_HEIGHT - 8);
    for (let i = 0; i < this.player.lives; i++) {
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(75 + i * 14, CANVAS_HEIGHT - 17, 10, 8);
    }

    // ARMOR BARS
    ctx.fillStyle = '#38bdf8';
    ctx.fillText('ARMOR:', 140, CANVAS_HEIGHT - 8);
    for (let i = 0; i < this.player.maxArmor; i++) {
      ctx.fillStyle = i < this.player.armor ? '#22c55e' : '#27272a';
      ctx.fillRect(215 + i * 16, CANVAS_HEIGHT - 17, 12, 8);
    }

    // WEAPON TIER
    ctx.fillStyle = '#f59e0b';
    ctx.fillText(`PWR: Lv.${this.player.weaponTier}`, 310, CANVAS_HEIGHT - 8);

    // SHIELD STATUS
    if (this.player.shieldHp > 0) {
      ctx.fillStyle = '#06b6d4';
      ctx.fillText('SHD:OK', 405, CANVAS_HEIGHT - 8);
    }

    // COMBO MULTIPLIER (If active)
    if (this.stats.comboCount > 1 && this.stats.comboTimer > 0) {
      const mult = Math.min(5, Math.floor(this.stats.comboCount / 3) + 1);
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 12px "Press Start 2P", monospace';
      ctx.textAlign = 'right';
      ctx.fillText(`${mult}x COMBO`, CANVAS_WIDTH - 12, 48);
    }

    // BOSS HEALTH BAR (If Boss Active)
    const boss = this.enemies.find(e => e.isBoss);
    if (boss) {
      const barW = CANVAS_WIDTH - 60;
      const barH = 10;
      const bx = 30;
      const by = 36;
      const ratio = Math.max(0, boss.hp / boss.maxHp);

      ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
      ctx.fillRect(bx, by, barW, barH);
      ctx.fillStyle = ratio > 0.4 ? '#ef4444' : (Math.floor(time / 100) % 2 === 0 ? '#ff0000' : '#ffffff');
      ctx.fillRect(bx, by, barW * ratio, barH);
      ctx.strokeStyle = '#ffffff';
      ctx.strokeRect(bx, by, barW, barH);

      ctx.font = '9px "Press Start 2P", monospace';
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.fillText(boss.type === 'BOSS_VALKYRIE' ? 'BOSS: SHADOW VALKYRIE' : 'BOSS: BEHEMOTH-94', CANVAS_WIDTH / 2, by + 8);
    }

    ctx.restore();
  }

  private renderStartScreen(ctx: CanvasRenderingContext2D, time: number) {
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.75)';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Retro Arcade Logo with neon glow
    const titleY = 160;
    ctx.font = 'bold 26px "Press Start 2P", monospace';
    ctx.textAlign = 'center';

    // Shadow / outline
    ctx.fillStyle = '#ef4444';
    ctx.fillText('FLAK BUSTER', CANVAS_WIDTH / 2 + 3, titleY + 3);
    ctx.fillStyle = '#06b6d4';
    ctx.fillText('FLAK BUSTER', CANVAS_WIDTH / 2, titleY);

    ctx.font = 'bold 16px "Press Start 2P", monospace';
    ctx.fillStyle = '#fde047';
    ctx.fillText("'94 DEFENSE", CANVAS_WIDTH / 2, titleY + 34);

    // Subtitle
    ctx.font = '10px "Press Start 2P", monospace';
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('GROUND-TO-AIR ARCADE SHMUP', CANVAS_WIDTH / 2, titleY + 62);

    // Demo Pixel Tank in Center
    const previewTank: PlayerTank = {
      ...this.player,
      x: CANVAS_WIDTH / 2,
      y: titleY + 115,
      shieldHp: 2,
      weaponTier: 3,
    };
    SpriteRenderer.drawPlayerTank(ctx, previewTank, time);

    // Flashing "INSERT COIN" / "PRESS SPACE TO START"
    if (Math.floor(time / 450) % 2 === 0) {
      ctx.font = 'bold 13px "Press Start 2P", monospace';
      ctx.fillStyle = '#22c55e';
      ctx.fillText('PRESS SPACE TO START', CANVAS_WIDTH / 2, titleY + 190);
    } else {
      ctx.font = 'bold 13px "Press Start 2P", monospace';
      ctx.fillStyle = '#38bdf8';
      ctx.fillText('INSERT COIN · PLAY NOW', CANVAS_WIDTH / 2, titleY + 190);
    }

    // Instructions Box
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(36, titleY + 225, CANVAS_WIDTH - 72, 140);
    ctx.strokeStyle = '#475569';
    ctx.strokeRect(36, titleY + 225, CANVAS_WIDTH - 72, 140);

    ctx.font = '9px "Press Start 2P", monospace';
    ctx.fillStyle = '#e2e8f0';
    ctx.textAlign = 'left';
    const leftPad = 50;
    ctx.fillText('CONTROLS:', leftPad, titleY + 250);
    ctx.fillStyle = '#38bdf8';
    ctx.fillText('◄ ► / A D  : MOVE TANK', leftPad, titleY + 270);
    ctx.fillText('SPACEBAR   : FIRE FLAK CANNON', leftPad, titleY + 290);
    ctx.fillText('B / X / E  : DETONATE EMP BOMB', leftPad, titleY + 310);
    ctx.fillText('P / M      : PAUSE / MUTE SOUND', leftPad, titleY + 330);
    ctx.fillText('TOUCH / PAD: MOBILE CONTROLS', leftPad, titleY + 350);

    ctx.restore();
  }

  private renderPauseScreen(ctx: CanvasRenderingContext2D) {
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    ctx.font = 'bold 22px "Press Start 2P", monospace';
    ctx.fillStyle = '#fde047';
    ctx.textAlign = 'center';
    ctx.fillText('TACTICAL PAUSE', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 20);

    ctx.font = '10px "Press Start 2P", monospace';
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText('PRESS [ P ] TO RESUME MISSION', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 20);

    ctx.restore();
  }

  private renderGameOverScreen(ctx: CanvasRenderingContext2D, time: number) {
    ctx.save();
    ctx.fillStyle = 'rgba(10, 10, 10, 0.88)';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    ctx.font = 'bold 26px "Press Start 2P", monospace';
    ctx.fillStyle = '#ef4444';
    ctx.textAlign = 'center';
    ctx.fillText('GAME OVER', CANVAS_WIDTH / 2, 170);

    // Final Stats Box
    ctx.fillStyle = '#18181b';
    ctx.fillRect(40, 210, CANVAS_WIDTH - 80, 200);
    ctx.strokeStyle = '#3f3f46';
    ctx.strokeRect(40, 210, CANVAS_WIDTH - 80, 200);

    ctx.font = '11px "Press Start 2P", monospace';
    ctx.textAlign = 'left';
    const lx = 60;
    const rx = CANVAS_WIDTH - 60;

    ctx.fillStyle = '#38bdf8';
    ctx.fillText('FINAL SCORE:', lx, 250);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(this.stats.score.toString(), rx, 250);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#f59e0b';
    ctx.fillText('HIGH SCORE:', lx, 280);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(this.stats.highScore.toString(), rx, 280);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText('WAVE REACHED:', lx, 310);
    ctx.textAlign = 'right';
    ctx.fillText(`${this.stats.wave}`, rx, 310);

    ctx.textAlign = 'left';
    ctx.fillText('PLANES DOWNED:', lx, 340);
    ctx.textAlign = 'right';
    ctx.fillText(`${this.stats.enemiesDefeated}`, rx, 340);

    ctx.textAlign = 'left';
    ctx.fillText('BOSSES TAKEN:', lx, 370);
    ctx.textAlign = 'right';
    ctx.fillText(`${this.stats.bossesDefeated}`, rx, 370);

    // Blinking Continue Prompt
    if (Math.floor(time / 450) % 2 === 0) {
      ctx.font = 'bold 12px "Press Start 2P", monospace';
      ctx.fillStyle = '#22c55e';
      ctx.textAlign = 'center';
      ctx.fillText('PRESS SPACE TO PLAY AGAIN', CANVAS_WIDTH / 2, 455);
    }

    ctx.restore();
  }
}
