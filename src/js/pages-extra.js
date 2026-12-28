// ==========================================================================
// Pages 6–10: CONTENT, VISION BOARD, YEAR IN DOTS, MONTHLY RESET, SETTINGS
// ==========================================================================

import {
  JALALI_MONTHS, toGregorian, jalaaliMonthLength, isLeapJalaaliYear,
  toFaDigits, formatJalaliFull, formatJalaliShort, formatGregorianFa,
  isoFromGregorian, pad2,
} from './jalali.js';
import {
  ensureDay, uid, downloadFile, exportDatasetCSV,
  mergeWithDefaults, mergeImportedBackup,
} from './db.js';
import { ICONS } from './visuals.js';
import {
  MOODS, escapeHtml, calcGoalProgress,
} from './pages-core.js';
import {
  isNativeAndroid, scheduleAllLocalNotifications, sendTestNotification, hapticTap,
} from './native.js';

const CONTENT_STAGES = [
  { key: 'idea', label: 'ایده' },
  { key: 'production', label: 'در حال ساخت' },
  { key: 'ready', label: 'آماده انتشار' },
  { key: 'published', label: 'منتشر شده' },
];

const PLATFORMS = ['یوتیوب', 'اینستاگرام', 'تلگرام', 'وبلاگ', 'پادکست', 'سایر'];

// ==========================================================================
// 6. CONTENT PAGE (Idea Bank, Pipeline, Publishing Calendar, Platforms)
// ==========================================================================
export function renderContent(ctx) {
  const { state, now } = ctx;
  const scheduled = [...state.content.items]
    .filter((i) => i.publishDate)
    .sort((a, b) => a.publishDate.localeCompare(b.publishDate));

  return `
    <div class="stack">
      <div class="grid-2">
        <!-- Idea Bank -->
        <section class="card">
          <div class="card-head">
            <h2 class="card-title">${ICONS.content} بانک ایده‌های محتوا</h2>
            <span class="pill kpi-num">${toFaDigits(state.content.ideas.length)} ایده</span>
          </div>
          <form id="form-add-idea" class="row-gap" style="flex-wrap:nowrap; margin-bottom:12px">
            <input id="idea-title" class="input" placeholder="ایده جدیدی به ذهنت رسید؟ همینجا بنویس..." required />
            <button type="submit" class="btn btn-primary" style="flex-shrink:0">ذخیره</button>
          </form>
          <div class="item-list">
            ${state.content.ideas.length === 0 ? `<div class="tiny-text">بانک ایده خالی است.</div>` : ''}
            ${state.content.ideas.map((idea) => `
              <div class="task-row">
                <div class="task-main"><div class="task-text">${escapeHtml(idea.title)}</div></div>
                <button class="btn-ghost-sm idea-promote" data-id="${idea.id}">انتقال به خط تولید</button>
                <button class="icon-btn idea-del" data-id="${idea.id}" style="width:30px;height:30px">${ICONS.trash}</button>
              </div>
            `).join('')}
          </div>
        </section>

        <!-- Publishing Calendar -->
        <section class="card">
          <div class="card-head">
            <h2 class="card-title">${ICONS.calendar} تقویم انتشار</h2>
            <button id="btn-add-content-item" class="btn btn-primary">+ محتوای جدید</button>
          </div>
          <div class="item-list">
            ${scheduled.length === 0 ? `<div class="tiny-text">هنوز محتوایی با تاریخ انتشار ثبت نشده است.</div>` : ''}
            ${scheduled.map((item) => `
              <div class="task-row">
                <span class="pill">${escapeHtml(item.platform)}</span>
                <div class="task-main">
                  <div class="task-text" style="font-weight:600">${escapeHtml(item.title)}</div>
                  <div class="tiny-text">${formatJalaliShort(item.publishDate)} • ${CONTENT_STAGES.find((s) => s.key === item.stage)?.label || ''}</div>
                </div>
              </div>
            `).join('')}
          </div>
        </section>
      </div>

      <!-- Production Pipeline -->
      <section class="card">
        <div class="card-head">
          <h2 class="card-title">خط تولید محتوا (Pipeline)</h2>
        </div>
        <div class="pipeline-board">
          ${CONTENT_STAGES.map((st, sIdx) => {
            const list = state.content.items.filter((i) => i.stage === st.key);
            return `
              <div class="pipeline-col">
                <div class="row-between">
                  <strong style="font-size:0.88rem">${st.label}</strong>
                  <span class="pill kpi-num">${toFaDigits(list.length)}</span>
                </div>
                ${list.length === 0 ? `<div class="tiny-text" style="margin-top:12px">خالی</div>` : ''}
                ${list.map((item) => `
                  <div class="pipeline-item">
                    <div style="font-weight:700; font-size:0.88rem">${escapeHtml(item.title)}</div>
                    <div class="row-between" style="margin-top:6px">
                      <span class="tiny-text">${escapeHtml(item.platform)}</span>
                      ${item.publishDate ? `<span class="tiny-text">${formatJalaliShort(item.publishDate)}</span>` : ''}
                    </div>
                    <div class="row-between" style="margin-top:9px">
                      ${sIdx < CONTENT_STAGES.length - 1
                        ? `<button class="btn-ghost-sm content-advance" data-id="${item.id}" style="padding:4px 8px; font-size:0.74rem">مرحله بعد ←</button>`
                        : `<span class="tiny-text" style="color:var(--tone-ok)">منتشر شد</span>`
                      }
                      <button class="icon-btn content-del" data-id="${item.id}" style="width:26px;height:26px">${ICONS.trash}</button>
                    </div>
                  </div>
                `).join('')}
              </div>
            `;
          }).join('')}
        </div>
      </section>
    </div>
  `;
}

