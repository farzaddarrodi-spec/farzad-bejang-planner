// ==========================================================================
// بجنگ | پلنر شخصی فرزاد — Application Entry Point & Shell Orchestrator
// ==========================================================================

// Bundle Vazirmatn locally inside Vite dist/ for 100% offline APK typography
import '@fontsource/vazirmatn/300.css';
import '@fontsource/vazirmatn/400.css';
import '@fontsource/vazirmatn/500.css';
import '@fontsource/vazirmatn/600.css';
import '@fontsource/vazirmatn/700.css';
import '@fontsource/vazirmatn/800.css';
import '@fontsource/vazirmatn/900.css';
import './css/style.css';

import {
  getNowInTimezone, getTimeOfDayKey, toFaDigits, pad2,
} from './js/jalali.js';
import { loadState, saveState, ensureDay, uid } from './js/db.js';
import { ICONS, launchConfetti } from './js/visuals.js';
import {
  syncNativeStatusBar, scheduleAllLocalNotifications, hapticTap, isNativeAndroid, hideNativeSplash,
} from './js/native.js';
import {
  renderToday, bindToday,
  renderCalendar, bindCalendar,
  renderGoals, bindGoals,
  renderHealth, bindHealth,
} from './js/pages-core.js';
import {
  renderContent, bindContent,
  renderVision, bindVision,
  renderDots, bindDots,
  renderMonthlyReset, bindMonthlyReset,
  renderSettings, bindSettings,
} from './js/pages-extra.js';

const PAGES = [
  { id: 'today', label: 'امروز', icon: ICONS.today, render: renderToday, bind: bindToday },
  { id: 'calendar', label: 'تقویم', icon: ICONS.calendar, render: renderCalendar, bind: bindCalendar },
  { id: 'goals', label: 'اهداف', icon: ICONS.goals, render: renderGoals, bind: bindGoals },
  { id: 'health', label: 'سلامت', icon: ICONS.health, render: renderHealth, bind: bindHealth },
  { id: 'content', label: 'محتوا', icon: ICONS.content, render: renderContent, bind: bindContent },
  { id: 'vision', label: 'ویژن‌بورد', icon: ICONS.vision, render: renderVision, bind: bindVision },
  { id: 'dots', label: 'سال در نقطه‌ها', icon: ICONS.dots, render: renderDots, bind: bindDots, private: true },
  { id: 'reset', label: 'بازنشانی ماهانه', icon: ICONS.reset, render: renderMonthlyReset, bind: bindMonthlyReset },
  { id: 'settings', label: 'تنظیمات', icon: ICONS.settings, render: renderSettings, bind: bindSettings },
];

const MOBILE_BOTTOM_IDS = ['today', 'calendar', 'goals', 'dots', 'health'];

let state = null;
let currentPage = 'today';
let unlockedPrivate = false;
let saveTimer = null;
let pomoInterval = null;
let lastNotifMinuteKey = '';

const ui = {
  calendar: { view: 'month', system: 'jalali', jy: 1405, jm: 10, gy: 2026, gm: 12, selectedIso: '' },
  dotsYear: 1405,
  dotsSearch: '',
  dotsMoodFilter: 0,
  reset: { year: 1405, month: 10 },
  pomo: { durationMins: 25, remaining: 25 * 60, running: false },
};

function getNow() {
  return getNowInTimezone(state?.profile?.timezone || 'Asia/Tehran');
}

function toast(msg) {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  container.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(8px)';
    el.style.transition = 'all 240ms ease';
    setTimeout(() => el.remove(), 260);
  }, 3000);
}

function save(immediate = false) {
  if (!state) return;
  clearTimeout(saveTimer);
  if (immediate) {
    saveState(state);
  } else {
    saveTimer = setTimeout(() => saveState(state), 320);
  }
}

function applyAppearance() {
  const a = state.appearance;
  const html = document.documentElement;
  html.setAttribute('data-theme', a.theme || 'dark');
  html.setAttribute('data-reduced-motion', String(!!a.reducedMotion));
  html.style.setProperty('--primary', a.primaryColor || '#053699');
  html.style.setProperty('--sapphire', a.sapphireColor || '#0f52ba');

  const now = getNow();
  html.setAttribute('data-time', getTimeOfDayKey(now.hour));
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) metaTheme.setAttribute('content', a.theme === 'dark' ? '#000000' : '#eef2f8');
  syncNativeStatusBar(a.theme);
}

function syncShellBranding() {
  const nameEl = document.getElementById('sidebar-user-name');
  const wordEl = document.getElementById('sidebar-word');
  const topWord = document.getElementById('topbar-word');
  const yearsEl = document.getElementById('sidebar-years');
  if (nameEl) nameEl.textContent = state.profile.name;
  if (wordEl) wordEl.textContent = state.profile.wordOfYear;
  if (topWord) topWord.textContent = state.profile.wordOfYear;
  if (yearsEl) yearsEl.textContent = toFaDigits((state.profile.planningYears || [1405, 1406]).join(' – '));
}

