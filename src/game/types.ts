/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Flak Buster '94 - Type Definitions
 */

export type GameState = 'START' | 'PLAYING' | 'PAUSED' | 'WAVE_CLEAR' | 'GAME_OVER';

export type WeaponType = 
  | 'STANDARD_FLAK' 
  | 'TRIPLE_GATLING' 
  | 'QUAD_VULCAN' 
  | 'PLASMA_SPREAD' 
  | 'MISSILE_BARRAGE';

export type EnemyType = 
  | 'INTERCEPTOR'    // Fast scout, swoops in V-formations
  | 'DIVE_BOMBER'    // Swoops in sine waves, drops heavy bombs
  | 'STEALTH_JET'    // Cloaks momentarily, fires fast laser tracers
  | 'HEAVY_BOMBER'   // Huge multi-hit flying fortress with turrets
  | 'ACE_FIGHTER'    // Crimson agile fighter, strafes horizontally
  | 'BOSS_BEHEMOTH'  // Wave 3, 6 Boss: Giant multi-part air dreadnought
  | 'BOSS_VALKYRIE'; // Wave 9+ Boss: Supersonic stealth command ship

export type PowerupType = 
  | 'WEAPON'  // Upgrade weapon tier
  | 'SHIELD'  // Energy shield absorbing 2 hits
  | 'NUKE'    // Screen-clearing EMP bomb
  | 'REPAIR'  // Restores 1 Armor point
  | 'MEDAL';  // 2,500 bonus points with combo boost

export interface PlayerTank {
  x: number;
  y: number;
  width: number;
  height: number;
  speed: number;
  vx: number;
  armor: number;
  maxArmor: number;
  lives: number;
  shieldHp: number;
  maxShieldHp: number;
  weapon: WeaponType;
  weaponTier: number; // 1 to 5
  nukes: number;
  fireCooldown: number;
  barrelRecoilL: number;
  barrelRecoilR: number;
  invulnerableTime: number; // i-frames after taking damage
  treadOffset: number;
  isFiring: boolean;
}

export interface Enemy {
  id: number;
  type: EnemyType;
  x: number;
  y: number;
  width: number;
  height: number;
  hp: number;
  maxHp: number;
  speedY: number;
  speedX: number;
  initialX: number;
  age: number;
  fireCooldown: number;
  scoreValue: number;
  colorTheme: string;
  isBoss?: boolean;
  bossPhase?: number;
  bossMaxPhases?: number;
  subParts?: BossPart[];
  wingAngle?: number;
  dropRate?: number;
}

export interface BossPart {
  name: string;
  offsetX: number;
  offsetY: number;
  width: number;
  height: number;
  hp: number;
  maxHp: number;
  isDestroyed: boolean;
  score: number;
}

export interface Bullet {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  damage: number;
  isPlayer: boolean;
  isMissile?: boolean;
  isBomb?: boolean;
  targetId?: number; // For homing missiles
  lifeTime?: number;
  blastRadius?: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  maxLife: number;
  life: number;
  gravity?: number;
  type?: 'PIXEL' | 'SMOKE' | 'SPARK' | 'BLAST_RING' | 'SHELL_CASING';
}

export interface Powerup {
  id: number;
  type: PowerupType;
  x: number;
  y: number;
  width: number;
  height: number;
  vy: number;
  pulseTimer: number;
}

export interface FloatingText {
  id: number;
  text: string;
  x: number;
  y: number;
  vy: number;
  alpha: number;
  color: string;
  scale: number;
}

export interface GroundFeature {
  x: number;
  y: number;
  type: 'CRATER' | 'RUNWAY_STRIPE' | 'BUNKER' | 'DESERT_ROCK' | 'TRENCH';
  size: number;
}

export interface GameStats {
  score: number;
  highScore: number;
  wave: number;
  enemiesDefeated: number;
  bossesDefeated: number;
  accuracy: number;
  shotsFired: number;
  shotsHit: number;
  comboCount: number;
  comboTimer: number;
}