export function bindContent(ctx) {
  const { state, now, save, rerender, openModal, closeModal } = ctx;

  document.getElementById('form-add-idea')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const title = document.getElementById('idea-title').value.trim();
    if (!title) return;
    state.content.ideas.unshift({ id: uid('idea'), title });
    save(true);
    rerender();
  });

  document.querySelectorAll('.idea-del').forEach((b) => {
    b.addEventListener('click', () => {
      state.content.ideas = state.content.ideas.filter((x) => x.id !== b.dataset.id);
      save(true);
      rerender();
    });
  });

  document.querySelectorAll('.idea-promote').forEach((b) => {
    b.addEventListener('click', () => {
      const idea = state.content.ideas.find((x) => x.id === b.dataset.id);
      if (!idea) return;
      state.content.items.unshift({
        id: uid('cnt'),
        title: idea.title,
        platform: 'یوتیوب',
        stage: 'idea',
        publishDate: '',
      });
      state.content.ideas = state.content.ideas.filter((x) => x.id !== idea.id);
      save(true);
      rerender();
    });
  });

  document.getElementById('btn-add-content-item')?.addEventListener('click', () => {
    openModal(`
      <h3 style="margin-top:0">افزودن محتوا به خط تولید</h3>
      <form id="modal-cnt-form" class="stack">
        <div><label class="field-label">عنوان محتوا</label><input id="cnt-title" class="input" required /></div>
        <div class="grid-2">
          <div>
            <label class="field-label">پلتفرم</label>
            <select id="cnt-platform" class="select">${PLATFORMS.map((p) => `<option value="${p}">${p}</option>`).join('')}</select>
          </div>
          <div>
            <label class="field-label">مرحله</label>
            <select id="cnt-stage" class="select">${CONTENT_STAGES.map((s) => `<option value="${s.key}">${s.label}</option>`).join('')}</select>
          </div>
        </div>
        <div><label class="field-label">تاریخ انتشار (اختیاری)</label><input id="cnt-date" type="date" class="input" value="${now.iso}" /></div>
        <div class="row-between">
          <button type="button" class="btn-ghost-sm" data-close-modal>انصراف</button>
          <button type="submit" class="btn btn-primary">ثبت محتوا</button>
        </div>
      </form>
    `, () => {
      document.getElementById('modal-cnt-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        state.content.items.unshift({
          id: uid('cnt'),
          title: document.getElementById('cnt-title').value.trim(),
          platform: document.getElementById('cnt-platform').value,
          stage: document.getElementById('cnt-stage').value,
          publishDate: document.getElementById('cnt-date').value,
        });
        save(true);
        closeModal();
        rerender();
      });
    });
  });

  document.querySelectorAll('.content-advance').forEach((b) => {
    b.addEventListener('click', () => {
      const item = state.content.items.find((x) => x.id === b.dataset.id);
      if (!item) return;
      const idx = CONTENT_STAGES.findIndex((s) => s.key === item.stage);
      if (idx >= 0 && idx < CONTENT_STAGES.length - 1) {
        item.stage = CONTENT_STAGES[idx + 1].key;
        hapticTap('light');
        save(true);
        rerender();
      }
    });
  });

  document.querySelectorAll('.content-del').forEach((b) => {
    b.addEventListener('click', () => {
      state.content.items = state.content.items.filter((x) => x.id !== b.dataset.id);
      save(true);
      rerender();
    });
  });
}

// ==========================================================================
// 7. VISION BOARD (Upload Images, Drag & Resize with Mouse & Touch, Quotes)
// ==========================================================================
export function renderVision(ctx) {
  const { state } = ctx;
  return `
    <div class="stack">
      <section class="card">
        <div class="row-between">
          <div>
            <h1 style="margin:0 0 4px; font-size:1.25rem">ویژن‌بورد شخصی فرزاد</h1>
            <div class="tiny-text">عکس‌ها و جمله‌های انگیزشی رو آپلود کن، بکش و جابه‌جا کن یا گوشه پایین-چپ کارت رو برای تغییر اندازه بکش.</div>
          </div>
          <div class="row-gap">
            <label class="btn btn-primary" style="cursor:pointer">
              + آپلود تصویر
              <input id="input-vision-img" type="file" accept="image/*" style="display:none" />
            </label>
            <button id="btn-vision-quote" class="btn">+ نقل‌قول / یادداشت</button>
            <button id="btn-vision-tidy" class="btn-ghost-sm">چیدمان منظم</button>
          </div>
        </div>
      </section>

      <div id="vision-canvas" class="vision-canvas">
        ${state.visionBoard.length === 0 ? `
          <div style="position:absolute; inset:0; display:flex; align-items:center; justify-content:center; text-align:center; padding:24px; pointer-events:none">
            <div>
              <div style="font-weight:700; margin-bottom:6px">تابلوی آرزوهایت آماده است</div>
              <div class="muted-text">تصاویر دلخواه یا نقل‌قول‌های مسیرت رو اضافه کن — همه‌چیز کاملاً آفلاین روی دستگاه خودت ذخیره می‌شه.</div>
            </div>
          </div>
        ` : ''}

        ${state.visionBoard.map((item) => `
          <div
            class="vision-item"
            data-id="${item.id}"
            style="left:${item.x}px; top:${item.y}px; width:${item.w}px; height:${item.h}px; z-index:${item.z || 1}"
          >
            <div class="vision-controls">
              <button class="vision-ctrl-btn vision-front" data-id="${item.id}" title="آوردن به جلو">▲</button>
              <button class="vision-ctrl-btn vision-del" data-id="${item.id}" title="حذف">✕</button>
            </div>
            ${item.type === 'image'
              ? `<img src="${item.src}" alt="${escapeHtml(item.caption || 'تصویر ویژن‌بورد')}" />`
              : `<div class="vision-quote-body">
                   <div style="font-size:1.05rem; font-weight:700; line-height:1.7">«${escapeHtml(item.text)}»</div>
                   ${item.author ? `<div class="tiny-text" style="margin-top:8px">— ${escapeHtml(item.author)}</div>` : ''}
                 </div>`
            }
            <div class="vision-resize" data-resize-id="${item.id}" title="تغییر اندازه"></div>
          </div>
        `).join('')}
      </div>
    </div>
  `;
}