function closeDrawer() {
  document.getElementById('sidebar')?.classList.remove('open');
  document.getElementById('drawer-backdrop')?.classList.remove('open');
}

function openModal(html, onReady) {
  const root = document.getElementById('modal-root');
  const card = document.getElementById('modal-card');
  if (!root || !card) return;
  card.innerHTML = html;
  root.classList.remove('hidden');
  card.querySelectorAll('[data-close-modal]').forEach((b) => b.addEventListener('click', closeModal));
  if (onReady) onReady();
}

function closeModal() {
  document.getElementById('modal-root')?.classList.add('hidden');
}

// PIN Lock Controller
function requestPinUnlock(onSuccess, allowCancel = true) {
  const overlay = document.getElementById('pin-overlay');
  const dotsWrap = document.getElementById('pin-dots');
  const keypad = document.getElementById('pin-keypad');
  const errEl = document.getElementById('pin-error');
  const cancelBtn = document.getElementById('pin-cancel-btn');
  if (!overlay || !keypad) return;

  let entered = '';
  errEl.textContent = '';
  cancelBtn.classList.toggle('hidden', !allowCancel);
  overlay.classList.remove('hidden');

  const updateDots = () => {
    dotsWrap.querySelectorAll('span').forEach((s, idx) => s.classList.toggle('filled', idx < entered.length));
  };
  updateDots();

  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'پاک', '0', '⌫'];
  keypad.innerHTML = keys.map((k) => `<button type="button" class="pin-key" data-k="${k}">${toFaDigits(k)}</button>`).join('');

  keypad.querySelectorAll('.pin-key').forEach((btn) => {
    btn.addEventListener('click', () => {
      const k = btn.dataset.k;
      hapticTap('light');
      if (k === 'پاک') entered = '';
      else if (k === '⌫') entered = entered.slice(0, -1);
      else if (entered.length < 4) entered += k;
      updateDots();

      if (entered.length === 4) {
        if (entered === state.security.pinCode) {
          unlockedPrivate = true;
          overlay.classList.add('hidden');
          onSuccess();
        } else {
          errEl.textContent = 'رمز اشتباه است. دوباره امتحان کن.';
          entered = '';
          updateDots();
        }
      }
    });
  });

  cancelBtn.onclick = () => {
    overlay.classList.add('hidden');
  };
}

// Pomodoro Focus Timer Engine
function togglePomo() {
  if (ui.pomo.running) {
    clearInterval(pomoInterval);
    ui.pomo.running = false;
    rerender();
    return;
  }
  ui.pomo.running = true;
  rerender();
  pomoInterval = setInterval(() => {
    ui.pomo.remaining--;
    const disp = document.getElementById('pomo-display');
    if (disp) {
      disp.textContent = `${toFaDigits(pad2(Math.floor(ui.pomo.remaining / 60)))}:${toFaDigits(pad2(ui.pomo.remaining % 60))}`;
    }
    if (ui.pomo.remaining <= 0) {
      clearInterval(pomoInterval);
      ui.pomo.running = false;
      const mins = ui.pomo.durationMins;
      ui.pomo.remaining = mins * 60;
      const now = getNow();
      state.health.focusSessions.unshift({
        id: uid('focus'),
        date: now.iso,
        minutes: mins,
        label: 'درس خوندن',
      });
      const day = ensureDay(state, now.iso);
      const studyHabit = state.habits.find((h) => h.id === 'habit_study' || h.focusEnabled);
      if (studyHabit) day.habitsDone[studyHabit.id] = true;
      hapticTap('heavy');
      launchConfetti(state.appearance.reducedMotion);
      save(true);
      toast(`عالی بود فرزاد! ${toFaDigits(mins)} دقیقه مطالعه ثبت شد و عادت درس خوندن تیک خورد.`);
      rerender();
    }
  }, 1000);
}

function resetPomo() {
  clearInterval(pomoInterval);
  ui.pomo.running = false;
  ui.pomo.remaining = ui.pomo.durationMins * 60;
  rerender();
}

function setPomoMinutes(mins) {
  clearInterval(pomoInterval);
  ui.pomo.running = false;
  ui.pomo.durationMins = mins;
  ui.pomo.remaining = mins * 60;
  rerender();
}

