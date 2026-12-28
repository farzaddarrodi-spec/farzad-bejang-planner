// ==========================================================================
// Pages 1–5: TODAY, CALENDAR, GOALS, HEALTH, FINANCES
// ==========================================================================

import {
  JALALI_MONTHS, GREGORIAN_MONTHS_FA, WEEKDAYS_SAT, WEEKDAYS_MON, WEEKDAYS_FULL_SAT,
  toJalaali, toGregorian, jalaaliMonthLength, gregorianMonthLength,
  toFaDigits, formatMoney, formatJalaliFull, formatJalaliShort, formatGregorianFa,
  isoFromGregorian, parseIso, weekdayIndexSat, weekdayIndexMon, addDaysIso,
  getGreeting, getTimeOfDayKey, eventOccursOnDate, pad2,
} from './jalali.js';
import { ensureDay, uid } from './db.js';
import { ICONS, renderMountainSVG, renderSavingsJarSVG, launchConfetti } from './visuals.js';
import { hapticTap } from './native.js';

export const MOODS = [
  { level: 1, label: 'خیلی بد', color: 'var(--mood-1)' },
  { level: 2, label: 'بد', color: 'var(--mood-2)' },
  { level: 3, label: 'معمولی', color: 'var(--mood-3)' },
  { level: 4, label: 'خوب', color: 'var(--mood-4)' },
  { level: 5, label: 'عالی', color: 'var(--mood-5)' },
];

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function calcHabitStreak(state, habitId, todayIso) {
  let streak = 0;
  let cursor = todayIso;
  // If not done today yet, check starting from yesterday so active streaks don't vanish mid-day
  if (!state.days[cursor]?.habitsDone?.[habitId]) {
    cursor = addDaysIso(todayIso, -1);
  }
  while (state.days[cursor]?.habitsDone?.[habitId]) {
    streak++;
    cursor = addDaysIso(cursor, -1);
    if (streak > 730) break;
  }
  return streak;
}

export function calcGoalProgress(state, goal) {
  if (goal.progressMode === 'manual') {
    return Math.max(0, Math.min(100, Number(goal.manualProgress) || 0));
  }
  const linkedTasks = [];
  Object.values(state.days).forEach((d) => {
    (d.tasks || []).forEach((t) => {
      if (t.goalId === goal.id) linkedTasks.push(t);
    });
  });
  const total = (goal.milestones?.length || 0) + linkedTasks.length;
  if (total === 0) return Number(goal.manualProgress) || 0;
  const done =
    (goal.milestones || []).filter((m) => m.done).length +
    linkedTasks.filter((t) => t.done).length;
  return Math.round((done / total) * 100);
}

export function calcOverallProgress(state) {
  if (!state.goals.length) return 0;
  const sum = state.goals.reduce((acc, g) => acc + calcGoalProgress(state, g), 0);
  return Math.round(sum / state.goals.length);
}

export function calcDailyCompletion(state, iso) {
  const day = ensureDay(state, iso);
  const taskTotal = day.tasks.length;
  const taskDone = day.tasks.filter((t) => t.done).length;
  const habitTotal = state.habits.length;
  const habitDone = state.habits.filter((h) => day.habitsDone?.[h.id]).length;
  const total = taskTotal + habitTotal;
  if (total === 0) return 0;
  return Math.round(((taskDone + habitDone) / total) * 100);
}