function compressImageFile(file, maxDim = 900) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const c = document.createElement('canvas');
        c.width = w; c.height = h;
        c.getContext('2d').drawImage(img, 0, 0, w, h);
        resolve(c.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = reject;
      img.src = reader.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export function bindVision(ctx) {
  const { state, save, rerender, openModal, closeModal, toast } = ctx;
  const canvas = document.getElementById('vision-canvas');

  document.getElementById('input-vision-img')?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const src = await compressImageFile(file);
      const maxZ = state.visionBoard.reduce((m, i) => Math.max(m, i.z || 1), 1);
      state.visionBoard.push({
        id: uid('vis'),
        type: 'image',
        src,
        x: 24 + (state.visionBoard.length % 5) * 24,
        y: 24 + (state.visionBoard.length % 5) * 24,
        w: 230,
        h: 220,
        z: maxZ + 1,
      });
      save(true);
      rerender();
      toast('تصویر با موفقیت به ویژن‌بورد اضافه شد.');
    } catch {
      toast('خطا در خواندن تصویر.');
    }
  });

  document.getElementById('btn-vision-quote')?.addEventListener('click', () => {
    openModal(`
      <h3 style="margin-top:0">افزودن نقل‌قول یا یادداشت انگیزشی</h3>
      <form id="modal-quote-form" class="stack">
        <div><label class="field-label">متن نقل‌قول یا یادداشت</label><textarea id="vq-text" class="textarea" required placeholder="مثلاً: بجنگ؛ هیچ‌کس قرار نیست جای تو این مسیر رو بره."></textarea></div>
        <div><label class="field-label">نویسنده / عنوان کوتاه (اختیاری)</label><input id="vq-author" class="input" /></div>
        <div class="row-between">
          <button type="button" class="btn-ghost-sm" data-close-modal>انصراف</button>
          <button type="submit" class="btn btn-primary">افزودن به بورد</button>
        </div>
      </form>
    `, () => {
      document.getElementById('modal-quote-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const maxZ = state.visionBoard.reduce((m, i) => Math.max(m, i.z || 1), 1);
        state.visionBoard.push({
          id: uid('vis'),
          type: 'quote',
          text: document.getElementById('vq-text').value.trim(),
          author: document.getElementById('vq-author').value.trim(),
          x: 30 + (state.visionBoard.length % 4) * 28,
          y: 30 + (state.visionBoard.length % 4) * 28,
          w: 240,
          h: 170,
          z: maxZ + 1,
        });
        save(true);
        closeModal();
        rerender();
      });
    });
  });

  document.getElementById('btn-vision-tidy')?.addEventListener('click', () => {
    const cw = canvas?.clientWidth || 720;
    const cols = Math.max(1, Math.floor((cw - 24) / 245));
    state.visionBoard.forEach((item, idx) => {
      item.w = Math.min(230, cw - 32);
      item.h = 190;
      item.x = 16 + (idx % cols) * (item.w + 14);
      item.y = 16 + Math.floor(idx / cols) * 206;
    });
    save(true);
    rerender();
  });

  document.querySelectorAll('.vision-del').forEach((b) => {
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      state.visionBoard = state.visionBoard.filter((x) => x.id !== b.dataset.id);
      save(true);
      rerender();
    });
  });

  document.querySelectorAll('.vision-front').forEach((b) => {
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      const maxZ = state.visionBoard.reduce((m, i) => Math.max(m, i.z || 1), 1);
      const item = state.visionBoard.find((x) => x.id === b.dataset.id);
      if (item) { item.z = maxZ + 1; save(true); rerender(); }
    });
  });

  // Pointer Events (works smoothly for BOTH Mouse & Android Touch!)
  canvas?.querySelectorAll('.vision-item').forEach((el) => {
    const id = el.dataset.id;
    const item = state.visionBoard.find((x) => x.id === id);
    if (!item) return;

    const resizeHandle = el.querySelector('.vision-resize');

    el.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.vision-controls') || e.target.closest('.vision-resize')) return;
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      const startX = e.clientX;
      const startY = e.clientY;
      const origX = item.x;
      const origY = item.y;
      const maxZ = state.visionBoard.reduce((m, i) => Math.max(m, i.z || 1), 1);
      item.z = maxZ + 1;
      el.style.zIndex = item.z;

      const onMove = (ev) => {
        item.x = Math.max(0, Math.min(canvas.clientWidth - item.w, origX + (ev.clientX - startX)));
        item.y = Math.max(0, Math.min(canvas.clientHeight - item.h, origY + (ev.clientY - startY)));
        el.style.left = `${item.x}px`;
        el.style.top = `${item.y}px`;
      };
      const onUp = () => {
        el.removeEventListener('pointermove', onMove);
        el.removeEventListener('pointerup', onUp);
        save(false);
      };
      el.addEventListener('pointermove', onMove);
      el.addEventListener('pointerup', onUp);
    });

    resizeHandle?.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      resizeHandle.setPointerCapture(e.pointerId);
      const startX = e.clientX;
      const startY = e.clientY;
      const origW = item.w;
      const origH = item.h;
      const origX = item.x;

      const onMove = (ev) => {
        // Bottom-left handle: dragging left increases width, dragging down increases height
        const dx = startX - ev.clientX;
        const dy = ev.clientY - startY;
        const newW = Math.max(130, Math.min(520, origW + dx));
        const newH = Math.max(110, Math.min(480, origH + dy));
        const newX = Math.max(0, origX - (newW - origW));
        item.w = newW;
        item.h = newH;
        item.x = newX;
        el.style.width = `${item.w}px`;
        el.style.height = `${item.h}px`;
        el.style.left = `${item.x}px`;
      };
      const onUp = () => {
        resizeHandle.removeEventListener('pointermove', onMove);
        resizeHandle.removeEventListener('pointerup', onUp);
        save(false);
      };
      resizeHandle.addEventListener('pointermove', onMove);
      resizeHandle.addEventListener('pointerup', onUp);
    });
  });
}