function renderNavs() {
  const sidebarNav = document.getElementById('sidebar-nav');
  if (sidebarNav) {
    sidebarNav.innerHTML = PAGES.map((p) => `
      <button class="nav-item ${currentPage === p.id ? 'active' : ''}" data-page="${p.id}">
        ${p.icon}
        <span>${p.label}</span>
      </button>
    `).join('');
    sidebarNav.querySelectorAll('.nav-item').forEach((b) => {
      b.addEventListener('click', () => {
        closeDrawer();
        navigate(b.dataset.page);
      });
    });
  }

  const bottomNav = document.getElementById('mobile-bottom-nav');
  if (bottomNav) {
    bottomNav.innerHTML = MOBILE_BOTTOM_IDS.map((id) => {
      const p = PAGES.find((x) => x.id === id);
      return `
        <button class="bottom-tab ${currentPage === p.id ? 'active' : ''}" data-page="${p.id}">
          ${p.icon}
          <span>${p.label}</span>
        </button>
      `;
    }).join('');
    bottomNav.querySelectorAll('.bottom-tab').forEach((b) => {
      b.addEventListener('click', () => navigate(b.dataset.page));
    });
  }

  const pageMeta = PAGES.find((x) => x.id === currentPage);
  const topTitle = document.getElementById('topbar-title');
  if (topTitle && pageMeta) topTitle.textContent = pageMeta.label;
}

function buildCtx() {
  return {
    state,
    now: getNow(),
    ui,
    save,
    rerender,
    toast,
    openModal,
    closeModal,
    navigate,
    applyAppearance,
    syncShellBranding,
    togglePomo,
    resetPomo,
    setPomoMinutes,
    replaceState: (next) => {
      state = next;
      save(true);
      applyAppearance();
      syncShellBranding();
      rerender();
    },
  };
}

function rerender() {
  const container = document.getElementById('page-container');
  const page = PAGES.find((p) => p.id === currentPage) || PAGES[0];
  if (!container || !page) return;
  renderNavs();
  const ctx = buildCtx();
  container.innerHTML = page.render(ctx);
  page.bind(ctx);
}

function navigate(pageId) {
  const target = PAGES.find((p) => p.id === pageId);
  if (!target) return;
  if (
    state.security.pinEnabled &&
    state.security.pinCode &&
    state.security.pinScope === 'private' &&
    target.private &&
    !unlockedPrivate
  ) {
    requestPinUnlock(() => {
      currentPage = pageId;
      hapticTap('light');
      rerender();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }, true);
    return;
  }
  currentPage = pageId;
  hapticTap('light');
  rerender();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Browser fallback in-app clock watcher for scheduled reminders
function startReminderWatcher() {
  setInterval(() => {
    if (!state || isNativeAndroid()) return;
    const now = getNow();
    const minKey = `${now.iso}-${now.hour}:${now.minute}`;
    if (minKey === lastNotifMinuteKey) return;
    const matched = (state.notifications || []).filter(
      (n) => n.enabled && Number(n.hour) === now.hour && Number(n.minute) === now.minute
    );
    if (matched.length > 0) {
      lastNotifMinuteKey = minKey;
      matched.forEach((n) => {
        toast(`${n.title}: ${n.body}`);
        if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
          new Notification(n.title, { body: n.body, icon: './icon-192.png' });
        }
      });
    }
  }, 15000);
}

async function bootstrap() {
  state = await loadState();
  const now = getNow();

  ui.calendar.jy = now.jy;
  ui.calendar.jm = now.jm;
  ui.calendar.gy = now.gy;
  ui.calendar.gm = now.gm;
  ui.calendar.selectedIso = now.iso;
  ui.calendar.system = state.profile.calendarPrimary || 'jalali';
  ui.dotsYear = now.jy >= 1405 && now.jy <= 1406 ? now.jy : 1405;
  ui.reset.year = ui.dotsYear;
  ui.reset.month = now.jm;

  applyAppearance();
  syncShellBranding();

  // Shell events
  document.getElementById('btn-open-drawer')?.addEventListener('click', () => {
    document.getElementById('sidebar')?.classList.add('open');
    document.getElementById('drawer-backdrop')?.classList.add('open');
  });
  document.getElementById('drawer-backdrop')?.addEventListener('click', closeDrawer);
  document.getElementById('modal-backdrop')?.addEventListener('click', closeModal);

  const toggleTheme = () => {
    state.appearance.theme = state.appearance.theme === 'dark' ? 'light' : 'dark';
    hapticTap('light');
    applyAppearance();
    save(true);
    rerender();
  };
  document.getElementById('btn-quick-theme')?.addEventListener('click', toggleTheme);
  document.getElementById('btn-sidebar-theme')?.addEventListener('click', toggleTheme);

  // Schedule offline Android notifications
  scheduleAllLocalNotifications(state.notifications);
  startReminderWatcher();

  // Register offline Service Worker in browser context
  if (!isNativeAndroid() && 'serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }

  // Update time-of-day lighting every 10 minutes
  setInterval(() => applyAppearance(), 600000);

  // Check full-app PIN lock if enabled
  if (state.security.pinEnabled && state.security.pinCode && state.security.pinScope === 'all') {
    requestPinUnlock(() => rerender(), false);
  } else {
    rerender();
  }
  // Smooth splash exit once first frame is ready
  requestAnimationFrame(() => setTimeout(() => {
    const sp = document.getElementById('splash');
    if (sp) { sp.classList.add('hide'); sp.style.opacity='0'; setTimeout(()=>sp.remove(), 500); }
    hideNativeSplash();
  }, 250));
}

bootstrap();