// ==========================================================================
// 1. TODAY PAGE
// ==========================================================================
export function renderToday(ctx) {
  const { state, now, ui, save, rerender, toast, openModal, navigate } = ctx;
  const todayIso = now.iso;
  const day = ensureDay(state, todayIso);
  const pct = calcDailyCompletion(state, todayIso);
  const overallGoalPct = calcOverallProgress(state);
  const timeKey = getTimeOfDayKey(now.hour);
  const ringCircum = 2 * Math.PI * 28;
  const ringOffset = ringCircum * (1 - pct / 100);
  const todayEvents = state.events.filter((ev) => eventOccursOnDate(ev, todayIso));
  const journalNotif = state.notifications.find((n) => n.category === 'journal') || state.notifications[0];

  // Focus Timer runtime state
  const pomo = ui.pomo;
  const pomoMin = pad2(Math.floor(pomo.remaining / 60));
  const pomoSec = pad2(pomo.remaining % 60);
  const todayFocusMins = state.health.focusSessions
    .filter((f) => f.date === todayIso)
    .reduce((a, b) => a + (Number(b.minutes) || 0), 0);

  return `
    <!-- Hero Banner + Mountain Climbing Visualization -->
    <section class="hero-banner">
      <div class="hero-top">
        <div>
          <h1 class="hero-greeting">${escapeHtml(getGreeting(now.hour, state.profile.name))}</h1>
          <div class="hero-dates">
            <span>${formatJalaliFull(todayIso)}</span>
            <span>•</span>
            <span>${formatGregorianFa(todayIso)}</span>
          </div>
        </div>
        <div class="row-gap">
          <div class="hero-word-chip">
            <span>شعار سال:</span>
            <span>«${escapeHtml(state.profile.wordOfYear)}»</span>
          </div>
          <div class="ring-wrap">
            <svg class="ring-svg" viewBox="0 0 68 68">
              <defs>
                <linearGradient id="sapphireGrad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stop-color="#053699"/>
                  <stop offset="100%" stop-color="#9db8e8"/>
                </linearGradient>
              </defs>
              <circle class="ring-track" cx="34" cy="34" r="28"/>
              <circle class="ring-fill" cx="34" cy="34" r="28" stroke-dasharray="${ringCircum}" stroke-dashoffset="${ringOffset}"/>
            </svg>
            <div>
              <div class="kpi-num" style="font-size:1.45rem">${toFaDigits(pct)}٪</div>
              <div class="tiny-text">تکمیل امروز</div>
            </div>
          </div>
        </div>
      </div>
      ${renderMountainSVG(overallGoalPct, timeKey, escapeHtml(state.profile.wordOfYear))}
    </section>

    <div class="grid-main-side">
      <!-- Right Column: Priorities, Tasks, Habits, Pomodoro -->
      <div class="stack">
        <!-- Today's 3 Priorities -->
        <section class="card">
          <div class="card-head">
            <h2 class="card-title">${ICONS.goals} سه اولویت طلایی امروز</h2>
            <span class="tiny-text">ذخیره خودکار</span>
          </div>
          <div class="stack" style="gap:9px">
            ${[0, 1, 2].map((idx) => `
              <div class="row-gap" style="flex-wrap:nowrap">
                <span class="pill kpi-num">${toFaDigits(idx + 1)}</span>
                <input
                  type="text"
                  class="input priority-input"
                  data-idx="${idx}"
                  value="${escapeHtml(day.priorities[idx] || '')}"
                  placeholder="اولویت شماره ${toFaDigits(idx + 1)} امروزت..."
                />
              </div>
            `).join('')}
          </div>
        </section>

        <!-- Daily To-Do List -->
        <section class="card">
          <div class="card-head">
            <h2 class="card-title">${ICONS.today} کارهای امروز</h2>
            <span class="pill kpi-num">${toFaDigits(day.tasks.filter((t) => t.done).length)} / ${toFaDigits(day.tasks.length)}</span>
          </div>
          <form id="form-add-task" class="stack" style="gap:8px; margin-bottom:14px">
            <div class="row-gap" style="flex-wrap:nowrap">
              <input id="input-task-title" class="input" type="text" placeholder="کار جدید اضافه کن..." required />
              <button type="submit" class="btn btn-primary" style="flex-shrink:0">افزودن</button>
            </div>
            <select id="select-task-goal" class="select" style="font-size:0.84rem; padding:8px 11px">
              <option value="">اتصال به هدف سالانه (اختیاری)</option>
              ${state.goals.map((g) => `<option value="${g.id}">${escapeHtml(g.title)}</option>`).join('')}
            </select>
          </form>
          <div class="item-list">
            ${day.tasks.length === 0 ? `<div class="muted-text" style="text-align:center; padding:18px 0">هنوز کاری برای امروز ثبت نشده. اولین قدم رو اضافه کن.</div>` : ''}
            ${day.tasks.map((t) => {
              const linkedGoal = state.goals.find((g) => g.id === t.goalId);
              return `
                <div class="task-row ${t.done ? 'done' : ''}">
                  <button class="check-btn task-toggle ${t.done ? 'checked' : ''}" data-id="${t.id}" aria-label="تیک زدن کار">${ICONS.check}</button>
                  <div class="task-main">
                    <div class="task-text">${escapeHtml(t.title)}</div>
                    ${linkedGoal ? `<div class="tiny-text" style="margin-top:2px">هدف: ${escapeHtml(linkedGoal.title)}</div>` : ''}
                  </div>
                  <button class="btn-ghost-sm task-edit" data-id="${t.id}" title="ویرایش">ویرایش</button>
                  <button class="icon-btn task-del" data-id="${t.id}" style="width:32px;height:32px" aria-label="حذف">${ICONS.trash}</button>
                </div>
              `;
            }).join('')}
          </div>
        </section>

        <!-- Daily Habits + Streaks + Focus Timer -->
        <section class="card">
          <div class="card-head">
            <h2 class="card-title">${ICONS.health} عادت‌های روزانه و استریک</h2>
            <button id="btn-add-habit-quick" class="btn-ghost-sm">+ عادت جدید</button>
          </div>
          <div class="item-list" style="margin-bottom:14px">
            ${state.habits.map((h) => {
              const checked = !!day.habitsDone?.[h.id];
              const streak = calcHabitStreak(state, h.id, todayIso);
              return `
                <div class="habit-row">
                  <button class="check-btn habit-toggle ${checked ? 'checked' : ''}" data-id="${h.id}" aria-label="ثبت عادت">${ICONS.check}</button>
                  <div class="task-main">
                    <div class="task-text" style="font-weight:600">${escapeHtml(h.title)}</div>
                  </div>
                  <span class="streak-badge kpi-num">${toFaDigits(streak)} روز پیاپی</span>
                </div>
              `;
            }).join('')}
          </div>

          <!-- Integrated Study Focus / Pomodoro Timer -->
          <div class="pomo-box">
            <div>
              <div style="font-weight:700; display:flex; align-items:center; gap:6px; font-size:0.92rem">
                ${ICONS.timer} تایمر تمرکز (متصل به درس خوندن)
              </div>
              <div class="tiny-text" style="margin-top:3px">مطالعه ثبت‌شده امروز: <strong class="kpi-num">${toFaDigits(todayFocusMins)}</strong> دقیقه</div>
            </div>
            <div class="row-gap">
              <div class="pomo-time" id="pomo-display">${toFaDigits(pomoMin)}:${toFaDigits(pomoSec)}</div>
              <button id="btn-pomo-toggle" class="btn btn-primary" style="padding:8px 14px">${pomo.running ? 'توقف' : 'شروع'}</button>
              <button id="btn-pomo-reset" class="btn-ghost-sm">ریست</button>
              <select id="select-pomo-mins" class="select" style="width:auto; padding:6px 10px; font-size:0.82rem">
                ${[15, 25, 45, 60].map((m) => `<option value="${m}" ${pomo.durationMins === m ? 'selected' : ''}>${toFaDigits(m)} دقیقه</option>`).join('')}
              </select>
            </div>
          </div>
        </section>
      </div>

      <!-- Left Column: Mood, Water, Journal (with 23:00 Reminder Shortcut), Today's Events -->
      <div class="stack">
        <!-- 5-Level Mood Picker -->
        <section class="card">
          <div class="card-head">
            <h2 class="card-title">حال و هوای امروز</h2>
            <span class="tiny-text">${day.mood ? MOODS[day.mood - 1].label : 'انتخاب نشده'}</span>
          </div>
          <div class="mood-grid">
            ${MOODS.map((m) => `
              <button class="mood-btn ${day.mood === m.level ? 'active' : ''}" data-mood="${m.level}">
                <span class="mood-dot" style="background:${m.color}"></span>
                <span>${m.label}</span>
              </button>
            `).join('')}
          </div>
        </section>

        <!-- Water Intake Tracker -->
        <section class="card">
          <div class="card-head">
            <h2 class="card-title">${ICONS.water} مصرف آب روزانه</h2>
            <span class="pill kpi-num">${toFaDigits(day.water || 0)} / ${toFaDigits(state.profile.waterTarget)} لیوان</span>
          </div>
          <div class="water-glasses">
            ${Array.from({ length: state.profile.waterTarget }, (_, i) => `
              <button class="water-cup ${(day.water || 0) > i ? 'filled' : ''}" data-cup="${i + 1}" title="${toFaDigits(i + 1)} لیوان"></button>
            `).join('')}
          </div>
          <div class="row-between" style="margin-top:12px">
            <span class="tiny-text">حدود ${toFaDigits((day.water || 0) * 250)} میلی‌لیتر</span>
            <div class="row-gap">
              <button id="btn-water-minus" class="btn-ghost-sm">− ۱</button>
              <button id="btn-water-plus" class="btn-ghost-sm">+ ۱ لیوان</button>
            </div>
          </div>
        </section>

        <!-- Daily Journal (ثبت وقایع روز) -->
        <section class="card">
          <div class="card-head">
            <h2 class="card-title">${ICONS.journal} ثبت وقایع روز</h2>
            <button id="btn-edit-journal-notif" class="btn-ghost-sm" title="تنظیم ساعت یادآور">
              ${ICONS.bell}
              <span>${journalNotif ? `${toFaDigits(pad2(journalNotif.hour))}:${toFaDigits(pad2(journalNotif.minute))}` : 'تنظیم یادآور'}</span>
            </button>
          </div>
          <textarea
            id="textarea-daily-journal"
            class="textarea"
            placeholder="امروز چطور گذشت فرزاد؟ چه اتفاقی افتاد، چی یاد گرفتی و فردا قراره چی بهتر شه..."
          >${escapeHtml(day.journal || '')}</textarea>
          <div class="row-between" style="margin-top:10px">
            <span class="tiny-text" id="journal-save-hint">${day.journal ? 'ذخیره خودکار انجام شد و عادت ثبت وقایع قابل تیک زدن است.' : 'نوشته‌هات به صورت خودکار و آفلاین ذخیره می‌شن.'}</span>
            <button id="btn-journal-mark-done" class="btn-ghost-sm">ثبت نهایی و تیک عادت</button>
          </div>
        </section>

        <!-- Today's Calendar Events -->
        <section class="card">
          <div class="card-head">
            <h2 class="card-title">${ICONS.calendar} رویدادهای امروز</h2>
            <button id="btn-goto-cal" class="btn-ghost-sm">باز کردن تقویم</button>
          </div>
          ${todayEvents.length === 0
            ? `<div class="muted-text">رویدادی برای امروز ثبت نشده است.</div>`
            : `<div class="item-list">
                ${todayEvents.map((ev) => `
                  <div class="task-row">
                    <span class="pill kpi-num">${ev.time ? toFaDigits(ev.time) : 'کل روز'}</span>
                    <div class="task-main">
                      <div class="task-text">${escapeHtml(ev.title)}</div>
                      ${ev.note ? `<div class="tiny-text">${escapeHtml(ev.note)}</div>` : ''}
                    </div>
                  </div>
                `).join('')}
              </div>`
          }
        </section>
      </div>
    </div>
  `;
}

