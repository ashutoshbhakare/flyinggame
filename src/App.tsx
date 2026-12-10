/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Flak Buster '94: Retro 8-Bit Anti-Air Arcade Experience
 */

import React, { useEffect, useRef, useState, useCallback } from 'react';
import { 
  Volume2, 
  VolumeX, 
  Tv, 
  Download, 
  RotateCcw, 
  Pause, 
  Play, 
  Bomb, 
  Zap, 
  Shield, 
  Crosshair, 
  BookOpen, 
  Info, 
  Award,
  ChevronRight,
  Flame,
  Radio,
  Gamepad2
} from 'lucide-react';
import { FlakBusterEngine, CANVAS_WIDTH, CANVAS_HEIGHT } from './game/engine';
import { GameState, GameStats, PlayerTank } from './game/types';
import { sound } from './game/sound';

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<FlakBusterEngine | null>(null);

  // Synchronized Engine States
  const [gameState, setGameState] = useState<GameState>('START');
  const [stats, setStats] = useState<GameStats>({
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
  });
  const [player, setPlayer] = useState<PlayerTank>({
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
  });

  // UI Settings & Modals
  const [crtEffect, setCrtEffect] = useState<boolean>(true);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [autoFire, setAutoFire] = useState<boolean>(true);
  const [activeModal, setActiveModal] = useState<'NONE' | 'INTEL' | 'ARSENAL' | 'STANDALONE_CODE'>('NONE');

  // Initialize Canvas & Engine
  useEffect(() => {
    if (!canvasRef.current) return;

    const engine = new FlakBusterEngine(canvasRef.current, (newState, newStats, newPlayer) => {
      setGameState(newState);
      setStats(newStats);
      setPlayer(newPlayer);
    });

    engine.autoFire = autoFire;
    engineRef.current = engine;
    engine.start();

    return () => {
      engine.stop();
    };
  }, []);

  // Update auto-fire when toggled
  useEffect(() => {
    if (engineRef.current) {
      engineRef.current.autoFire = autoFire;
    }
  }, [autoFire]);

  // Audio mute toggle
  const handleToggleMute = useCallback(() => {
    const muted = sound.toggleMute();
    setIsMuted(muted);
  }, []);

  // Virtual Gamepad Handlers (for Touch & Click)
  const handleVirtualDown = (code: string) => {
    if (engineRef.current) {
      engineRef.current.setVirtualKey(code, true);
    }
    // Haptic buzz on mobile devices if available
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(15);
    }
  };

  const handleVirtualUp = (code: string) => {
    if (engineRef.current) {
      engineRef.current.setVirtualKey(code, false);
    }
  };

  // Download Standalone HTML file
  const handleDownloadStandalone = () => {
    const link = document.createElement('a');
    link.href = '/flak-buster-94-standalone.html';
    link.download = 'flak-buster-94-standalone.html';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-slate-100 flex flex-col font-mono selection:bg-amber-500 selection:text-black">
      {/* 1. TOP BAR CONTRACT */}
      <header className="border-b border-zinc-800 bg-zinc-900/90 backdrop-blur px-4 md:px-8 py-3.5 flex items-center justify-between gap-8 sticky top-0 z-40">
        {/* Zone 1: Single Brand Wordmark */}
        <div className="flex items-center gap-3 whitespace-nowrap shrink-0">
          <div className="w-3 h-3 bg-amber-500 rounded-none shadow-[0_0_8px_#f59e0b] animate-pulse" />
          <span className="font-['Press_Start_2P'] text-sm md:text-base tracking-wider text-amber-400">
            FLAK BUSTER &apos;94
          </span>
        </div>

        {/* Zone 2: Navigation Links */}
        <nav className="hidden md:flex items-center gap-6 text-xs text-zinc-400 font-sans font-medium">
          <button 
            onClick={() => setActiveModal('INTEL')}
            className="hover:text-amber-400 transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer"
          >
            <Radio className="w-3.5 h-3.5 text-cyan-400" />
            Aircraft Intel
          </button>
          <button 
            onClick={() => setActiveModal('ARSENAL')}
            className="hover:text-amber-400 transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer"
          >
            <Zap className="w-3.5 h-3.5 text-amber-400" />
            Tank Arsenal
          </button>
          <button 
            onClick={() => setActiveModal('STANDALONE_CODE')}
            className="hover:text-amber-400 transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5 text-emerald-400" />
            Dev & Architecture
          </button>
        </nav>

        {/* Zone 3: 1 Primary Action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={handleDownloadStandalone}
            className="flex items-center gap-2 px-3.5 py-1.5 text-xs font-semibold bg-amber-500 text-zinc-950 rounded hover:bg-amber-400 active:scale-95 transition-all shadow-[0_0_12px_rgba(245,158,11,0.3)] whitespace-nowrap shrink-0 cursor-pointer"
            title="Download full standalone HTML file"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Standalone HTML</span>
          </button>
        </div>
      </header>

      {/* 2. MAIN RETRO ARCADE ARENA */}
      <main className="flex-1 flex flex-col items-center justify-center p-3 md:p-6 lg:p-8 max-w-7xl mx-auto w-full">
        <div className="w-full flex flex-col lg:flex-row items-center lg:items-start justify-center gap-6">

          {/* LEFT: TACTICAL CONTROL RACK (Desktop quick stats & shortcuts) */}
          <aside className="w-full lg:w-72 flex flex-col gap-4 order-2 lg:order-1">
            {/* Mission Telemetry Box */}
            <div className="bg-zinc-900 border border-zinc-800 rounded p-4 shadow-xl">
              <div className="flex items-center justify-between pb-2 border-b border-zinc-800">
                <span className="text-[10px] uppercase font-['Press_Start_2P'] text-cyan-400">DEFENSE STATS</span>
                <span className="text-xs text-zinc-400">SECTOR 7</span>
              </div>
              <div className="mt-3 space-y-2.5 text-xs font-sans">
                <div className="flex justify-between items-center text-zinc-300">
                  <span className="text-zinc-500">Threat Level:</span>
                  <span className="font-mono font-bold text-amber-400">WAVE {stats.wave}</span>
                </div>
                <div className="flex justify-between items-center text-zinc-300">
                  <span className="text-zinc-500">Planes Intercepted:</span>
                  <span className="font-mono text-emerald-400">{stats.enemiesDefeated}</span>
                </div>
                <div className="flex justify-between items-center text-zinc-300">
                  <span className="text-zinc-500">Dreadnoughts Downed:</span>
                  <span className="font-mono text-red-400">{stats.bossesDefeated}</span>
                </div>
                <div className="flex justify-between items-center text-zinc-300">
                  <span className="text-zinc-500">Active Weapon:</span>
                  <span className="font-mono text-cyan-300">
                    {player.weaponTier === 1 && 'Dual 30mm Flak'}
                    {player.weaponTier === 2 && 'Triple Gatling'}
                    {player.weaponTier === 3 && 'Quad Vulcan Spread'}
                    {player.weaponTier === 4 && 'Plasma + Micro-Missile'}
                    {player.weaponTier >= 5 && 'Overdrive 5-Way Plasma'}
                  </span>
                </div>
              </div>

              {/* Tactical EMP bombs remaining */}
              <div className="mt-4 pt-3 border-t border-zinc-800">
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="text-zinc-400 flex items-center gap-1">
                    <Bomb className="w-3 h-3 text-red-400" /> Tactical EMPs
                  </span>
                  <span className="font-mono font-bold text-red-400">{player.nukes} / 5</span>
                </div>
                <div className="flex gap-1.5">
                  {[...Array(5)].map((_, i) => (
                    <div 
                      key={i} 
                      className={`h-2 flex-1 rounded-xs transition-colors ${
                        i < player.nukes ? 'bg-red-500 shadow-[0_0_6px_#ef4444]' : 'bg-zinc-800'
                      }`} 
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Quick Controls Card */}
            <div className="bg-zinc-900 border border-zinc-800 rounded p-4 text-xs font-sans">
              <h4 className="text-[10px] uppercase font-['Press_Start_2P'] text-zinc-400 mb-3">COMMAND MANUAL</h4>
              <ul className="space-y-2 text-zinc-300">
                <li className="flex justify-between">
                  <span className="text-zinc-500">Move Left / Right:</span>
                  <kbd className="px-1.5 py-0.5 bg-zinc-800 border border-zinc-700 rounded text-[11px] font-mono">◄ ► / A D</kbd>
                </li>
                <li className="flex justify-between">
                  <span className="text-zinc-500">Anti-Air Fire:</span>
                  <kbd className="px-1.5 py-0.5 bg-zinc-800 border border-zinc-700 rounded text-[11px] font-mono">SPACEBAR</kbd>
                </li>
                <li className="flex justify-between">
                  <span className="text-zinc-500">Deploy EMP Nuke:</span>
                  <kbd className="px-1.5 py-0.5 bg-zinc-800 border border-zinc-700 rounded text-[11px] font-mono">B or X</kbd>
                </li>
                <li className="flex justify-between">
                  <span className="text-zinc-500">Pause Mission:</span>
                  <kbd className="px-1.5 py-0.5 bg-zinc-800 border border-zinc-700 rounded text-[11px] font-mono">P</kbd>
                </li>
                <li className="flex justify-between">
                  <span className="text-zinc-500">Toggle Audio:</span>
                  <kbd className="px-1.5 py-0.5 bg-zinc-800 border border-zinc-700 rounded text-[11px] font-mono">M</kbd>
                </li>
              </ul>
            </div>
          </aside>

          {/* CENTER: THE 90s ARCADE CABINET */}
          <div className="relative flex flex-col items-center order-1 lg:order-2">
            <div className="w-full max-w-[500px] bg-zinc-900 border-4 border-zinc-800 rounded-xl p-3 md:p-4 shadow-[0_25px_60px_-15px_rgba(0,0,0,0.9),0_0_40px_rgba(245,158,11,0.15)]">

              {/* Cabinet Backlit Marquee */}
              <div className="bg-gradient-to-b from-zinc-800 via-zinc-900 to-black border-2 border-zinc-700 rounded-lg p-2.5 mb-3 flex items-center justify-between relative overflow-hidden shadow-inner">
                <div className="absolute inset-0 bg-gradient-to-r from-cyan-500/10 via-amber-500/10 to-red-500/10 pointer-events-none" />
                <div className="flex items-center gap-2 relative z-10">
                  <Crosshair className="w-4 h-4 text-amber-400" />
                  <span className="font-['Press_Start_2P'] text-[11px] text-amber-400 tracking-wider">
                    FLAK BUSTER &apos;94
                  </span>
                </div>
                <div className="flex items-center gap-2 relative z-10">
                  <span className="font-['Press_Start_2P'] text-[8px] px-1.5 py-0.5 bg-emerald-950 border border-emerald-500 text-emerald-400">
                    25¢ INSERT COIN
                  </span>
                </div>
              </div>

              {/* Cabinet Toolbar (CRT mode, Audio, Pause) */}
              <div className="flex items-center justify-between pb-2 mb-2 border-b border-zinc-800 text-xs">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setCrtEffect(!crtEffect)}
                    className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] border transition-colors cursor-pointer ${
                      crtEffect 
                        ? 'bg-cyan-950/60 border-cyan-500 text-cyan-300' 
                        : 'bg-zinc-800 border-zinc-700 text-zinc-400 hover:text-white'
                    }`}
                    title="Toggle CRT Scanlines & Curved Screen Shader"
                  >
                    <Tv className="w-3.5 h-3.5" />
                    <span>CRT {crtEffect ? 'ON' : 'OFF'}</span>
                  </button>

                  <button
                    onClick={handleToggleMute}
                    className="p-1 rounded bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-300 cursor-pointer"
                    title={isMuted ? 'Unmute Sound' : 'Mute Sound'}
                  >
                    {isMuted ? <VolumeX className="w-3.5 h-3.5 text-red-400" /> : <Volume2 className="w-3.5 h-3.5 text-emerald-400" />}
                  </button>

                  <button
                    onClick={() => setAutoFire(!autoFire)}
                    className={`flex items-center gap-1 px-2 py-1 rounded text-[10px] border transition-colors cursor-pointer ${
                      autoFire 
                        ? 'bg-amber-950/60 border-amber-500 text-amber-300' 
                        : 'bg-zinc-800 border-zinc-700 text-zinc-400'
                    }`}
                    title="Toggle continuous autofire"
                  >
                    <Flame className="w-3 h-3" />
                    <span>AUTO-FIRE</span>
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  {gameState === 'PLAYING' && (
                    <button
                      onClick={() => engineRef.current?.togglePause()}
                      className="flex items-center gap-1 px-2.5 py-1 bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 rounded text-[11px] text-zinc-200 cursor-pointer"
                    >
                      <Pause className="w-3 h-3 text-amber-400" />
                      <span>PAUSE</span>
                    </button>
                  )}
                  {gameState === 'PAUSED' && (
                    <button
                      onClick={() => engineRef.current?.togglePause()}
                      className="flex items-center gap-1 px-2.5 py-1 bg-emerald-700 hover:bg-emerald-600 rounded text-[11px] text-white cursor-pointer font-bold"
                    >
                      <Play className="w-3 h-3" />
                      <span>RESUME</span>
                    </button>
                  )}
                </div>
              </div>

              {/* THE ARCADE CANVAS CONTAINER */}
              <div className="relative rounded-lg overflow-hidden border-2 border-zinc-800 bg-black aspect-[480/640] w-full shadow-2xl">
                <canvas
                  ref={canvasRef}
                  width={CANVAS_WIDTH}
                  height={CANVAS_HEIGHT}
                  className="w-full h-full block"
                  style={{
                    imageRendering: 'pixelated',
                  }}
                />

                {/* Optional CRT Scanlines Shader Overlay */}
                {crtEffect && (
                  <div 
                    className="absolute inset-0 pointer-events-none rounded-lg z-20"
                    style={{
                      background: `
                        linear-gradient(rgba(18, 16, 16, 0) 50%, rgba(0, 0, 0, 0.35) 50%),
                        linear-gradient(90deg, rgba(255, 0, 0, 0.03), rgba(0, 255, 0, 0.01), rgba(0, 0, 255, 0.03))
                      `,
                      backgroundSize: '100% 4px, 6px 100%',
                      boxShadow: 'inset 0 0 45px rgba(0,0,0,0.85)',
                    }}
                  />
                )}
              </div>

              {/* TACTILE VIRTUAL ARCADE CONTROLS FOR MOBILE / TOUCH */}
              <div className="mt-4 pt-3 border-t border-zinc-800 flex items-center justify-between gap-4">
                {/* D-Pad Buttons */}
                <div className="flex items-center gap-2">
                  <button
                    onMouseDown={() => handleVirtualDown('ArrowLeft')}
                    onMouseUp={() => handleVirtualUp('ArrowLeft')}
                    onTouchStart={(e) => { e.preventDefault(); handleVirtualDown('ArrowLeft'); }}
                    onTouchEnd={(e) => { e.preventDefault(); handleVirtualUp('ArrowLeft'); }}
                    className="w-14 h-12 bg-zinc-800 active:bg-zinc-700 hover:bg-zinc-750 border-2 border-zinc-700 rounded-lg text-amber-400 font-bold flex items-center justify-center text-lg shadow-[0_4px_0_#27272a] active:translate-y-1 active:shadow-none select-none transition-transform cursor-pointer"
                    aria-label="Move Tank Left"
                  >
                    ◄
                  </button>
                  <button
                    onMouseDown={() => handleVirtualDown('ArrowRight')}
                    onMouseUp={() => handleVirtualUp('ArrowRight')}
                    onTouchStart={(e) => { e.preventDefault(); handleVirtualDown('ArrowRight'); }}
                    onTouchEnd={(e) => { e.preventDefault(); handleVirtualUp('ArrowRight'); }}
                    className="w-14 h-12 bg-zinc-800 active:bg-zinc-700 hover:bg-zinc-750 border-2 border-zinc-700 rounded-lg text-amber-400 font-bold flex items-center justify-center text-lg shadow-[0_4px_0_#27272a] active:translate-y-1 active:shadow-none select-none transition-transform cursor-pointer"
                    aria-label="Move Tank Right"
                  >
                    ►
                  </button>
                </div>

                {/* Big Arcade Action Buttons */}
                <div className="flex items-center gap-3">
                  {/* EMP Bomb Button */}
                  <button
                    onClick={() => engineRef.current?.triggerNuke()}
                    className="w-13 h-13 bg-red-600 hover:bg-red-500 active:bg-red-700 border-2 border-red-400 rounded-full text-white font-['Press_Start_2P'] text-[9px] flex flex-col items-center justify-center shadow-[0_4px_0_#991b1b] active:translate-y-1 active:shadow-none select-none transition-transform cursor-pointer"
                    title="Detonate EMP Bomb (B or X)"
                  >
                    <Bomb className="w-3.5 h-3.5 mb-0.5" />
                    <span>BOMB</span>
                  </button>

                  {/* Primary Fire Button */}
                  <button
                    onMouseDown={() => handleVirtualDown('Space')}
                    onMouseUp={() => handleVirtualUp('Space')}
                    onTouchStart={(e) => { e.preventDefault(); handleVirtualDown('Space'); }}
                    onTouchEnd={(e) => { e.preventDefault(); handleVirtualUp('Space'); }}
                    className="w-15 h-15 bg-sky-600 hover:bg-sky-500 active:bg-sky-700 border-2 border-sky-300 rounded-full text-white font-['Press_Start_2P'] text-[10px] flex flex-col items-center justify-center shadow-[0_5px_0_#0369a1] active:translate-y-1 active:shadow-none select-none transition-transform cursor-pointer"
                    title="Hold to Fire Flak Cannons"
                  >
                    <Crosshair className="w-4 h-4 mb-0.5" />
                    <span>FIRE</span>
                  </button>
                </div>
              </div>

              {/* Arcade Coin Door Lower Bezel */}
              <div className="mt-3 pt-2 border-t border-zinc-800/80 flex items-center justify-between text-[9px] text-zinc-500 font-sans">
                <span>MIDWAY ARCADE ARCHITECTURE &apos;94</span>
                <span className="flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping inline-block" />
                  SYSTEM READY
                </span>
              </div>
            </div>
          </div>

          {/* RIGHT: AIRCRAFT RECONNAISSANCE & UPGRADES PREVIEW */}
          <aside className="w-full lg:w-72 flex flex-col gap-4 order-3">
            {/* Enemy Aircraft Recon Card */}
            <div className="bg-zinc-900 border border-zinc-800 rounded p-4 shadow-xl">
              <div className="flex items-center justify-between pb-2 border-b border-zinc-800">
                <span className="text-[10px] uppercase font-['Press_Start_2P'] text-amber-400">TARGET ROSTER</span>
                <span className="text-xs text-zinc-500 font-sans">90s FLEET</span>
              </div>

              <div className="mt-3 space-y-3 text-xs font-sans">
                <div className="p-2.5 bg-zinc-950/60 border border-zinc-800/80 rounded flex items-center gap-3">
                  <div className="w-9 h-9 bg-slate-800 border border-slate-700 rounded flex items-center justify-center text-slate-300 font-mono text-xs">
                    MIG
                  </div>
                  <div>
                    <div className="font-semibold text-slate-200">Scout Interceptor</div>
                    <div className="text-[11px] text-zinc-400">High speed, V-formations</div>
                  </div>
                </div>

                <div className="p-2.5 bg-zinc-950/60 border border-zinc-800/80 rounded flex items-center gap-3">
                  <div className="w-9 h-9 bg-amber-950/50 border border-amber-700 rounded flex items-center justify-center text-amber-400 font-mono text-xs">
                    STK
                  </div>
                  <div>
                    <div className="font-semibold text-slate-200">Stuka Dive Bomber</div>
                    <div className="text-[11px] text-zinc-400">Sine wave dives, heavy bombs</div>
                  </div>
                </div>

                <div className="p-2.5 bg-zinc-950/60 border border-zinc-800/80 rounded flex items-center gap-3">
                  <div className="w-9 h-9 bg-purple-950/50 border border-purple-700 rounded flex items-center justify-center text-purple-400 font-mono text-xs">
                    F117
                  </div>
                  <div>
                    <div className="font-semibold text-slate-200">Stealth Nighthawk</div>
                    <div className="text-[11px] text-zinc-400">Optical cloaking & lasers</div>
                  </div>
                </div>

                <div className="p-2.5 bg-zinc-950/60 border border-zinc-800/80 rounded flex items-center gap-3">
                  <div className="w-9 h-9 bg-red-950/50 border border-red-700 rounded flex items-center justify-center text-red-400 font-mono text-xs">
                    BOSS
                  </div>
                  <div>
                    <div className="font-semibold text-red-300">Sky Dreadnought</div>
                    <div className="text-[11px] text-zinc-400">Flak turrets & laser core</div>
                  </div>
                </div>
              </div>

              <button
                onClick={() => setActiveModal('INTEL')}
                className="mt-3.5 w-full py-1.5 px-3 bg-zinc-800 hover:bg-zinc-750 border border-zinc-700 rounded text-xs text-zinc-300 flex items-center justify-center gap-1 cursor-pointer transition-colors"
              >
                <span>Full Aircraft Manual</span>
                <ChevronRight className="w-3.5 h-3.5 text-zinc-400" />
              </button>
            </div>

            {/* Standalone Export Banner */}
            <div className="bg-gradient-to-br from-zinc-900 to-zinc-950 border border-amber-500/30 rounded p-4">
              <div className="flex items-center gap-2 mb-2">
                <Download className="w-4 h-4 text-amber-400" />
                <h4 className="text-xs font-bold text-amber-300 font-sans">Self-Contained File</h4>
              </div>
              <p className="text-xs text-zinc-400 font-sans leading-relaxed mb-3">
                Download the complete standalone HTML bundle embedding Canvas, procedural 8-bit sound synthesis, and game loop in one single file.
              </p>
              <button
                onClick={handleDownloadStandalone}
                className="w-full py-2 px-3 bg-amber-500 hover:bg-amber-400 active:scale-98 text-black font-semibold text-xs rounded transition-all flex items-center justify-center gap-2 cursor-pointer shadow-md"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Save Standalone HTML</span>
              </button>
            </div>
          </aside>
        </div>
      </main>

      {/* 3. MODALS / HANDBOOKS */}

      {/* MODAL 1: AIRCRAFT INTEL */}
      {activeModal === 'INTEL' && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-700 rounded-lg max-w-xl w-full p-6 max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-800 mb-4">
              <div className="flex items-center gap-2">
                <Radio className="w-5 h-5 text-cyan-400" />
                <h3 className="font-['Press_Start_2P'] text-xs text-cyan-400">ENEMY COMBAT INTEL</h3>
              </div>
              <button 
                onClick={() => setActiveModal('NONE')}
                className="text-zinc-400 hover:text-white px-2 py-1 text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4 text-xs font-sans">
              <div className="border border-zinc-800 p-3 rounded bg-zinc-950">
                <div className="flex justify-between font-semibold text-slate-100 mb-1">
                  <span>1. MiG-21 Scout Interceptor</span>
                  <span className="text-amber-400 font-mono">100 PTS</span>
                </div>
                <p className="text-zinc-400">Fast delta-wing reconnaissance fighter. Flies downward in tight V-formations and fires forward cannon bursts. Low armor (1 hit destroys).</p>
              </div>

              <div className="border border-zinc-800 p-3 rounded bg-zinc-950">
                <div className="flex justify-between font-semibold text-slate-100 mb-1">
                  <span>2. Ju-87 Stuka Dive Bomber</span>
                  <span className="text-amber-400 font-mono">250 PTS</span>
                </div>
                <p className="text-zinc-400">Inverted gull wings with spinning propeller. Swoops downward in wide sine waves and releases heavy gravity bombs aimed at your trench baseline.</p>
              </div>

              <div className="border border-zinc-800 p-3 rounded bg-zinc-950">
                <div className="flex justify-between font-semibold text-slate-100 mb-1">
                  <span>3. F-117 Stealth Nighthawk</span>
                  <span className="text-amber-400 font-mono">400 PTS</span>
                </div>
                <p className="text-zinc-400">Angular radar-absorbent faceted airframe. Periodically activates optical cloaking to evade anti-air fire while firing high-velocity laser bursts.</p>
              </div>

              <div className="border border-zinc-800 p-3 rounded bg-zinc-950">
                <div className="flex justify-between font-semibold text-slate-100 mb-1">
                  <span>4. Su-47 Berkut Crimson Ace</span>
                  <span className="text-amber-400 font-mono">600 PTS</span>
                </div>
                <p className="text-zinc-400">Experimental forward-swept wing interceptor. Highly maneuverable, strafes horizontally across the sky, and leads shots directly at your tank.</p>
              </div>

              <div className="border border-zinc-800 p-3 rounded bg-zinc-950">
                <div className="flex justify-between font-semibold text-slate-100 mb-1">
                  <span>5. B-52 Heavy Flying Fortress</span>
                  <span className="text-amber-400 font-mono">1,200 PTS</span>
                </div>
                <p className="text-zinc-400">Colossal 4-engine strategic bomber. Armored hull requires concentrated anti-air barrages to bring down. Features a rotating defense turret.</p>
              </div>

              <div className="border border-red-900/60 p-3 rounded bg-red-950/20">
                <div className="flex justify-between font-semibold text-red-400 mb-1">
                  <span>⚠ BOSS: BEHEMOTH-94 Flying Dreadnought</span>
                  <span className="text-amber-400 font-mono">15,000+ PTS</span>
                </div>
                <p className="text-zinc-300">Appears every 3rd wave. Features destructible twin wing engines, rotating anti-air flak pods, carpet cluster barrages, and an exposed nuclear reactor weakpoint.</p>
              </div>
            </div>

            <div className="mt-5 pt-3 border-t border-zinc-800 flex justify-end">
              <button
                onClick={() => setActiveModal('NONE')}
                className="px-4 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-xs rounded text-white cursor-pointer"
              >
                Close Intel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: TANK ARSENAL & UPGRADES */}
      {activeModal === 'ARSENAL' && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-700 rounded-lg max-w-xl w-full p-6 max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-800 mb-4">
              <div className="flex items-center gap-2">
                <Zap className="w-5 h-5 text-amber-400" />
                <h3 className="font-['Press_Start_2P'] text-xs text-amber-400">TITAN-88 WEAPONS SUITE</h3>
              </div>
              <button 
                onClick={() => setActiveModal('NONE')}
                className="text-zinc-400 hover:text-white px-2 py-1 text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4 text-xs font-sans">
              <div className="border border-zinc-800 p-3 rounded bg-zinc-950">
                <div className="font-semibold text-amber-300 mb-1">Tier 1: Dual 30mm Flak Cannon</div>
                <p className="text-zinc-400">Standard issue twin high-explosive tracer shells fired vertically at 650 m/s with authentic muzzle recoil.</p>
              </div>

              <div className="border border-zinc-800 p-3 rounded bg-zinc-950">
                <div className="font-semibold text-cyan-300 mb-1">Tier 2: Triple Gatling Cannon</div>
                <p className="text-zinc-400">Adds high-velocity central autocannon with 35% higher firing rate and slight spread cone to clear dense formations.</p>
              </div>

              <div className="border border-zinc-800 p-3 rounded bg-zinc-950">
                <div className="font-semibold text-yellow-300 mb-1">Tier 3: Quad Heavy Vulcan + Angled Flak</div>
                <p className="text-zinc-400">Twin forward cannons augmented by dual 45-degree angled flank barrels to destroy dive bombers before they reach their drop angle.</p>
              </div>

              <div className="border border-zinc-800 p-3 rounded bg-zinc-950">
                <div className="font-semibold text-purple-300 mb-1">Tier 4: Twin Plasma Beams + Micro-Missiles</div>
                <p className="text-zinc-400">Penetrating high-density plasma energy bolts paired with twin heat-seeking micro-missiles that steer toward airborne targets.</p>
              </div>

              <div className="border border-zinc-800 p-3 rounded bg-zinc-950">
                <div className="font-semibold text-emerald-300 mb-1">Tier 5: Overdrive 5-Way Plasma Barrage</div>
                <p className="text-zinc-400">Maximum ordnance: 5-way saturation plasma spread plus dual heavy homing missiles. Unrivaled air superiority.</p>
              </div>

              <div className="border border-zinc-800 p-3 rounded bg-zinc-950">
                <div className="font-semibold text-red-400 mb-1">Tactical EMP Shockwave Bomb (Key: B / X)</div>
                <p className="text-zinc-400">Emergency defensive countermeasure that vaporizes all hostile bullets currently in flight and inflicts massive seismic damage to every craft on screen.</p>
              </div>
            </div>

            <div className="mt-5 pt-3 border-t border-zinc-800 flex justify-end">
              <button
                onClick={() => setActiveModal('NONE')}
                className="px-4 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-xs rounded text-white cursor-pointer"
              >
                Close Arsenal
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: DEV & ARCHITECTURE */}
      {activeModal === 'STANDALONE_CODE' && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-700 rounded-lg max-w-xl w-full p-6 max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-800 mb-4">
              <div className="flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-emerald-400" />
                <h3 className="font-['Press_Start_2P'] text-xs text-emerald-400">DEVELOPER GUIDE</h3>
              </div>
              <button 
                onClick={() => setActiveModal('NONE')}
                className="text-zinc-400 hover:text-white px-2 py-1 text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4 text-xs font-sans leading-relaxed text-zinc-300">
              <p>
                <strong>Flak Buster &apos;94</strong> is engineered using pure Canvas 2D and modern ES6+ JavaScript. It requires zero external graphics files, audio samples, or asset dependencies.
              </p>

              <div className="p-3 bg-zinc-950 rounded border border-zinc-800">
                <h4 className="font-semibold text-amber-400 mb-1">How to Run Locally:</h4>
                <ol className="list-decimal list-inside space-y-1 text-zinc-400">
                  <li>Click the <strong>&quot;Standalone HTML&quot;</strong> button in the top bar.</li>
                  <li>Double click the saved <code>flak-buster-94-standalone.html</code> in any web browser (Chrome, Firefox, Safari, Edge).</li>
                  <li>Play instantly offline with full 8-bit sound and mobile touch controls!</li>
                </ol>
              </div>

              <div className="p-3 bg-zinc-950 rounded border border-zinc-800">
                <h4 className="font-semibold text-cyan-400 mb-1">Customization & Extension Ideas:</h4>
                <ul className="list-disc list-inside space-y-1 text-zinc-400">
                  <li><strong>New Enemy Flights:</strong> Adjust <code>spawnEnemyGroup()</code> in <code>engine.ts</code> to add Kamikaze Drones or Paratroopers.</li>
                  <li><strong>Sound Tweaks:</strong> Modify oscillator frequencies and durations inside <code>sound.ts</code> to create custom 8-bit chip tunes.</li>
                  <li><strong>Night/Day Cycles:</strong> Change the terrain gradient in <code>renderGround()</code> to simulate dawn, desert storm, or arctic snow warfare.</li>
                </ul>
              </div>
            </div>

            <div className="mt-5 pt-3 border-t border-zinc-800 flex justify-between items-center">
              <button
                onClick={handleDownloadStandalone}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-black font-semibold text-xs rounded cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download .html File</span>
              </button>
              <button
                onClick={() => setActiveModal('NONE')}
                className="px-4 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-xs rounded text-white cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* FOOTER */}
      <footer className="border-t border-zinc-800/80 bg-zinc-950/80 py-4 text-center text-xs text-zinc-500 font-sans">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>Flak Buster &apos;94 · Ground-to-Air Retro Shmup</span>
          <div className="flex items-center gap-4 text-zinc-400">
            <span>Clean HTML5 Canvas</span>
            <span>·</span>
            <span>Web Audio Chiptune Synthesizer</span>
            <span>·</span>
            <span>Offline Ready</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