// ==========================================================================
// 8. YEAR IN DOTS (Every Day of 1405/1406, Mood Colors, Day Modal, Search)
// ==========================================================================
export function renderDots(ctx) {
  const { state, now, ui } = ctx;
  const year = ui.dotsYear;
  const q = (ui.dotsSearch || '').trim().toLowerCase();
  const moodFilter = ui.dotsMoodFilter || 0;

  let totalDays = isLeapJalaaliYear(year) ? 366 : 365;
  let loggedMoods = 0;
  let journalCount = 0;
  let moodSum = 0;
  const searchHits = [];

  const monthsHtml = JALALI_MONTHS.map((mName, idx) => {
    const jm = idx + 1;
    const len = jalaaliMonthLength(year, jm);
    let dots = '';
    for (let jd = 1; jd <= len; jd++) {
      const g = toGregorian(year, jm, jd);
      const iso = isoFromGregorian(g.gy, g.gm, g.gd);
      const d = state.days[iso];
      const mood = d?.mood || 0;
      const hasJ = !!(d?.journal && d.journal.trim());
      if (mood) { loggedMoods++; moodSum += mood; }
      if (hasJ) journalCount++;

      const matchQ = !q || (d?.journal || '').toLowerCase().includes(q) || (d?.tasks || []).some((t) => t.title.toLowerCase().includes(q));
      const matchM = !moodFilter || mood === moodFilter;
      const dimmed = (q || moodFilter) && !(matchQ && matchM);
      if ((q || moodFilter) && matchQ && matchM && (hasJ || mood)) {
        searchHits.push({ iso, d });
      }

      const bg = mood ? `var(--mood-${mood})` : 'rgba(128,168,240,0.1)';
      dots += `
        <button
          class="year-dot ${iso === now.iso ? 'is-today' : ''} ${hasJ ? 'has-journal' : ''}"
          data-iso="${iso}"
          style="background:${bg}; opacity:${dimmed ? 0.16 : 1}"
          title="${toFaDigits(jd)} ${mName} ${toFaDigits(year)}${mood ? ` — ${MOODS[mood - 1].label}` : ''}${hasJ ? ' (دارای یادداشت)' : ''}"
        ></button>
      `;
    }
    return `
      <div class="dots-month-card">
        <div class="dots-month-title">
          <span>${mName}</span>
          <span class="kpi-num">${toFaDigits(len)} روز</span>
        </div>
        <div class="dots-grid">${dots}</div>
      </div>
    `;
  }).join('');

  const avgMood = loggedMoods ? (moodSum / loggedMoods).toFixed(1) : '—';

  return `
    <div class="stack">
      <section class="card">
        <div class="row-between" style="margin-bottom:14px">
          <div>
            <h1 style="margin:0 0 4px; font-size:1.25rem">سال ${toFaDigits(year)} در نقطه‌ها</h1>
            <div class="tiny-text">روی هر نقطه کلیک کن تا جزئیات، حال روحی و وقایع همون روز باز شه. نقطه سفید وسط دایره یعنی اون روز یادداشت نوشتی.</div>
          </div>
          <div class="row-gap">
            <button class="btn ${year === 1405 ? 'btn-primary' : ''}" data-dots-year="1405">سال ۱۴۰۵</button>
            <button class="btn ${year === 1406 ? 'btn-primary' : ''}" data-dots-year="1406">سال ۱۴۰۶</button>
          </div>
        </div>

        <div class="grid-4" style="margin-bottom:14px">
          <div class="task-row" style="flex-direction:column; align-items:flex-start"><span class="tiny-text">کل روزهای سال</span><strong class="kpi-num" style="font-size:1.3rem">${toFaDigits(totalDays)}</strong></div>
          <div class="task-row" style="flex-direction:column; align-items:flex-start"><span class="tiny-text">روزهای ثبت‌شده</span><strong class="kpi-num" style="font-size:1.3rem">${toFaDigits(loggedMoods)}</strong></div>
          <div class="task-row" style="flex-direction:column; align-items:flex-start"><span class="tiny-text">تعداد خاطره‌ها</span><strong class="kpi-num" style="font-size:1.3rem">${toFaDigits(journalCount)}</strong></div>
          <div class="task-row" style="flex-direction:column; align-items:flex-start"><span class="tiny-text">میانگین حال روحی</span><strong class="kpi-num" style="font-size:1.3rem">${toFaDigits(avgMood)} / ۵</strong></div>
        </div>

        <!-- Search & Mood Filter -->
        <div class="row-gap" style="margin-bottom:12px">
          <input id="input-dots-search" class="input" style="flex:1; min-width:200px" value="${escapeHtml(ui.dotsSearch || '')}" placeholder="جستجو بین وقایع روزها و کارها..." />
          <select id="select-dots-mood" class="select" style="width:auto">
            <option value="0">همه حالت‌های روحی</option>
            ${MOODS.map((m) => `<option value="${m.level}" ${moodFilter === m.level ? 'selected' : ''}>فقط ${m.label}</option>`).join('')}
          </select>
        </div>

        <!-- Legend -->
        <div class="row-gap">
          ${MOODS.map((m) => `<span class="tiny-text" style="display:inline-flex; align-items:center; gap:5px"><span style="width:10px;height:10px;border-radius:50%;background:${m.color};display:inline-block"></span>${m.label}</span>`).join('')}
        </div>
      </section>

      ${(q || moodFilter) && searchHits.length > 0 ? `
        <section class="card">
          <h3 style="margin-top:0">نتایج جستجو (${toFaDigits(searchHits.length)} روز)</h3>
          <div class="item-list">
            ${searchHits.slice(0, 12).map(({ iso, d }) => `
              <div class="task-row dot-hit-row" data-iso="${iso}" style="cursor:pointer">
                <span style="width:12px;height:12px;border-radius:50%;background:${d.mood ? `var(--mood-${d.mood})` : 'var(--glass-border)'};flex-shrink:0"></span>
                <div class="task-main">
                  <div style="font-weight:700">${formatJalaliFull(iso)}</div>
                  <div class="tiny-text" style="white-space:nowrap; overflow:hidden; text-overflow:ellipsis">${escapeHtml(d.journal || 'بدون یادداشت متنی')}</div>
                </div>
              </div>
            `).join('')}
          </div>
        </section>
      ` : ''}

      <div class="dots-months-grid">${monthsHtml}</div>
    </div>
  `;
}

export function bindDots(ctx) {
  const { state, ui, save, rerender, openModal, closeModal } = ctx;

  const openDayInspector = (iso) => {
    const d = ensureDay(state, iso);
    openModal(`
      <div class="row-between" style="margin-bottom:12px">
        <div>
          <h3 style="margin:0">${formatJalaliFull(iso)}</h3>
          <div class="tiny-text">${formatGregorianFa(iso)}</div>
        </div>
        <button class="btn-ghost-sm" data-close-modal>بستن</button>
      </div>
      <div class="stack">
        <div>
          <label class="field-label">حال روحی این روز</label>
          <div class="mood-grid">
            ${MOODS.map((m) => `
              <button type="button" class="mood-btn modal-mood-pick ${d.mood === m.level ? 'active' : ''}" data-mood="${m.level}">
                <span class="mood-dot" style="background:${m.color}"></span>
                <span>${m.label}</span>
              </button>
            `).join('')}
          </div>
        </div>
        <div>
          <label class="field-label">ثبت وقایع این روز</label>
          <textarea id="modal-day-journal" class="textarea" placeholder="وقایع این روز رو اینجا بنویس یا ویرایش کن...">${escapeHtml(d.journal || '')}</textarea>
        </div>
        <div>
          <label class="field-label">عادت‌های این روز</label>
          <div class="row-gap">
            ${state.habits.map((h) => `
              <button type="button" class="btn-ghost-sm modal-habit-toggle ${d.habitsDone?.[h.id] ? 'btn-primary' : ''}" data-hid="${h.id}">
                ${d.habitsDone?.[h.id] ? '✓ ' : ''}${escapeHtml(h.title)}
              </button>
            `).join('')}
          </div>
        </div>
        <div class="row-between">
          <span class="tiny-text">آب ثبت‌شده: ${toFaDigits(d.water || 0)} لیوان • کارها: ${toFaDigits((d.tasks || []).length)}</span>
          <button id="modal-day-save" class="btn btn-primary">ذخیره تغییرات</button>
        </div>
      </div>
    `, () => {
      document.querySelectorAll('.modal-mood-pick').forEach((b) => {
        b.addEventListener('click', () => {
          d.mood = Number(b.dataset.mood);
          document.querySelectorAll('.modal-mood-pick').forEach((x) => x.classList.toggle('active', x === b));
        });
      });
      document.querySelectorAll('.modal-habit-toggle').forEach((b) => {
        b.addEventListener('click', () => {
          const hid = b.dataset.hid;
          d.habitsDone[hid] = !d.habitsDone[hid];
          b.classList.toggle('btn-primary', d.habitsDone[hid]);
          const h = state.habits.find((x) => x.id === hid);
          b.textContent = `${d.habitsDone[hid] ? '✓ ' : ''}${h?.title || ''}`;
        });
      });
      document.getElementById('modal-day-save')?.addEventListener('click', () => {
        d.journal = document.getElementById('modal-day-journal').value;
        save(true);
        closeModal();
        rerender();
      });
    });
  };

  document.querySelectorAll('[data-dots-year]').forEach((b) => {
    b.addEventListener('click', () => {
      ui.dotsYear = Number(b.dataset.dotsYear);
      rerender();
    });
  });

  document.getElementById('input-dots-search')?.addEventListener('input', (e) => {
    const pos = e.target.selectionStart || e.target.value.length;
    ui.dotsSearch = e.target.value;
    rerender();
    const inp = document.getElementById('input-dots-search');
    if (inp) {
      inp.focus();
      try { inp.setSelectionRange(pos, pos); } catch {}
    }
  });

  document.getElementById('select-dots-mood')?.addEventListener('change', (e) => {
    ui.dotsMoodFilter = Number(e.target.value);
    rerender();
  });

  document.querySelectorAll('.year-dot, .dot-hit-row').forEach((el) => {
    el.addEventListener('click', () => openDayInspector(el.dataset.iso));
  });
}