export function bindToday(ctx) {
  const { state, now, ui, save, rerender, toast, openModal, navigate } = ctx;
  const todayIso = now.iso;
  const day = ensureDay(state, todayIso);

  document.querySelectorAll('.priority-input').forEach((inp) => {
    inp.addEventListener('input', () => {
      day.priorities[Number(inp.dataset.idx)] = inp.value;
      save(false);
    });
  });

  document.getElementById('form-add-task')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const titleEl = document.getElementById('input-task-title');
    const goalEl = document.getElementById('select-task-goal');
    const title = titleEl.value.trim();
    if (!title) return;
    day.tasks.unshift({ id: uid('task'), title, done: false, goalId: goalEl.value || '' });
    hapticTap('light');
    save(true);
    rerender();
  });

  document.querySelectorAll('.task-toggle').forEach((btn) => {
    btn.addEventListener('click', () => {
      const t = day.tasks.find((x) => x.id === btn.dataset.id);
      if (!t) return;
      t.done = !t.done;
      hapticTap(t.done ? 'medium' : 'light');
      if (t.done) {
        const allDone = day.tasks.length > 0 && day.tasks.every((x) => x.done);
        launchConfetti(state.appearance.reducedMotion);
        if (allDone) toast('دمت گرم فرزاد! همه کارهای امروز تیک خورد!');
      }
      save(true);
      rerender();
    });
  });

  document.querySelectorAll('.task-edit').forEach((btn) => {
    btn.addEventListener('click', () => {
      const t = day.tasks.find((x) => x.id === btn.dataset.id);
      if (!t) return;
      openModal(`
        <h3 style="margin-top:0">ویرایش کار</h3>
        <form id="modal-edit-task" class="stack">
          <div>
            <label class="field-label">عنوان کار</label>
            <input id="edit-task-title" class="input" value="${escapeHtml(t.title)}" required />
          </div>
          <div>
            <label class="field-label">اتصال به هدف سالانه</label>
            <select id="edit-task-goal" class="select">
              <option value="">بدون اتصال</option>
              ${state.goals.map((g) => `<option value="${g.id}" ${t.goalId === g.id ? 'selected' : ''}>${escapeHtml(g.title)}</option>`).join('')}
            </select>
          </div>
          <div class="row-between">
            <button type="button" class="btn-ghost-sm" data-close-modal>انصراف</button>
            <button type="submit" class="btn btn-primary">ذخیره تغییرات</button>
          </div>
        </form>
      `, () => {
        document.getElementById('modal-edit-task')?.addEventListener('submit', (e) => {
          e.preventDefault();
          t.title = document.getElementById('edit-task-title').value.trim() || t.title;
          t.goalId = document.getElementById('edit-task-goal').value;
          save(true);
          ctx.closeModal();
          rerender();
        });
      });
    });
  });

  document.querySelectorAll('.task-del').forEach((btn) => {
    btn.addEventListener('click', () => {
      day.tasks = day.tasks.filter((x) => x.id !== btn.dataset.id);
      save(true);
      rerender();
    });
  });

  document.querySelectorAll('.habit-toggle').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.id;
      day.habitsDone[id] = !day.habitsDone[id];
      hapticTap('medium');
      if (day.habitsDone[id]) launchConfetti(state.appearance.reducedMotion);
      save(true);
      rerender();
    });
  });

  document.getElementById('btn-add-habit-quick')?.addEventListener('click', () => {
    openModal(`
      <h3 style="margin-top:0">افزودن عادت روزانه جدید</h3>
      <form id="modal-add-habit" class="stack">
        <div>
          <label class="field-label">عنوان عادت</label>
          <input id="new-habit-title" class="input" placeholder="مثلاً: پیاده‌روی، مطالعه زبان، ورزش..." required />
        </div>
        <div>
          <label class="field-label">اتصال به هدف (اختیاری)</label>
          <select id="new-habit-goal" class="select">
            <option value="">بدون اتصال</option>
            ${state.goals.map((g) => `<option value="${g.id}">${escapeHtml(g.title)}</option>`).join('')}
          </select>
        </div>
        <div class="row-between">
          <button type="button" class="btn-ghost-sm" data-close-modal>انصراف</button>
          <button type="submit" class="btn btn-primary">افزودن عادت</button>
        </div>
      </form>
    `, () => {
      document.getElementById('modal-add-habit')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const title = document.getElementById('new-habit-title').value.trim();
        if (!title) return;
        state.habits.push({
          id: uid('habit'),
          title,
          linkedGoalId: document.getElementById('new-habit-goal').value || '',
          focusEnabled: false,
        });
        save(true);
        ctx.closeModal();
        rerender();
      });
    });
  });

  // Pomodoro Controls
  document.getElementById('btn-pomo-toggle')?.addEventListener('click', () => {
    ctx.togglePomo();
  });
  document.getElementById('btn-pomo-reset')?.addEventListener('click', () => {
    ctx.resetPomo();
  });
  document.getElementById('select-pomo-mins')?.addEventListener('change', (e) => {
    ctx.setPomoMinutes(Number(e.target.value));
  });

  // Mood
  document.querySelectorAll('.mood-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      day.mood = Number(btn.dataset.mood);
      hapticTap('light');
      save(true);
      rerender();
    });
  });

  // Water
  document.querySelectorAll('.water-cup').forEach((btn) => {
    btn.addEventListener('click', () => {
      const cup = Number(btn.dataset.cup);
      day.water = day.water === cup ? cup - 1 : cup;
      hapticTap('light');
      save(true);
      rerender();
    });
  });
  document.getElementById('btn-water-plus')?.addEventListener('click', () => {
    day.water = Math.min(20, (day.water || 0) + 1);
    hapticTap('light');
    save(true);
    rerender();
  });
  document.getElementById('btn-water-minus')?.addEventListener('click', () => {
    day.water = Math.max(0, (day.water || 0) - 1);
    save(true);
    rerender();
  });

  // Journal
  const jArea = document.getElementById('textarea-daily-journal');
  jArea?.addEventListener('input', () => {
    day.journal = jArea.value;
    day.journalUpdatedAt = new Date().toISOString();
    save(false);
  });

  document.getElementById('btn-journal-mark-done')?.addEventListener('click', () => {
    const jHabit = state.habits.find((h) => h.id === 'habit_journal' || h.title.includes('وقایع'));
    if (jHabit) day.habitsDone[jHabit.id] = true;
    day.journalUpdatedAt = new Date().toISOString();
    hapticTap('medium');
    launchConfetti(state.appearance.reducedMotion);
    save(true);
    toast('وقایع امروز ثبت و عادت تیک زده شد.');
    rerender();
  });

  document.getElementById('btn-edit-journal-notif')?.addEventListener('click', () => {
    navigate('settings');
  });

  document.getElementById('btn-goto-cal')?.addEventListener('click', () => {
    navigate('calendar');
  });
}

