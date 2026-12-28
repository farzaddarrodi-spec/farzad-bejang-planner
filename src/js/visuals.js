// ==========================================================================
// Bespoke SVG Icons, Mountain Climbing Visualization, Savings Jar & Confetti
// ==========================================================================

import { toFaDigits } from './jalali.js';

export const ICONS = {
  today: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg>',
  calendar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="3"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>',
  goals: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 19l6.5-10 4.5 6 3-4.5L21 19H3z"/><circle cx="15" cy="6" r="1.5"/></svg>',
  health: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>',
  finances: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="20" height="14" rx="3"/><path d="M2 10h20M16 14h2"/></svg>',
  content: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z"/></svg>',
  vision: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg>',
  dots: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="6" r="2"/><circle cx="12" cy="6" r="2"/><circle cx="18" cy="6" r="2"/><circle cx="6" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="18" cy="12" r="2"/><circle cx="6" cy="18" r="2"/><circle cx="12" cy="18" r="2"/><circle cx="18" cy="18" r="2"/></svg>',
  reset: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>',
  settings: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
  check: '<svg viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg>',
  trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/></svg>',
  bell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>',
  timer: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 1.5M9 2h6"/></svg>',
  water: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/></svg>',
  journal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>',
};

// Mountain Climbing Visualization SVG adapting to time-of-day & overall progress (0..100)
export function renderMountainSVG(progressPct = 0, timeKey = 'night', word = 'بجنگ') {
  const pct = Math.max(0, Math.min(100, Math.round(progressPct)));
  const skyMap = {
    morning: ['#081d48', '#15448e', '#2d5c9c'],
    noon: ['#06245e', '#0f52ba', '#306bc4'],
    evening: ['#051436', '#0a3178', '#1b3668'],
    night: ['#000000', '#041438', '#053699'],
  };
  const [skyTop, skyMid, skyBot] = skyMap[timeKey] || skyMap.night;

  // Climber path along mountain ridge from (70, 148) -> summit (460, 42)
  const pathPts = [
    [60, 148],
    [155, 128],
    [225, 108],
    [300, 96],
    [380, 68],
    [460, 40],
  ];
  const segCount = pathPts.length - 1;
  const scaled = (pct / 100) * segCount;
  const idx = Math.min(segCount - 1, Math.floor(scaled));
  const localT = scaled - idx;
  const cx = pathPts[idx][0] + (pathPts[idx + 1][0] - pathPts[idx][0]) * localT;
  const cy = pathPts[idx][1] + (pathPts[idx + 1][1] - pathPts[idx][1]) * localT;

  const trailD = pathPts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0]},${p[1]}`).join(' ');
  const celestialX = timeKey === 'morning' ? 140 : timeKey === 'noon' ? 320 : timeKey === 'evening' ? 540 : 610;
  const celestialY = timeKey === 'noon' ? 34 : 44;

  return `
    <div class="mountain-stage">
      <svg viewBox="0 0 720 175" preserveAspectRatio="xMidYMid slice" aria-label="تجسم صعود از کوه اهداف">
        <defs>
          <linearGradient id="mSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${skyTop}"/>
            <stop offset="60%" stop-color="${skyMid}"/>
            <stop offset="100%" stop-color="${skyBot}"/>
          </linearGradient>
          <linearGradient id="mPeakFront" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#0f52ba"/>
            <stop offset="100%" stop-color="#030e26"/>
          </linearGradient>
          <linearGradient id="mPeakBack" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#053699" stop-opacity="0.72"/>
            <stop offset="100%" stop-color="#010511" stop-opacity="0.95"/>
          </linearGradient>
          <radialGradient id="beaconGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#c9dfff" stop-opacity="0.95"/>
            <stop offset="45%" stop-color="#4e80d6" stop-opacity="0.38"/>
            <stop offset="100%" stop-color="#053699" stop-opacity="0"/>
          </radialGradient>
        </defs>

        <rect width="720" height="175" fill="url(#mSky)"/>

        <!-- Subtle stars -->
        <g fill="#d6e6ff" opacity="${timeKey === 'night' || timeKey === 'evening' ? '0.62' : '0.18'}">
          <circle cx="88" cy="28" r="1.1"/><circle cx="195" cy="19" r="1.4"/>
          <circle cx="290" cy="36" r="1"/><circle cx="405" cy="22" r="1.2"/>
          <circle cx="525" cy="27" r="1.3"/><circle cx="655" cy="48" r="1.1"/>
        </g>

        <!-- Moon / Sun -->
        <circle cx="${celestialX}" cy="${celestialY}" r="28" fill="url(#beaconGlow)" opacity="0.7"/>
        <circle cx="${celestialX}" cy="${celestialY}" r="9" fill="#dcebff" opacity="0.9"/>

        <!-- Distant range -->
        <path d="M0,175 L0,126 L120,84 L235,120 L355,70 L495,112 L620,76 L720,118 L720,175 Z" fill="url(#mPeakBack)"/>

        <!-- Main summit mountain -->
        <path d="M0,175 L40,148 L155,126 L225,108 L300,96 L380,68 L460,40 L555,102 L650,130 L720,148 L720,175 Z" fill="url(#mPeakFront)"/>

        <!-- Snow / Ice ridge -->
        <path d="M460,40 L422,58 L442,60 L458,52 L475,64 L492,58 Z" fill="#dbe9ff" opacity="0.72"/>

        <!-- Summit Flag -->
        <line x1="460" y1="40" x2="460" y2="19" stroke="#dbe9ff" stroke-width="1.8"/>
        <path d="M460,19 L477,24 L460,29 Z" fill="#9db8e8"/>

        <!-- Dashed climbing trail -->
        <path d="${trailD}" fill="none" stroke="rgba(180,210,255,0.4)" stroke-width="2" stroke-dasharray="4 5"/>

        <!-- Climber glowing beacon -->
        <circle cx="${cx}" cy="${cy}" r="18" fill="url(#beaconGlow)"/>
        <circle cx="${cx}" cy="${cy}" r="5.5" fill="#ffffff" stroke="#053699" stroke-width="2"/>
      </svg>
      <div class="mountain-caption">
        <span>مسیر صعود به قله «${word}» — پیشرفت کل اهداف</span>
        <strong class="kpi-num" style="color:var(--sapphire-mist)">${toFaDigits(pct)}٪</strong>
      </div>
    </div>
  `;
}

// Animated Glass Savings Jar SVG
export function renderSavingsJarSVG(current, target, currency) {
  const pct = target > 0 ? Math.max(0, Math.min(100, Math.round((current / target) * 100))) : 0;
  // Liquid y goes from 195 (empty) up to 62 (100% full)
  const liquidY = 195 - (pct / 100) * 130;
  return `
    <div class="jar-wrap">
      <svg viewBox="0 0 180 220" width="165" height="200" aria-label="قلک پس‌انداز">
        <defs>
          <clipPath id="jarClip">
            <rect x="34" y="52" width="112" height="148" rx="28"/>
          </clipPath>
          <linearGradient id="liquidGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#4e80d6" stop-opacity="0.88"/>
            <stop offset="100%" stop-color="#053699" stop-opacity="0.96"/>
          </linearGradient>
        </defs>

        <!-- Lid -->
        <rect x="54" y="20" width="72" height="16" rx="6" fill="rgba(128,168,240,0.28)" stroke="rgba(157,184,232,0.5)" stroke-width="1.5"/>
        <rect x="46" y="36" width="88" height="12" rx="5" fill="rgba(15,82,186,0.35)" stroke="rgba(157,184,232,0.45)" stroke-width="1.5"/>

        <!-- Glass Body -->
        <rect x="32" y="50" width="116" height="152" rx="30" fill="rgba(5,18,44,0.45)" stroke="rgba(157,184,232,0.38)" stroke-width="2"/>

        <!-- Animated Liquid -->
        <g clip-path="url(#jarClip)">
          <g class="jar-wave-1">
            <path d="M0,${liquidY} Q20,${liquidY - 8} 40,${liquidY} T80,${liquidY} T120,${liquidY} T160,${liquidY} T200,${liquidY} T240,${liquidY} L240,220 L0,220 Z" fill="url(#liquidGrad)"/>
          </g>
          <g class="jar-wave-2" opacity="0.55">
            <path d="M0,${liquidY + 4} Q20,${liquidY + 11} 40,${liquidY + 4} T80,${liquidY + 4} T120,${liquidY + 4} T160,${liquidY + 4} T200,${liquidY + 4} T240,${liquidY + 4} L240,220 L0,220 Z" fill="#6ca0f0"/>
          </g>
        </g>

        <!-- Glass reflection highlight -->
        <path d="M46,68 L46,178" stroke="rgba(220,235,255,0.24)" stroke-width="4" stroke-linecap="round"/>

        <!-- Percentage center label -->
        <text x="90" y="132" text-anchor="middle" fill="#f3f7ff" font-size="24" font-weight="800" font-family="Vazirmatn, sans-serif">${toFaDigits(pct)}٪</text>
      </svg>
      <div class="tiny-text">${toFaDigits(Number(current || 0).toLocaleString('en-US'))} از ${toFaDigits(Number(target || 0).toLocaleString('en-US'))} ${currency}</div>
    </div>
  `;
}

// Smooth Sapphire Confetti Burst
export function launchConfetti(reducedMotion = false) {
  if (reducedMotion) return;
  const canvas = document.getElementById('confetti-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  const colors = ['#053699', '#0f52ba', '#4e80d6', '#9db8e8', '#e2eeff'];
  const pieces = Array.from({ length: 65 }, () => ({
    x: canvas.width * (0.3 + Math.random() * 0.4),
    y: canvas.height * 0.35,
    vx: (Math.random() - 0.5) * 11,
    vy: -Math.random() * 10 - 3,
    size: 5 + Math.random() * 5,
    rot: Math.random() * Math.PI * 2,
    vrot: (Math.random() - 0.5) * 0.25,
    color: colors[Math.floor(Math.random() * colors.length)],
    life: 1,
  }));

  let frame = 0;
  function tick() {
    frame++;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    let alive = false;
    for (const p of pieces) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.28;
      p.rot += p.vrot;
      p.life -= 0.013;
      if (p.life > 0) {
        alive = true;
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.65);
        ctx.restore();
      }
    }
    if (alive && frame < 140) requestAnimationFrame(tick);
    else ctx.clearRect(0, 0, canvas.width, canvas.height);
  }
  requestAnimationFrame(tick);
}