// ==========================================================================
// 9. MONTHLY RESET (Reflection, Wins, Challenges, Auto Habit Stats, Backup)
// ==========================================================================
export function renderMonthlyReset(ctx) {
  const { state, ui } = ctx;
  const { year, month } = ui.reset;
  const key = `${year}-${pad2(month)}`;
  if (!state.monthlyResets[key]) {
    state.monthlyResets[key] = { reflection: '', wins: '', challenges: '', nextPriorities: '' };
  }
  const rec = state.monthlyResets[key];

  // Auto-compute habit performance for this Jalali month from actual logs
  const len = jalaaliMonthLength(year, month);
  const monthIsos = Array.from({ length: len }, (_, i) => {
    const g = toGregorian(year, month, i + 1);
    return isoFromGregorian(g.gy, g.gm, g.gd);
  });

  return `
    <div class="stack">
      <section class="card">
        <div class="row-between">
          <div>
            <h1 style="margin:0 0 4px; font-size:1.25rem">بازنشانی و جمع‌بندی ماهانه</h1>
            <div class="tiny-text">آخر هر ماه عملکردت رو مرور کن، اولویت‌های ماه بعد رو ببند و یه بکاپ مطمئن بگیر.</div>
          </div>
          <div class="row-gap">
            <select id="reset-year" class="select" style="width:auto">
              <option value="1405" ${year === 1405 ? 'selected' : ''}>۱۴۰۵</option>
              <option value="1406" ${year === 1406 ? 'selected' : ''}>۱۴۰۶</option>
            </select>
            <select id="reset-month" class="select" style="width:auto">
              ${JALALI_MONTHS.map((m, i) => `<option value="${i + 1}" ${month === i + 1 ? 'selected' : ''}>${m}</option>`).join('')}
            </select>
          </div>
        </div>
      </section>

      <!-- Auto Habit & Goal Performance -->
      <div class="grid-2">
        <section class="card">
          <h2 class="card-title" style="margin-bottom:12px">عملکرد عادت‌ها در ${JALALI_MONTHS[month - 1]} ${toFaDigits(year)}</h2>
          <div class="stack" style="gap:10px">
            ${state.habits.map((h) => {
              const count = monthIsos.filter((iso) => state.days[iso]?.habitsDone?.[h.id]).length;
              const pct = Math.round((count / len) * 100);
              return `
                <div>
                  <div class="row-between" style="margin-bottom:5px">
                    <span>${escapeHtml(h.title)}</span>
                    <span class="kpi-num">${toFaDigits(count)} / ${toFaDigits(len)} روز (${toFaDigits(pct)}٪)</span>
                  </div>
                  <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
                </div>
              `;
            }).join('')}
          </div>
        </section>

        <section class="card">
          <h2 class="card-title" style="margin-bottom:12px">وضعیت فعلی اهداف سالانه</h2>
          <div class="stack" style="gap:10px">
            ${state.goals.map((g) => {
              const pct = calcGoalProgress(state, g);
              return `
                <div>
                  <div class="row-between" style="margin-bottom:5px">
                    <span>${escapeHtml(g.title)}</span>
                    <span class="kpi-num">${toFaDigits(pct)}٪</span>
                  </div>
                  <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
                </div>
              `;
            }).join('')}
          </div>
        </section>
      </div>

      <!-- Reflection Editors -->
      <section class="card">
        <div class="grid-2">
          <div>
            <label class="field-label">دستاوردها و بردهای این ماه</label>
            <textarea id="mr-wins" class="textarea" placeholder="چه کارهایی رو عالی پیش بردی؟">${escapeHtml(rec.wins)}</textarea>
          </div>
          <div>
            <label class="field-label">چالش‌ها و موانع</label>
            <textarea id="mr-challenges" class="textarea" placeholder="کجاها گیر کردی و چه درسی گرفتی؟">${escapeHtml(rec.challenges)}</textarea>
          </div>
          <div>
            <label class="field-label">بازتاب و مرور کلی ماه</label>
            <textarea id="mr-reflection" class="textarea" placeholder="حس و حالت نسبت به این ماه چطور بود؟">${escapeHtml(rec.reflection)}</textarea>
          </div>
          <div>
            <label class="field-label">اولویت‌های اصلی ماه آینده</label>
            <textarea id="mr-next" class="textarea" placeholder="سه تا پنج تمرکز اصلی برای ماه بعدی...">${escapeHtml(rec.nextPriorities)}</textarea>
          </div>
        </div>
        <div class="row-between" style="margin-top:14px">
          <span class="tiny-text">تمام نوشته‌های بازنشانی ماهانه به صورت خودکار ذخیره می‌شوند.</span>
          <button id="btn-monthly-backup" class="btn btn-primary">دانلود بکاپ ماهانه (JSON)</button>
        </div>
      </section>
    </div>
  `;
}