// ==========================================================================
// 2. CALENDAR PAGE (Monthly & Weekly, Jalali & Gregorian, Recurring Events)
// ==========================================================================
export function renderCalendar(ctx) {
  const { state, now, ui } = ctx;
  const cal = ui.calendar;
  const isJalali = cal.system === 'jalali';
  const weekStartSat = state.profile.weekStart === 'saturday';
  const weekHeaders = weekStartSat ? WEEKDAYS_SAT : WEEKDAYS_MON;

  let headerLabel = '';
  let cellsHtml = '';

  if (cal.view === 'month') {
    if (isJalali) {
      headerLabel = `${JALALI_MONTHS[cal.jm - 1]} ${toFaDigits(cal.jy)}`;
      const daysInMonth = jalaaliMonthLength(cal.jy, cal.jm);
      const firstG = toGregorian(cal.jy, cal.jm, 1);
      const firstIso = isoFromGregorian(firstG.gy, firstG.gm, firstG.gd);
      const offset = weekStartSat ? weekdayIndexSat(firstIso) : weekdayIndexMon(firstIso);

      for (let i = 0; i < offset; i++) cellsHtml += `<div class="cal-cell empty"></div>`;
      for (let d = 1; d <= daysInMonth; d++) {
        const g = toGregorian(cal.jy, cal.jm, d);
        const iso = isoFromGregorian(g.gy, g.gm, g.gd);
        const evs = state.events.filter((e) => eventOccursOnDate(e, iso));
        const hasJournal = !!state.days[iso]?.journal;
        cellsHtml += `
          <div class="cal-cell ${iso === now.iso ? 'today' : ''} ${iso === cal.selectedIso ? 'selected' : ''}" data-iso="${iso}">
            <div class="row-between" style="flex-wrap:nowrap">
              <span class="cal-day-num kpi-num">${toFaDigits(d)}</span>
              <span class="cal-sub-num kpi-num">${toFaDigits(g.gd)}/${toFaDigits(g.gm)}</span>
            </div>
            <div class="cal-dots">
              ${evs.slice(0, 4).map(() => `<span class="cal-event-dot"></span>`).join('')}
              ${hasJournal ? `<span class="cal-event-dot" style="background:var(--tone-ok)" title="دارای یادداشت روزانه"></span>` : ''}
            </div>
          </div>
        `;
      }
    } else {
      headerLabel = `${GREGORIAN_MONTHS_FA[cal.gm - 1]} ${toFaDigits(cal.gy)}`;
      const daysInMonth = gregorianMonthLength(cal.gy, cal.gm);
      const firstIso = isoFromGregorian(cal.gy, cal.gm, 1);
      const offset = weekStartSat ? weekdayIndexSat(firstIso) : weekdayIndexMon(firstIso);

      for (let i = 0; i < offset; i++) cellsHtml += `<div class="cal-cell empty"></div>`;
      for (let d = 1; d <= daysInMonth; d++) {
        const iso = isoFromGregorian(cal.gy, cal.gm, d);
        const j = toJalaali(cal.gy, cal.gm, d);
        const evs = state.events.filter((e) => eventOccursOnDate(e, iso));
        cellsHtml += `
          <div class="cal-cell ${iso === now.iso ? 'today' : ''} ${iso === cal.selectedIso ? 'selected' : ''}" data-iso="${iso}">
            <div class="row-between" style="flex-wrap:nowrap">
              <span class="cal-day-num kpi-num">${toFaDigits(d)}</span>
              <span class="cal-sub-num kpi-num">${toFaDigits(j.jd)} ${JALALI_MONTHS[j.jm - 1].slice(0, 3)}</span>
            </div>
            <div class="cal-dots">
              ${evs.slice(0, 4).map(() => `<span class="cal-event-dot"></span>`).join('')}
            </div>
          </div>
        `;
      }
    }
  } else {
    // Weekly View centered on cal.selectedIso
    const baseOffset = weekStartSat ? weekdayIndexSat(cal.selectedIso) : weekdayIndexMon(cal.selectedIso);
    const startIso = addDaysIso(cal.selectedIso, -baseOffset);
    const endIso = addDaysIso(startIso, 6);
    headerLabel = `هفته: ${formatJalaliShort(startIso)} تا ${formatJalaliShort(endIso)}`;
    for (let i = 0; i < 7; i++) {
      const iso = addDaysIso(startIso, i);
      const g = parseIso(iso);
      const j = toJalaali(g.gy, g.gm, g.gd);
      const evs = state.events.filter((e) => eventOccursOnDate(e, iso));
      cellsHtml += `
        <div class="cal-cell ${iso === now.iso ? 'today' : ''} ${iso === cal.selectedIso ? 'selected' : ''}" data-iso="${iso}" style="min-height:130px">
          <div>
            <div class="cal-day-num kpi-num">${toFaDigits(isJalali ? j.jd : g.gd)} ${isJalali ? JALALI_MONTHS[j.jm - 1] : GREGORIAN_MONTHS_FA[g.gm - 1]}</div>
            <div class="cal-sub-num">${isJalali ? formatGregorianFa(iso) : formatJalaliShort(iso)}</div>
          </div>
          <div class="stack" style="gap:4px; margin-top:8px">
            ${evs.map((e) => `<div class="pill" style="font-size:0.7rem; padding:2px 6px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap">${escapeHtml(e.title)}</div>`).join('')}
          </div>
        </div>
      `;
    }
  }

  const selectedEvents = state.events.filter((e) => eventOccursOnDate(e, cal.selectedIso));
  const selectedDayData = state.days[cal.selectedIso];

  return `
    <div class="stack">
      <section class="card">
        <div class="row-between" style="margin-bottom:16px">
          <div class="row-gap">
            <button id="cal-prev" class="icon-btn" aria-label="قبلی">❯</button>
            <h1 style="margin:0; font-size:1.18rem">${headerLabel}</h1>
            <button id="cal-next" class="icon-btn" aria-label="بعدی">❮</button>
            <button id="cal-today" class="btn-ghost-sm">امروز</button>
          </div>
          <div class="row-gap">
            <button id="cal-toggle-view" class="btn-ghost-sm">${cal.view === 'month' ? 'نمای هفتگی' : 'نمای ماهانه'}</button>
            <button id="cal-toggle-sys" class="btn-ghost-sm">${isJalali ? 'تقویم میلادی' : 'تقویم شمسی'}</button>
            <button id="cal-add-event" class="btn btn-primary">+ رویداد جدید</button>
          </div>
        </div>

        <div class="cal-weekdays">
          ${weekHeaders.map((w) => `<div>${w}</div>`).join('')}
        </div>
        <div class="cal-grid">
          ${cellsHtml}
        </div>
      </section>

      <section class="card">
        <div class="card-head">
          <div>
            <h2 class="card-title">${ICONS.calendar} ${formatJalaliFull(cal.selectedIso)}</h2>
            <div class="tiny-text">${formatGregorianFa(cal.selectedIso)}</div>
          </div>
          <button id="cal-add-for-day" class="btn-ghost-sm">+ افزودن به این روز</button>
        </div>

        ${selectedEvents.length === 0
          ? `<div class="muted-text">رویدادی در این روز ثبت نشده است.</div>`
          : `<div class="item-list">
              ${selectedEvents.map((ev) => `
                <div class="task-row">
                  <span class="pill kpi-num">${ev.time ? toFaDigits(ev.time) : 'کل روز'}</span>
                  <div class="task-main">
                    <div class="task-text" style="font-weight:600">${escapeHtml(ev.title)}</div>
                    <div class="tiny-text">
                      ${ev.recurrence !== 'none' ? `تکرار: ${({ daily: 'روزانه', weekly: 'هفتگی', monthly: 'ماهانه', yearly: 'سالانه' })[ev.recurrence]} • ` : ''}
                      ${escapeHtml(ev.note || '')}
                    </div>
                  </div>
                  <button class="btn-ghost-sm ev-edit" data-id="${ev.id}">ویرایش</button>
                  <button class="icon-btn ev-del" data-id="${ev.id}" style="width:32px;height:32px">${ICONS.trash}</button>
                </div>
              `).join('')}
            </div>`
        }

        ${selectedDayData?.journal ? `
          <div style="margin-top:14px; padding-top:12px; border-top:1px solid var(--glass-border)">
            <div class="tiny-text" style="margin-bottom:4px">یادداشت ثبت‌شده این روز:</div>
            <div class="muted-text" style="white-space:pre-wrap">${escapeHtml(selectedDayData.journal)}</div>
          </div>
        ` : ''}
      </section>
    </div>
  `;
}

export function bindCalendar(ctx) {
  const { state, now, ui, save, rerender, openModal, closeModal } = ctx;
  const cal = ui.calendar;

  const openEventModal = (existing = null) => {
    const ev = existing || { id: null, title: '', date: cal.selectedIso, time: '', recurrence: 'none', note: '' };
    openModal(`
      <h3 style="margin-top:0">${existing ? 'ویرایش رویداد' : 'ثبت رویداد جدید'}</h3>
      <form id="modal-event-form" class="stack">
        <div>
          <label class="field-label">عنوان رویداد</label>
          <input id="ev-title" class="input" value="${escapeHtml(ev.title)}" placeholder="مثلاً: امتحان میان‌ترم، کلاس زبان..." required />
        </div>
        <div class="grid-2">
          <div>
            <label class="field-label">تاریخ (میلادی / همگام با شمسی)</label>
            <input id="ev-date" type="date" class="input" value="${ev.date}" required />
          </div>
          <div>
            <label class="field-label">ساعت (اختیاری)</label>
            <input id="ev-time" type="time" class="input" value="${ev.time || ''}" />
          </div>
        </div>
        <div>
          <label class="field-label">تکرار رویداد</label>
          <select id="ev-recur" class="select">
            <option value="none" ${ev.recurrence === 'none' ? 'selected' : ''}>بدون تکرار</option>
            <option value="daily" ${ev.recurrence === 'daily' ? 'selected' : ''}>روزانه</option>
            <option value="weekly" ${ev.recurrence === 'weekly' ? 'selected' : ''}>هفتگی</option>
            <option value="monthly" ${ev.recurrence === 'monthly' ? 'selected' : ''}>ماهانه (شمسی)</option>
            <option value="yearly" ${ev.recurrence === 'yearly' ? 'selected' : ''}>سالانه (شمسی)</option>
          </select>
        </div>
        <div>
          <label class="field-label">توضیحات</label>
          <textarea id="ev-note" class="textarea" style="min-height:76px">${escapeHtml(ev.note || '')}</textarea>
        </div>
        <div class="row-between">
          <button type="button" class="btn-ghost-sm" data-close-modal>انصراف</button>
          <button type="submit" class="btn btn-primary">ذخیره رویداد</button>
        </div>
      </form>
    `, () => {
      document.getElementById('modal-event-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const payload = {
          id: existing ? existing.id : uid('ev'),
          title: document.getElementById('ev-title').value.trim(),
          date: document.getElementById('ev-date').value,
          time: document.getElementById('ev-time').value,
          recurrence: document.getElementById('ev-recur').value,
          note: document.getElementById('ev-note').value.trim(),
        };
        if (!payload.title) return;
        if (existing) {
          const i = state.events.findIndex((x) => x.id === existing.id);
          if (i >= 0) state.events[i] = payload;
        } else {
          state.events.push(payload);
        }
        cal.selectedIso = payload.date;
        save(true);
        closeModal();
        rerender();
      });
    });
  };

  document.getElementById('cal-prev')?.addEventListener('click', () => {
    if (cal.view === 'week') {
      cal.selectedIso = addDaysIso(cal.selectedIso, -7);
    } else if (cal.system === 'jalali') {
      cal.jm--;
      if (cal.jm < 1) { cal.jm = 12; cal.jy--; }
    } else {
      cal.gm--;
      if (cal.gm < 1) { cal.gm = 12; cal.gy--; }
    }
    rerender();
  });

  document.getElementById('cal-next')?.addEventListener('click', () => {
    if (cal.view === 'week') {
      cal.selectedIso = addDaysIso(cal.selectedIso, 7);
    } else if (cal.system === 'jalali') {
      cal.jm++;
      if (cal.jm > 12) { cal.jm = 1; cal.jy++; }
    } else {
      cal.gm++;
      if (cal.gm > 12) { cal.gm = 1; cal.gy++; }
    }
    rerender();
  });

  document.getElementById('cal-today')?.addEventListener('click', () => {
    cal.jy = now.jy; cal.jm = now.jm;
    cal.gy = now.gy; cal.gm = now.gm;
    cal.selectedIso = now.iso;
    rerender();
  });

  document.getElementById('cal-toggle-view')?.addEventListener('click', () => {
    cal.view = cal.view === 'month' ? 'week' : 'month';
    rerender();
  });

  document.getElementById('cal-toggle-sys')?.addEventListener('click', () => {
    cal.system = cal.system === 'jalali' ? 'gregorian' : 'jalali';
    rerender();
  });

  document.getElementById('cal-add-event')?.addEventListener('click', () => openEventModal());
  document.getElementById('cal-add-for-day')?.addEventListener('click', () => openEventModal());

  document.querySelectorAll('.cal-cell[data-iso]').forEach((cell) => {
    cell.addEventListener('click', () => {
      cal.selectedIso = cell.dataset.iso;
      rerender();
    });
  });

  document.querySelectorAll('.ev-edit').forEach((btn) => {
    btn.addEventListener('click', () => {
      const ev = state.events.find((x) => x.id === btn.dataset.id);
      if (ev) openEventModal(ev);
    });
  });

  document.querySelectorAll('.ev-del').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.events = state.events.filter((x) => x.id !== btn.dataset.id);
      save(true);
      rerender();
    });
  });
}

// ==========================================================================
// 3. GOALS PAGE (Annual Goals, Milestones, Deadlines, Linked Tasks)
// ==========================================================================
export function renderGoals(ctx) {
  const { state } = ctx;
  const overall = calcOverallProgress(state);

  return `
    <div class="stack">
      <section class="card">
        <div class="row-between">
          <div>
            <h1 style="margin:0 0 4px; font-size:1.3rem">اهداف سال ${toFaDigits(state.profile.planningYears.join(' و '))}</h1>
            <div class="muted-text">پیشرفت کلی اهدافت مستقیماً حرکتت روی مسیر کوه «${escapeHtml(state.profile.wordOfYear)}» رو مشخص می‌کنه.</div>
          </div>
          <div class="row-gap">
            <div class="kpi-num" style="font-size:2rem; color:var(--sapphire-mist)">${toFaDigits(overall)}٪</div>
            <button id="btn-add-goal" class="btn btn-primary">+ هدف جدید</button>
          </div>
        </div>
        <div class="progress-track" style="margin-top:14px">
          <div class="progress-fill" style="width:${overall}%"></div>
        </div>
      </section>

      <div class="stack">
        ${state.goals.map((g) => {
          const pct = calcGoalProgress(state, g);
          const linkedTasks = [];
          Object.entries(state.days).forEach(([iso, d]) => {
            (d.tasks || []).forEach((t) => {
              if (t.goalId === g.id) linkedTasks.push({ ...t, iso });
            });
          });
          return `
            <section class="card">
              <div class="row-between" style="margin-bottom:10px">
                <div>
                  <h2 style="margin:0 0 4px; font-size:1.1rem">${escapeHtml(g.title)}</h2>
                  <div class="row-gap">
                    <span class="pill">سال ${toFaDigits(g.year || 1405)}</span>
                    ${g.deadline ? `<span class="pill">ددلاین: ${formatJalaliShort(g.deadline)}</span>` : '<span class="tiny-text">بدون ددلاین</span>'}
                  </div>
                </div>
                <div class="row-gap">
                  <span class="kpi-num" style="font-size:1.45rem; color:var(--sapphire-mist)">${toFaDigits(pct)}٪</span>
                  <button class="btn-ghost-sm goal-edit-btn" data-id="${g.id}">ویرایش</button>
                  <button class="icon-btn goal-del-btn" data-id="${g.id}" style="width:34px;height:34px">${ICONS.trash}</button>
                </div>
              </div>

              <div class="progress-track" style="margin-bottom:14px">
                <div class="progress-fill" style="width:${pct}%"></div>
              </div>

              ${g.progressMode === 'manual' ? `
                <div class="row-gap" style="margin-bottom:12px">
                  <span class="tiny-text">پیشرفت دستی:</span>
                  <input type="range" min="0" max="100" value="${pct}" class="goal-manual-range" data-id="${g.id}" style="flex:1; accent-color:var(--sapphire)" />
                </div>
              ` : ''}

              <div class="grid-2">
                <!-- Milestones -->
                <div>
                  <div class="row-between" style="margin-bottom:8px">
                    <strong style="font-size:0.9rem">مراحل و زیرکارها (${toFaDigits(g.milestones.length)})</strong>
                  </div>
                  <div class="item-list" style="margin-bottom:8px">
                    ${g.milestones.length === 0 ? `<div class="tiny-text">اولین مرحله این هدف رو اضافه کن تا درصد پیشرفتت خودکار حساب شه.</div>` : ''}
                    ${g.milestones.map((m) => `
                      <div class="task-row ${m.done ? 'done' : ''}" style="padding:8px 10px">
                        <button class="check-btn ms-toggle ${m.done ? 'checked' : ''}" data-gid="${g.id}" data-mid="${m.id}">${ICONS.check}</button>
                        <div class="task-main"><div class="task-text" style="font-size:0.88rem">${escapeHtml(m.title)}</div></div>
                        <button class="icon-btn ms-del" data-gid="${g.id}" data-mid="${m.id}" style="width:28px;height:28px">${ICONS.trash}</button>
                      </div>
                    `).join('')}
                  </div>
                  <form class="form-add-ms row-gap" data-gid="${g.id}" style="flex-wrap:nowrap">
                    <input class="input ms-input" type="text" placeholder="مرحله جدید..." style="padding:8px 11px; font-size:0.86rem" required />
                    <button type="submit" class="btn-ghost-sm" style="flex-shrink:0">+ افزودن</button>
                  </form>
                </div>

                <!-- Linked Daily Tasks -->
                <div>
                  <strong style="font-size:0.9rem; display:block; margin-bottom:8px">کارهای روزانه متصل (${toFaDigits(linkedTasks.length)})</strong>
                  ${linkedTasks.length === 0
                    ? `<div class="tiny-text">وقتی در صفحه «امروز» کاری می‌سازی و به این هدف وصلش می‌کنی، اینجا نمایش داده می‌شه.</div>`
                    : `<div class="item-list">
                        ${linkedTasks.slice(0, 6).map((t) => `
                          <div class="task-row ${t.done ? 'done' : ''}" style="padding:8px 10px">
                            <span class="pill" style="font-size:0.7rem">${t.done ? 'انجام شد' : 'در جریان'}</span>
                            <div class="task-main">
                              <div class="task-text" style="font-size:0.86rem">${escapeHtml(t.title)}</div>
                              <div class="tiny-text">${formatJalaliShort(t.iso)}</div>
                            </div>
                          </div>
                        `).join('')}
                      </div>`
                  }
                </div>
              </div>
            </section>
          `;
        }).join('')}
      </div>
    </div>
  `;
}