export function bindMonthlyReset(ctx) {
  const { state, ui, save, rerender, toast } = ctx;
  const key = `${ui.reset.year}-${pad2(ui.reset.month)}`;
  const rec = state.monthlyResets[key];

  document.getElementById('reset-year')?.addEventListener('change', (e) => {
    ui.reset.year = Number(e.target.value);
    rerender();
  });
  document.getElementById('reset-month')?.addEventListener('change', (e) => {
    ui.reset.month = Number(e.target.value);
    rerender();
  });

  [['mr-wins', 'wins'], ['mr-challenges', 'challenges'], ['mr-reflection', 'reflection'], ['mr-next', 'nextPriorities']].forEach(([elId, field]) => {
    document.getElementById(elId)?.addEventListener('input', (e) => {
      rec[field] = e.target.value;
      save(false);
    });
  });

  document.getElementById('btn-monthly-backup')?.addEventListener('click', () => {
    downloadFile(`farzad-planner-backup-${key}.json`, JSON.stringify(state, null, 2), 'application/json');
    toast('فایل بکاپ ماهانه JSON ذخیره شد.');
  });
}

// ==========================================================================
// 10. SETTINGS PAGE (Profile, Habits, Local Notifications, PIN, Theme, Backup)
// ==========================================================================
export function renderSettings(ctx) {
  const { state } = ctx;
  const native = isNativeAndroid();

  return `
    <div class="stack">
      <!-- Personal Profile & Localization -->
      <section class="card">
        <div class="card-head">
          <h2 class="card-title">${ICONS.settings} اطلاعات شخصی و تقویم</h2>
        </div>
        <form id="form-profile-settings" class="grid-2">
          <div>
            <label class="field-label">نام نمایشی</label>
            <input id="set-name" class="input" value="${escapeHtml(state.profile.name)}" required />
          </div>
          <div>
            <label class="field-label">شعار سال (کلمه کلیدی)</label>
            <input id="set-word" class="input" value="${escapeHtml(state.profile.wordOfYear)}" required />
          </div>
          <div>
            <label class="field-label">منطقه زمانی</label>
            <select id="set-tz" class="select">
              <option value="Asia/Tehran" ${state.profile.timezone === 'Asia/Tehran' ? 'selected' : ''}>تهران (Asia/Tehran)</option>
              <option value="UTC" ${state.profile.timezone === 'UTC' ? 'selected' : ''}>جهانی (UTC)</option>
              <option value="Europe/Berlin" ${state.profile.timezone === 'Europe/Berlin' ? 'selected' : ''}>اروپا مرکزی (Europe/Berlin)</option>
              <option value="America/New_York" ${state.profile.timezone === 'America/New_York' ? 'selected' : ''}>نیویورک (America/New_York)</option>
            </select>
          </div>
          <div>
            <label class="field-label">روز اول هفته</label>
            <select id="set-weekstart" class="select">
              <option value="saturday" ${state.profile.weekStart === 'saturday' ? 'selected' : ''}>شنبه</option>
              <option value="monday" ${state.profile.weekStart === 'monday' ? 'selected' : ''}>دوشنبه</option>
            </select>
          </div>
          <div>
            <label class="field-label">واحد پول (بخش مالی)</label>
            <input id="set-currency" class="input" value="${escapeHtml(state.profile.currency)}" />
          </div>
          <div>
            <label class="field-label">هدف آب روزانه (لیوان)</label>
            <input id="set-water" type="number" min="4" max="20" class="input" value="${state.profile.waterTarget}" />
          </div>
          <div style="grid-column: 1 / -1">
            <button type="submit" class="btn btn-primary">ذخیره تنظیمات پروفایل</button>
          </div>
        </form>
      </section>

      <!-- Local Offline Notifications Manager -->
      <section class="card">
        <div class="card-head">
          <div>
            <h2 class="card-title">${ICONS.bell} یادآورهای محلی آفلاین (نوتیفیکیشن)</h2>
            <div class="tiny-text">${native ? 'متصل به سیستم نوتیفیکیشن بومی اندروید — کاملاً آفلاین کار می‌کند.' : 'در نسخه APK اندروید بدون نیاز به اینترنت سر ساعت نوتیفیکیشن می‌دهد (در مرورگر با Web Notifications تست می‌شود).'}</div>
          </div>
          <div class="row-gap">
            <button id="btn-test-notif" class="btn-ghost-sm">تست نوتیفیکیشن</button>
            <button id="btn-add-notif" class="btn btn-primary">+ یادآور جدید</button>
          </div>
        </div>
        <div class="item-list">
          ${state.notifications.map((n) => `
            <div class="task-row" style="flex-wrap:wrap">
              <label class="switch">
                <input type="checkbox" class="notif-toggle" data-id="${n.id}" ${n.enabled ? 'checked' : ''} />
                <span class="switch-slider"></span>
              </label>
              <div class="task-main" style="min-width:160px">
                <div style="font-weight:700">${escapeHtml(n.title)} — <span class="kpi-num">${toFaDigits(pad2(n.hour))}:${toFaDigits(pad2(n.minute))}</span></div>
                <div class="tiny-text">${escapeHtml(n.body)}</div>
              </div>
              <button class="btn-ghost-sm notif-edit" data-id="${n.id}">ویرایش ساعت و متن</button>
              <button class="icon-btn notif-del" data-id="${n.id}" style="width:32px;height:32px">${ICONS.trash}</button>
            </div>
          `).join('')}
        </div>
      </section>

      <!-- Visual Design & Theme Studio -->
      <section class="card">
        <div class="card-head">
          <h2 class="card-title">ظاهر، رنگ‌ها و انیمیشن</h2>
        </div>
        <div class="grid-2">
          <div class="task-row" style="justify-content:space-between">
            <div>
              <div style="font-weight:600">حالت نمایش</div>
              <div class="tiny-text">سیاه خالص شبانه یا حالت روشن ملایم</div>
            </div>
            <button id="btn-set-theme-toggle" class="btn-ghost-sm">${state.appearance.theme === 'dark' ? 'حالت شب فعال' : 'حالت روز فعال'}</button>
          </div>
          <div class="task-row" style="justify-content:space-between">
            <div>
              <div style="font-weight:600">کاهش انیمیشن‌ها (Reduced Motion)</div>
              <div class="tiny-text">مناسب برای صرفه‌جویی باتری یا آرامش بیشتر</div>
            </div>
            <label class="switch">
              <input type="checkbox" id="chk-reduced-motion" ${state.appearance.reducedMotion ? 'checked' : ''} />
              <span class="switch-slider"></span>
            </label>
          </div>
          <div>
            <label class="field-label">رنگ پایه اول (پیش‌فرض: آبی تیره #053699)</label>
            <div class="row-gap">
              <input id="set-color-primary" type="color" value="${state.appearance.primaryColor}" style="width:48px; height:38px; border:none; background:none; cursor:pointer" />
              <span class="tiny-text kpi-num">${state.appearance.primaryColor}</span>
            </div>
          </div>
          <div>
            <label class="field-label">رنگ یاقوتی دوم (پیش‌فرض: #0f52ba)</label>
            <div class="row-gap">
              <input id="set-color-sapphire" type="color" value="${state.appearance.sapphireColor}" style="width:48px; height:38px; border:none; background:none; cursor:pointer" />
              <span class="tiny-text kpi-num">${state.appearance.sapphireColor}</span>
            </div>
          </div>
          <div style="grid-column: 1 / -1">
            <label class="field-label">شدت افکت شیشه‌ای (Glass Blur): <span class="kpi-num">${toFaDigits(state.appearance.glassBlur)}px</span></label>
            <input id="set-glass-blur" type="range" min="0" max="30" value="${state.appearance.glassBlur}" style="width:100%; accent-color:var(--sapphire)" />
          </div>
        </div>
      </section>

      <!-- Privacy PIN Lock -->
      <section class="card">
        <div class="card-head">
          <div>
            <h2 class="card-title">قفل امنیتی آفلاین (رمز ۴ رقمی)</h2>
            <div class="tiny-text">برای محافظت از وقایع روزانه، بخش مالی یا کل اپلیکیشن</div>
          </div>
          <label class="switch">
            <input type="checkbox" id="chk-pin-enabled" ${state.security.pinEnabled ? 'checked' : ''} />
            <span class="switch-slider"></span>
          </label>
        </div>
        <div class="grid-2">
          <div>
            <label class="field-label">رمز ۴ رقمی (اعداد انگلیسی)</label>
            <input id="set-pin-code" type="password" inputmode="numeric" maxlength="4" class="input" value="${escapeHtml(state.security.pinCode || '')}" placeholder="مثلاً 1405" />
          </div>
          <div>
            <label class="field-label">محدوده قفل</label>
            <select id="set-pin-scope" class="select">
              <option value="private" ${state.security.pinScope === 'private' ? 'selected' : ''}>فقط بخش مالی و سال در نقطه‌ها (خاطره‌ها)</option>
              <option value="all" ${state.security.pinScope === 'all' ? 'selected' : ''}>کل اپلیکیشن هنگام ورود</option>
            </select>
          </div>
        </div>
        <button id="btn-save-pin" class="btn" style="margin-top:12px">ذخیره تنظیمات قفل</button>
      </section>

      <!-- Habits Management -->
      <section class="card">
        <div class="card-head">
          <h2 class="card-title">مدیریت عادت‌های روزانه</h2>
        </div>
        <div class="item-list">
          ${state.habits.map((h) => `
            <div class="task-row">
              <div class="task-main"><input class="input habit-rename-input" data-id="${h.id}" value="${escapeHtml(h.title)}" style="padding:7px 10px" /></div>
              <button class="icon-btn habit-del-set" data-id="${h.id}" style="width:34px;height:34px">${ICONS.trash}</button>
            </div>
          `).join('')}
        </div>
      </section>

      <!-- Backup, Restore & Export (JSON & CSV) -->
      <section class="card">
        <div class="card-head">
          <h2 class="card-title">بکاپ، بازیابی و خروجی اطلاعات</h2>
        </div>
        <div class="stack" style="gap:12px">
          <div class="row-gap">
            <button id="btn-export-json" class="btn btn-primary">دانلود بکاپ کامل (JSON)</button>
            <label class="btn" style="cursor:pointer">
              بازیابی بکاپ (ادغام امن بدون حذف داده‌ها)
              <input id="input-import-merge" type="file" accept=".json,application/json" style="display:none" />
            </label>
            <label class="btn-ghost-sm" style="cursor:pointer">
              جایگزینی کامل از بکاپ
              <input id="input-import-replace" type="file" accept=".json,application/json" style="display:none" />
            </label>
          </div>
          <div style="padding-top:10px; border-top:1px solid var(--glass-border)">
            <div class="field-label">خروجی اکسل / CSV (سازگار با فارسی UTF-8):</div>
            <div class="row-gap">
              <button class="btn-ghost-sm csv-export-btn" data-csv="journal">CSV وقایع روز و حال روحی</button>
              <button class="btn-ghost-sm csv-export-btn" data-csv="tasks">CSV کارها</button>
              <button class="btn-ghost-sm csv-export-btn" data-csv="finances">CSV تراکنش‌های مالی</button>
              <button class="btn-ghost-sm csv-export-btn" data-csv="health">CSV ورزش، خواب و مطالعه</button>
            </div>
          </div>
        </div>
      </section>

      <!-- Offline Mode & Integrations Transparency -->
      <section class="card">
        <div class="card-head">
          <h2 class="card-title">وضعیت اتصال و یکپارچه‌سازی‌ها</h2>
          <span class="pill">۱۰۰٪ آفلاین و محلی</span>
        </div>
        <p class="muted-text" style="margin:0">
          بر اساس انتخاب شخصی تو، این اپلیکیشن کاملاً آفلاین طراحی شده است. تمام داده‌ها در حافظه محلی <strong>IndexedDB</strong> دستگاهت نگهداری می‌شوند و هیچ اتصال خارجی به Notion، Google Calendar، Todoist یا سرویس هوش مصنوعی ابری فعال نیست تا حریم خصوصی و سرعتت همیشه تضمین بماند.
        </p>
      </section>
    </div>
  `;
}