export function bindGoals(ctx) {
  const { state, save, rerender, openModal, closeModal } = ctx;

  const openGoalModal = (existing = null) => {
    const g = existing || { id: null, title: '', year: 1405, deadline: '', progressMode: 'auto', manualProgress: 0 };
    openModal(`
      <h3 style="margin-top:0">${existing ? 'ویرایش هدف' : 'تعریف هدف سالانه جدید'}</h3>
      <form id="modal-goal-form" class="stack">
        <div>
          <label class="field-label">عنوان هدف</label>
          <input id="g-title" class="input" value="${escapeHtml(g.title)}" required />
        </div>
        <div class="grid-2">
          <div>
            <label class="field-label">سال هدف</label>
            <select id="g-year" class="select">
              <option value="1405" ${g.year == 1405 ? 'selected' : ''}>۱۴۰۵</option>
              <option value="1406" ${g.year == 1406 ? 'selected' : ''}>۱۴۰۶</option>
            </select>
          </div>
          <div>
            <label class="field-label">ددلاین (اختیاری)</label>
            <input id="g-deadline" type="date" class="input" value="${g.deadline || ''}" />
          </div>
        </div>
        <div>
          <label class="field-label">نحوه محاسبه پیشرفت</label>
          <select id="g-mode" class="select">
            <option value="auto" ${g.progressMode === 'auto' ? 'selected' : ''}>خودکار (بر اساس مراحل و کارهای متصل)</option>
            <option value="manual" ${g.progressMode === 'manual' ? 'selected' : ''}>دستی (با اسلایدر درصد)</option>
          </select>
        </div>
        <div class="row-between">
          <button type="button" class="btn-ghost-sm" data-close-modal>انصراف</button>
          <button type="submit" class="btn btn-primary">ذخیره هدف</button>
        </div>
      </form>
    `, () => {
      document.getElementById('modal-goal-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const title = document.getElementById('g-title').value.trim();
        if (!title) return;
        if (existing) {
          existing.title = title;
          existing.year = Number(document.getElementById('g-year').value);
          existing.deadline = document.getElementById('g-deadline').value;
          existing.progressMode = document.getElementById('g-mode').value;
        } else {
          state.goals.push({
            id: uid('goal'),
            title,
            year: Number(document.getElementById('g-year').value),
            deadline: document.getElementById('g-deadline').value,
            progressMode: document.getElementById('g-mode').value,
            manualProgress: 0,
            milestones: [],
          });
        }
        save(true);
        closeModal();
        rerender();
      });
    });
  };

  document.getElementById('btn-add-goal')?.addEventListener('click', () => openGoalModal());
  document.querySelectorAll('.goal-edit-btn').forEach((b) => {
    b.addEventListener('click', () => {
      const g = state.goals.find((x) => x.id === b.dataset.id);
      if (g) openGoalModal(g);
    });
  });
  document.querySelectorAll('.goal-del-btn').forEach((b) => {
    b.addEventListener('click', () => {
      if (confirm('این هدف حذف شود؟')) {
        state.goals = state.goals.filter((x) => x.id !== b.dataset.id);
        save(true);
        rerender();
      }
    });
  });
  document.querySelectorAll('.goal-manual-range').forEach((r) => {
    r.addEventListener('input', () => {
      const g = state.goals.find((x) => x.id === r.dataset.id);
      if (g) { g.manualProgress = Number(r.value); save(false); rerender(); }
    });
  });
  document.querySelectorAll('.form-add-ms').forEach((form) => {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const g = state.goals.find((x) => x.id === form.dataset.gid);
      const inp = form.querySelector('.ms-input');
      const title = inp.value.trim();
      if (!g || !title) return;
      g.milestones.push({ id: uid('ms'), title, done: false });
      save(true);
      rerender();
    });
  });
  document.querySelectorAll('.ms-toggle').forEach((btn) => {
    btn.addEventListener('click', () => {
      const g = state.goals.find((x) => x.id === btn.dataset.gid);
      const m = g?.milestones.find((x) => x.id === btn.dataset.mid);
      if (!m) return;
      m.done = !m.done;
      hapticTap('light');
      if (m.done) launchConfetti(state.appearance.reducedMotion);
      save(true);
      rerender();
    });
  });
  document.querySelectorAll('.ms-del').forEach((btn) => {
    btn.addEventListener('click', () => {
      const g = state.goals.find((x) => x.id === btn.dataset.gid);
      if (!g) return;
      g.milestones = g.milestones.filter((x) => x.id !== btn.dataset.mid);
      save(true);
      rerender();
    });
  });
}

// ==========================================================================
// 4. HEALTH PAGE (Exercise, Sleep, Water, Mood History, Habit Consistency)
// ==========================================================================
export function renderHealth(ctx) {
  const { state, now } = ctx;
  const todayIso = now.iso;
  const last14 = Array.from({ length: 14 }, (_, i) => addDaysIso(todayIso, -(13 - i)));
  const last30 = Array.from({ length: 30 }, (_, i) => addDaysIso(todayIso, -(29 - i)));

  const totalWorkoutMins = state.health.exercises.reduce((a, e) => a + (Number(e.minutes) || 0), 0);
  const avgSleep = state.health.sleeps.length
    ? (state.health.sleeps.reduce((a, s) => a + (Number(s.hours) || 0), 0) / state.health.sleeps.length).toFixed(1)
    : '0';
  const totalFocusMins = state.health.focusSessions.reduce((a, f) => a + (Number(f.minutes) || 0), 0);
  const todayWater = state.days[todayIso]?.water || 0;

  return `
    <div class="stack">
      <div class="grid-4">
        <div class="card">
          <div class="tiny-text">مجموع تمرین ثبت‌شده</div>
          <div class="kpi-num" style="font-size:1.6rem; margin-top:6px">${toFaDigits(totalWorkoutMins)} <span style="font-size:0.85rem">دقیقه</span></div>
        </div>
        <div class="card">
          <div class="tiny-text">میانگین خواب ثبت‌شده</div>
          <div class="kpi-num" style="font-size:1.6rem; margin-top:6px">${toFaDigits(avgSleep)} <span style="font-size:0.85rem">ساعت</span></div>
        </div>
        <div class="card">
          <div class="tiny-text">آب امروز</div>
          <div class="kpi-num" style="font-size:1.6rem; margin-top:6px">${toFaDigits(todayWater)} / ${toFaDigits(state.profile.waterTarget)} <span style="font-size:0.85rem">لیوان</span></div>
        </div>
        <div class="card">
          <div class="tiny-text">زمان تمرکز و مطالعه</div>
          <div class="kpi-num" style="font-size:1.6rem; margin-top:6px">${toFaDigits(totalFocusMins)} <span style="font-size:0.85rem">دقیقه</span></div>
        </div>
      </div>

      <div class="grid-2">
        <!-- Exercise Tracker -->
        <section class="card">
          <div class="card-head">
            <h2 class="card-title">ثبت ورزش و فعالیت بدنی</h2>
          </div>
          <form id="form-add-exercise" class="stack" style="gap:9px; margin-bottom:14px">
            <div class="grid-2">
              <input id="ex-type" class="input" placeholder="نوع تمرین (مثلاً: پیاده‌روی، باشگاه، بارفیکس)" required />
              <input id="ex-mins" type="number" min="1" class="input" placeholder="مدت (دقیقه)" required />
            </div>
            <div class="row-gap" style="flex-wrap:nowrap">
              <input id="ex-date" type="date" class="input" value="${todayIso}" />
              <button type="submit" class="btn btn-primary" style="flex-shrink:0">ثبت تمرین</button>
            </div>
          </form>
          <div class="item-list">
            ${state.health.exercises.length === 0 ? `<div class="tiny-text">هنوز تمرینی ثبت نشده است.</div>` : ''}
            ${state.health.exercises.slice(0, 8).map((e) => `
              <div class="task-row">
                <span class="pill kpi-num">${toFaDigits(e.minutes)} دقیقه</span>
                <div class="task-main">
                  <div class="task-text">${escapeHtml(e.type)}</div>
                  <div class="tiny-text">${formatJalaliShort(e.date)}</div>
                </div>
                <button class="icon-btn ex-del" data-id="${e.id}" style="width:30px;height:30px">${ICONS.trash}</button>
              </div>
            `).join('')}
          </div>
        </section>

        <!-- Sleep Tracker -->
        <section class="card">
          <div class="card-head">
            <h2 class="card-title">ثبت خواب</h2>
          </div>
          <form id="form-add-sleep" class="stack" style="gap:9px; margin-bottom:14px">
            <div class="grid-2">
              <input id="sl-hours" type="number" step="0.5" min="0" max="24" class="input" placeholder="مدت خواب (ساعت، مثلاً 7.5)" required />
              <select id="sl-quality" class="select">
                <option value="5">کیفیت خواب: عالی (۵)</option>
                <option value="4" selected>کیفیت خواب: خوب (۴)</option>
                <option value="3">کیفیت خواب: معمولی (۳)</option>
                <option value="2">کیفیت خواب: ضعیف (۲)</option>
                <option value="1">کیفیت خواب: خیلی بد (۱)</option>
              </select>
            </div>
            <div class="row-gap" style="flex-wrap:nowrap">
              <input id="sl-date" type="date" class="input" value="${todayIso}" />
              <button type="submit" class="btn btn-primary" style="flex-shrink:0">ثبت خواب</button>
            </div>
          </form>
          <div class="item-list">
            ${state.health.sleeps.length === 0 ? `<div class="tiny-text">هنوز گزارشی از خواب ثبت نشده است.</div>` : ''}
            ${state.health.sleeps.slice(0, 8).map((s) => `
              <div class="task-row">
                <span class="pill kpi-num">${toFaDigits(s.hours)} ساعت</span>
                <div class="task-main">
                  <div class="task-text">کیفیت ${toFaDigits(s.quality)} از ۵</div>
                  <div class="tiny-text">${formatJalaliShort(s.date)}</div>
                </div>
                <button class="icon-btn sl-del" data-id="${s.id}" style="width:30px;height:30px">${ICONS.trash}</button>
              </div>
            `).join('')}
          </div>
        </section>
      </div>

      <!-- Mood & Water 14-Day History -->
      <section class="card">
        <div class="card-head">
          <h2 class="card-title">روند ۱۴ روز اخیر (حال روحی و مصرف آب)</h2>
        </div>
        <div style="display:grid; grid-template-columns:repeat(14, 1fr); gap:6px; align-items:end; min-height:110px">
          ${last14.map((iso) => {
            const d = state.days[iso] || {};
            const mood = d.mood || 0;
            const waterPct = Math.min(100, Math.round(((d.water || 0) / Math.max(1, state.profile.waterTarget)) * 100));
            const j = toJalaali(...Object.values(parseIso(iso)));
            return `
              <div style="display:flex; flex-direction:column; align-items:center; gap:5px" title="${formatJalaliShort(iso)} | آب: ${d.water || 0} | حال: ${mood || 'ثبت نشده'}">
                <div style="width:14px; height:14px; border-radius:50%; background:${mood ? `var(--mood-${mood})` : 'rgba(128,168,240,0.14)'}"></div>
                <div style="width:100%; max-width:18px; height:58px; border-radius:6px; background:rgba(128,168,240,0.1); display:flex; align-items:flex-end; overflow:hidden">
                  <div style="width:100%; height:${waterPct}%; background:linear-gradient(180deg, var(--sapphire-soft), var(--primary))"></div>
                </div>
                <span class="tiny-text kpi-num" style="font-size:0.68rem">${toFaDigits(j.jd)}</span>
              </div>
            `;
          }).join('')}
        </div>
      </section>

      <!-- Habit Consistency Statistics (30-Day) -->
      <section class="card">
        <div class="card-head">
          <h2 class="card-title">ثبات عادت‌ها در ۳۰ روز اخیر</h2>
        </div>
        <div class="stack" style="gap:12px">
          ${state.habits.map((h) => {
            const doneCount = last30.filter((iso) => state.days[iso]?.habitsDone?.[h.id]).length;
            const pct = Math.round((doneCount / 30) * 100);
            return `
              <div>
                <div class="row-between" style="margin-bottom:6px">
                  <strong>${escapeHtml(h.title)}</strong>
                  <span class="pill kpi-num">${toFaDigits(doneCount)} از ۳۰ روز (${toFaDigits(pct)}٪)</span>
                </div>
                <div style="display:grid; grid-template-columns:repeat(30, 1fr); gap:3px">
                  ${last30.map((iso) => {
                    const ok = !!state.days[iso]?.habitsDone?.[h.id];
                    return `<div title="${formatJalaliShort(iso)}" style="height:14px; border-radius:4px; background:${ok ? 'var(--sapphire)' : 'rgba(128,168,240,0.1)'}"></div>`;
                  }).join('')}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </section>
    </div>
  `;
}

export function bindHealth(ctx) {
  const { state, save, rerender } = ctx;
  document.getElementById('form-add-exercise')?.addEventListener('submit', (e) => {
    e.preventDefault();
    state.health.exercises.unshift({
      id: uid('ex'),
      type: document.getElementById('ex-type').value.trim(),
      minutes: Number(document.getElementById('ex-mins').value) || 0,
      date: document.getElementById('ex-date').value,
    });
    hapticTap('light');
    save(true);
    rerender();
  });
  document.querySelectorAll('.ex-del').forEach((b) => {
    b.addEventListener('click', () => {
      state.health.exercises = state.health.exercises.filter((x) => x.id !== b.dataset.id);
      save(true);
      rerender();
    });
  });
  document.getElementById('form-add-sleep')?.addEventListener('submit', (e) => {
    e.preventDefault();
    state.health.sleeps.unshift({
      id: uid('sl'),
      hours: Number(document.getElementById('sl-hours').value) || 0,
      quality: Number(document.getElementById('sl-quality').value) || 4,
      date: document.getElementById('sl-date').value,
    });
    hapticTap('light');
    save(true);
    rerender();
  });
  document.querySelectorAll('.sl-del').forEach((b) => {
    b.addEventListener('click', () => {
      state.health.sleeps = state.health.sleeps.filter((x) => x.id !== b.dataset.id);
      save(true);
      rerender();
    });
  });
}

// ==========================================================================
// 5. FINANCES PAGE (Income/Expense, Monthly Overview, Animated Savings Jar)
// ==========================================================================
export function renderFinances(ctx) {
  const { state, now } = ctx;
  const cur = state.profile.currency || 'تومان';
  const curJ = toJalaali(now.gy, now.gm, now.gd);

  const monthTxs = state.finances.transactions.filter((tx) => {
    if (!tx.date) return false;
    const j = toJalaali(...Object.values(parseIso(tx.date)));
    return j.jy === curJ.jy && j.jm === curJ.jm;
  });

  const income = monthTxs.filter((t) => t.type === 'income').reduce((a, b) => a + Number(b.amount || 0), 0);
  const expense = monthTxs.filter((t) => t.type === 'expense').reduce((a, b) => a + Number(b.amount || 0), 0);
  const balance = income - expense;

  const totalSaved = state.finances.savingsGoals.reduce((a, g) => a + Number(g.saved || 0), 0);
  const totalTarget = state.finances.savingsGoals.reduce((a, g) => a + Number(g.target || 0), 0);

  return `
    <div class="stack">
      <!-- Monthly Financial Overview -->
      <div class="grid-3">
        <div class="card">
          <div class="tiny-text">درآمد ${JALALI_MONTHS[curJ.jm - 1]}</div>
          <div class="kpi-num" style="font-size:1.45rem; color:var(--tone-ok); margin-top:6px">${formatMoney(income, cur)}</div>
        </div>
        <div class="card">
          <div class="tiny-text">هزینه ${JALALI_MONTHS[curJ.jm - 1]}</div>
          <div class="kpi-num" style="font-size:1.45rem; color:var(--tone-bad); margin-top:6px">${formatMoney(expense, cur)}</div>
        </div>
        <div class="card">
          <div class="tiny-text">تراز این ماه</div>
          <div class="kpi-num" style="font-size:1.45rem; color:var(--sapphire-mist); margin-top:6px">${formatMoney(balance, cur)}</div>
        </div>
      </div>

      <div class="grid-main-side">
        <!-- Transactions -->
        <section class="card">
          <div class="card-head">
            <h2 class="card-title">${ICONS.finances} ثبت درآمد و هزینه</h2>
            <span class="tiny-text">واحد پول: ${escapeHtml(cur)}</span>
          </div>
          <form id="form-add-tx" class="stack" style="gap:9px; margin-bottom:14px">
            <div class="grid-2">
              <select id="tx-type" class="select">
                <option value="expense">هزینه</option>
                <option value="income">درآمد</option>
              </select>
              <input id="tx-amount" type="number" min="1" class="input" placeholder="مبلغ (${escapeHtml(cur)})" required />
            </div>
            <div class="grid-2">
              <input id="tx-cat" class="input" placeholder="دسته‌بندی (خوراک، رفت‌وآمد، کتاب...)" required />
              <input id="tx-date" type="date" class="input" value="${now.iso}" />
            </div>
            <div class="row-gap" style="flex-wrap:nowrap">
              <input id="tx-note" class="input" placeholder="توضیح کوتاه (اختیاری)" />
              <button type="submit" class="btn btn-primary" style="flex-shrink:0">ثبت تراکنش</button>
            </div>
          </form>

          <div class="item-list">
            ${state.finances.transactions.length === 0 ? `<div class="muted-text" style="text-align:center; padding:16px 0">هنوز تراکنشی ثبت نشده است.</div>` : ''}
            ${state.finances.transactions.slice(0, 15).map((tx) => `
              <div class="task-row">
                <span class="pill" style="color:${tx.type === 'income' ? 'var(--tone-ok)' : 'var(--tone-bad)'}">${tx.type === 'income' ? 'درآمد' : 'هزینه'}</span>
                <div class="task-main">
                  <div class="task-text" style="font-weight:600">${escapeHtml(tx.category)} ${tx.note ? `— ${escapeHtml(tx.note)}` : ''}</div>
                  <div class="tiny-text">${formatJalaliShort(tx.date)}</div>
                </div>
                <strong class="kpi-num">${formatMoney(tx.amount, cur)}</strong>
                <button class="icon-btn tx-del" data-id="${tx.id}" style="width:30px;height:30px">${ICONS.trash}</button>
              </div>
            `).join('')}
          </div>
        </section>

        <!-- Animated Savings Jar + Savings Goals -->
        <section class="card">
          <div class="card-head">
            <h2 class="card-title">قلک و اهداف پس‌انداز</h2>
            <button id="btn-add-saving" class="btn-ghost-sm">+ هدف پس‌انداز</button>
          </div>

          ${renderSavingsJarSVG(totalSaved, totalTarget, escapeHtml(cur))}

          <div class="item-list" style="margin-top:16px">
            ${state.finances.savingsGoals.length === 0 ? `<div class="tiny-text" style="text-align:center">یه هدف پس‌انداز بساز تا قلک شیشه‌ای پر شه!</div>` : ''}
            ${state.finances.savingsGoals.map((sg) => {
              const p = sg.target > 0 ? Math.min(100, Math.round((sg.saved / sg.target) * 100)) : 0;
              return `
                <div class="task-row" style="flex-direction:column; align-items:stretch; gap:8px">
                  <div class="row-between">
                    <strong>${escapeHtml(sg.title)}</strong>
                    <span class="kpi-num">${toFaDigits(p)}٪</span>
                  </div>
                  <div class="progress-track"><div class="progress-fill" style="width:${p}%"></div></div>
                  <div class="row-between">
                    <span class="tiny-text">${formatMoney(sg.saved, cur)} از ${formatMoney(sg.target, cur)}</span>
                    <div class="row-gap">
                      <button class="btn-ghost-sm sg-deposit" data-id="${sg.id}">+ واریز</button>
                      <button class="icon-btn sg-del" data-id="${sg.id}" style="width:28px;height:28px">${ICONS.trash}</button>
                    </div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </section>
      </div>
    </div>
  `;
}

export function bindFinances(ctx) {
  const { state, save, rerender, openModal, closeModal } = ctx;
  document.getElementById('form-add-tx')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const amount = Number(document.getElementById('tx-amount').value);
    if (!amount) return;
    state.finances.transactions.unshift({
      id: uid('tx'),
      type: document.getElementById('tx-type').value,
      amount,
      category: document.getElementById('tx-cat').value.trim(),
      date: document.getElementById('tx-date').value,
      note: document.getElementById('tx-note').value.trim(),
    });
    hapticTap('light');
    save(true);
    rerender();
  });

  document.querySelectorAll('.tx-del').forEach((b) => {
    b.addEventListener('click', () => {
      state.finances.transactions = state.finances.transactions.filter((x) => x.id !== b.dataset.id);
      save(true);
      rerender();
    });
  });

  document.getElementById('btn-add-saving')?.addEventListener('click', () => {
    openModal(`
      <h3 style="margin-top:0">هدف پس‌انداز جدید</h3>
      <form id="modal-sg-form" class="stack">
        <div><label class="field-label">عنوان (مثلاً: خرید تبلت، سفر...)</label><input id="sg-title" class="input" required /></div>
        <div class="grid-2">
          <div><label class="field-label">مبلغ هدف</label><input id="sg-target" type="number" min="1" class="input" required /></div>
          <div><label class="field-label">مبلغ فعلی</label><input id="sg-saved" type="number" min="0" value="0" class="input" /></div>
        </div>
        <div class="row-between">
          <button type="button" class="btn-ghost-sm" data-close-modal>انصراف</button>
          <button type="submit" class="btn btn-primary">ذخیره</button>
        </div>
      </form>
    `, () => {
      document.getElementById('modal-sg-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        state.finances.savingsGoals.push({
          id: uid('sg'),
          title: document.getElementById('sg-title').value.trim(),
          target: Number(document.getElementById('sg-target').value) || 0,
          saved: Number(document.getElementById('sg-saved').value) || 0,
        });
        save(true);
        closeModal();
        rerender();
      });
    });
  });

  document.querySelectorAll('.sg-deposit').forEach((b) => {
    b.addEventListener('click', () => {
      const sg = state.finances.savingsGoals.find((x) => x.id === b.dataset.id);
      if (!sg) return;
      openModal(`
        <h3 style="margin-top:0">واریز به قلک «${escapeHtml(sg.title)}»</h3>
        <form id="modal-dep-form" class="stack">
          <div><label class="field-label">مبلغ واریزی (${escapeHtml(state.profile.currency)})</label><input id="dep-amt" type="number" min="1" class="input" required /></div>
          <div class="row-between">
            <button type="button" class="btn-ghost-sm" data-close-modal>انصراف</button>
            <button type="submit" class="btn btn-primary">افزودن به قلک</button>
          </div>
        </form>
      `, () => {
        document.getElementById('modal-dep-form')?.addEventListener('submit', (e) => {
          e.preventDefault();
          sg.saved = (Number(sg.saved) || 0) + (Number(document.getElementById('dep-amt').value) || 0);
          hapticTap('medium');
          launchConfetti(state.appearance.reducedMotion);
          save(true);
          closeModal();
          rerender();
        });
      });
    });
  });

  document.querySelectorAll('.sg-del').forEach((b) => {
    b.addEventListener('click', () => {
      state.finances.savingsGoals = state.finances.savingsGoals.filter((x) => x.id !== b.dataset.id);
      save(true);
      rerender();
    });
  });
}