export function bindSettings(ctx) {
  const { state, save, rerender, applyAppearance, openModal, closeModal, toast } = ctx;

  document.getElementById('form-profile-settings')?.addEventListener('submit', (e) => {
    e.preventDefault();
    state.profile.name = document.getElementById('set-name').value.trim() || 'فرزاد';
    state.profile.wordOfYear = document.getElementById('set-word').value.trim() || 'بجنگ';
    state.profile.timezone = document.getElementById('set-tz').value;
    state.profile.weekStart = document.getElementById('set-weekstart').value;
    state.profile.currency = document.getElementById('set-currency').value.trim() || 'تومان';
    state.profile.waterTarget = Math.max(1, Number(document.getElementById('set-water').value) || 8);
    save(true);
    ctx.syncShellBranding();
    toast('تنظیمات پروفایل ذخیره شد.');
    rerender();
  });

  // Notifications
  const openNotifModal = (existing = null) => {
    const n = existing || { id: null, title: 'یادآوری جدید', body: 'بیا بنویس درباره امروز', hour: 23, minute: 0, enabled: true, category: 'custom' };
    openModal(`
      <h3 style="margin-top:0">${existing ? 'ویرایش یادآور' : 'افزودن یادآور روزانه'}</h3>
      <form id="modal-notif-form" class="stack">
        <div><label class="field-label">عنوان نوتیفیکیشن</label><input id="nf-title" class="input" value="${escapeHtml(n.title)}" required /></div>
        <div><label class="field-label">متن پیام</label><input id="nf-body" class="input" value="${escapeHtml(n.body)}" required /></div>
        <div><label class="field-label">ساعت ارسال روزانه</label><input id="nf-time" type="time" class="input" value="${pad2(n.hour)}:${pad2(n.minute)}" required /></div>
        <div class="row-between">
          <button type="button" class="btn-ghost-sm" data-close-modal>انصراف</button>
          <button type="submit" class="btn btn-primary">ذخیره و زمان‌بندی</button>
        </div>
      </form>
    `, () => {
      document.getElementById('modal-notif-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const [h, m] = document.getElementById('nf-time').value.split(':').map(Number);
        if (existing) {
          existing.title = document.getElementById('nf-title').value.trim();
          existing.body = document.getElementById('nf-body').value.trim();
          existing.hour = h; existing.minute = m;
        } else {
          state.notifications.push({
            id: uid('notif'),
            title: document.getElementById('nf-title').value.trim(),
            body: document.getElementById('nf-body').value.trim(),
            hour: h, minute: m, enabled: true, category: 'custom',
          });
        }
        save(true);
        const res = await scheduleAllLocalNotifications(state.notifications);
        closeModal();
        rerender();
        toast(res.ok ? 'یادآور با موفقیت زمان‌بندی شد.' : res.message);
      });
    });
  };

  document.getElementById('btn-add-notif')?.addEventListener('click', () => openNotifModal());
  document.getElementById('btn-test-notif')?.addEventListener('click', async () => {
    const first = state.notifications[0];
    const res = await sendTestNotification(first?.title, first?.body);
    toast(res.message);
  });
  document.querySelectorAll('.notif-toggle').forEach((chk) => {
    chk.addEventListener('change', async () => {
      const n = state.notifications.find((x) => x.id === chk.dataset.id);
      if (n) {
        n.enabled = chk.checked;
        save(true);
        await scheduleAllLocalNotifications(state.notifications);
        toast(n.enabled ? 'یادآور فعال شد.' : 'یادآور غیرفعال شد.');
      }
    });
  });
  document.querySelectorAll('.notif-edit').forEach((b) => {
    b.addEventListener('click', () => {
      const n = state.notifications.find((x) => x.id === b.dataset.id);
      if (n) openNotifModal(n);
    });
  });
  document.querySelectorAll('.notif-del').forEach((b) => {
    b.addEventListener('click', async () => {
      state.notifications = state.notifications.filter((x) => x.id !== b.dataset.id);
      save(true);
      await scheduleAllLocalNotifications(state.notifications);
      rerender();
    });
  });

  // Appearance
  document.getElementById('btn-set-theme-toggle')?.addEventListener('click', () => {
    state.appearance.theme = state.appearance.theme === 'dark' ? 'light' : 'dark';
    applyAppearance();
    save(true);
    rerender();
  });
  document.getElementById('chk-reduced-motion')?.addEventListener('change', (e) => {
    state.appearance.reducedMotion = e.target.checked;
    applyAppearance();
    save(true);
  });
  document.getElementById('set-color-primary')?.addEventListener('input', (e) => {
    state.appearance.primaryColor = e.target.value;
    if (e.target.nextElementSibling) e.target.nextElementSibling.textContent = e.target.value;
    applyAppearance();
    save(false);
  });
  document.getElementById('set-color-sapphire')?.addEventListener('input', (e) => {
    state.appearance.sapphireColor = e.target.value;
    if (e.target.nextElementSibling) e.target.nextElementSibling.textContent = e.target.value;
    applyAppearance();
    save(false);
  });
  document.getElementById('set-glass-blur')?.addEventListener('input', (e) => {
    state.appearance.glassBlur = Number(e.target.value);
    const lbl = e.target.previousElementSibling?.querySelector('.kpi-num');
    if (lbl) lbl.textContent = `${toFaDigits(state.appearance.glassBlur)}px`;
    applyAppearance();
    save(false);
  });

  // PIN Lock
  document.getElementById('btn-save-pin')?.addEventListener('click', () => {
    const enabled = document.getElementById('chk-pin-enabled').checked;
    const code = document.getElementById('set-pin-code').value.trim();
    const scope = document.getElementById('set-pin-scope').value;
    if (enabled && !/^\d{4}$/.test(code)) {
      toast('برای فعال کردن قفل، باید دقیقاً ۴ رقم انگلیسی وارد کنی.');
      return;
    }
    state.security = { pinEnabled: enabled, pinCode: code, pinScope: scope };
    save(true);
    toast(enabled ? 'قفل ۴ رقمی ذخیره و فعال شد.' : 'قفل امنیتی غیرفعال شد.');
  });

  // Habit Rename / Delete
  document.querySelectorAll('.habit-rename-input').forEach((inp) => {
    inp.addEventListener('change', () => {
      const h = state.habits.find((x) => x.id === inp.dataset.id);
      if (h && inp.value.trim()) { h.title = inp.value.trim(); save(true); toast('نام عادت بروزرسانی شد.'); }
    });
  });
  document.querySelectorAll('.habit-del-set').forEach((b) => {
    b.addEventListener('click', () => {
      state.habits = state.habits.filter((x) => x.id !== b.dataset.id);
      save(true);
      rerender();
    });
  });

  // Backup & Restore
  document.getElementById('btn-export-json')?.addEventListener('click', () => {
    downloadFile(`farzad-bejang-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(state, null, 2), 'application/json');
    toast('بکاپ کامل JSON دانلود شد.');
  });

  const handleImport = (file, mode) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        const next = mode === 'merge' ? mergeImportedBackup(state, parsed) : mergeWithDefaults(parsed);
        ctx.replaceState(next);
        toast(mode === 'merge' ? 'بکاپ با موفقیت بدون حذف داده‌های قبلی ادغام شد.' : 'بکاپ با موفقیت جایگزین شد.');
      } catch {
        toast('فایل JSON معتبر نیست.');
      }
    };
    reader.readAsText(file);
  };

  document.getElementById('input-import-merge')?.addEventListener('change', (e) => handleImport(e.target.files?.[0], 'merge'));
  document.getElementById('input-import-replace')?.addEventListener('change', (e) => {
    if (confirm('تمام اطلاعات فعلی با فایل بکاپ جایگزین شود؟')) {
      handleImport(e.target.files?.[0], 'replace');
    }
  });

  document.querySelectorAll('.csv-export-btn').forEach((b) => {
    b.addEventListener('click', () => {
      exportDatasetCSV(state, b.dataset.csv);
      toast('خروجی CSV آماده و دانلود شد.');
    });
  });
}
