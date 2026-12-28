// ==========================================================================
// IndexedDB Persistent Offline Storage + Backup/Restore + CSV Exporter
// Zero fictional sample data — personalized strictly from user preferences
// ==========================================================================

const DB_NAME = 'FarzadBejangPlannerDB';
const DB_VERSION = 1;
const STORE_NAME = 'state';
const STATE_KEY = 'planner_root';
const MIRROR_KEY = 'farzad_bejang_planner_mirror_v1';

export function uid(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function createDefaultState() {
  return {
    schemaVersion: 1,
    updatedAt: new Date().toISOString(),
    profile: {
      name: 'فرزاد',
      wordOfYear: 'بجنگ',
      planningYears: [1405, 1406],
      timezone: 'Asia/Tehran',
      weekStart: 'saturday', // 'saturday' | 'monday'
      calendarPrimary: 'jalali', // 'jalali' | 'gregorian'
      currency: 'تومان',
      waterTarget: 8,
    },
    appearance: {
      theme: 'dark', // 'dark' | 'light'
      primaryColor: '#053699',
      sapphireColor: '#0f52ba',
      glassBlur: 18,
      reducedMotion: false,
    },
    security: {
      pinEnabled: false,
      pinCode: '',
      pinScope: 'private', // 'all' | 'private' (journal & finances)
    },
    notifications: [
      {
        id: 'notif_journal_23',
        title: 'ثبت وقایع روز',
        body: 'بیا بنویس درباره امروز — فرزاد، دو دقیقه وقت بذار و امروز رو ثبت کن.',
        hour: 23,
        minute: 0,
        enabled: true,
        category: 'journal',
      },
    ],
    // Farzad's 3 real goals — clean milestones & 0% progress until he actually tracks them
    goals: [
      {
        id: 'goal_gpa',
        title: 'گرفتن معدل بالا در این دو ترم اول',
        year: 1405,
        deadline: '',
        progressMode: 'auto',
        manualProgress: 0,
        milestones: [],
      },
      {
        id: 'goal_lang',
        title: 'شروع زبان خوندن',
        year: 1405,
        deadline: '',
        progressMode: 'auto',
        manualProgress: 0,
        milestones: [],
      },
      {
        id: 'goal_lifestyle',
        title: 'بهتر کردن سبک زندگیم',
        year: 1405,
        deadline: '',
        progressMode: 'auto',
        manualProgress: 0,
        milestones: [],
      },
    ],
    // Farzad's real daily habits — zero fake logs
    habits: [
      {
        id: 'habit_study',
        title: 'درس خوندن',
        linkedGoalId: 'goal_gpa',
        focusEnabled: true,
      },
      {
        id: 'habit_journal',
        title: 'ثبت وقایع روز',
        linkedGoalId: 'goal_lifestyle',
        focusEnabled: false,
      },
    ],
    // All daily records keyed by Gregorian ISO YYYY-MM-DD (empty by default, zero sample data)
    days: {},
    // Calendar events
    events: [],
    // Health logs
    health: {
      exercises: [],
      sleeps: [],
      focusSessions: [], // Pomodoro / study minutes logged
    },
    // Finances
    finances: {
      transactions: [],
      savingsGoals: [],
    },
    // Content studio
    content: {
      ideas: [],
      items: [], // pipeline + publishing calendar
    },
    // Vision board items
    visionBoard: [],
    // Monthly resets keyed by "1405-01" .. "1406-12"
    monthlyResets: {},
  };
}

export function ensureDay(state, iso) {
  if (!state.days[iso]) {
    state.days[iso] = {
      priorities: ['', '', ''],
      tasks: [],
      habitsDone: {},
      mood: 0, // 0 unset, 1..5
      water: 0,
      journal: '',
      journalUpdatedAt: null,
    };
  }
  return state.days[iso];
}

// Non-destructive deep merge preserving all existing personal data during updates
export function mergeWithDefaults(saved) {
  const def = createDefaultState();
  if (!saved || typeof saved !== 'object') return def;

  return {
    ...def,
    ...saved,
    schemaVersion: def.schemaVersion,
    profile: { ...def.profile, ...(saved.profile || {}) },
    appearance: { ...def.appearance, ...(saved.appearance || {}) },
    security: { ...def.security, ...(saved.security || {}) },
    notifications: Array.isArray(saved.notifications) ? saved.notifications : def.notifications,
    goals: Array.isArray(saved.goals) ? saved.goals : def.goals,
    habits: Array.isArray(saved.habits) ? saved.habits : def.habits,
    days: saved.days && typeof saved.days === 'object' ? saved.days : {},
    events: Array.isArray(saved.events) ? saved.events : [],
    health: {
      exercises: Array.isArray(saved.health?.exercises) ? saved.health.exercises : [],
      sleeps: Array.isArray(saved.health?.sleeps) ? saved.health.sleeps : [],
      focusSessions: Array.isArray(saved.health?.focusSessions) ? saved.health.focusSessions : [],
    },
    finances: {
      transactions: Array.isArray(saved.finances?.transactions) ? saved.finances.transactions : [],
      savingsGoals: Array.isArray(saved.finances?.savingsGoals) ? saved.finances.savingsGoals : [],
    },
    content: {
      ideas: Array.isArray(saved.content?.ideas) ? saved.content.ideas : [],
      items: Array.isArray(saved.content?.items) ? saved.content.items : [],
    },
    visionBoard: Array.isArray(saved.visionBoard) ? saved.visionBoard : [],
    monthlyResets: saved.monthlyResets && typeof saved.monthlyResets === 'object' ? saved.monthlyResets : {},
  };
}

function openDB() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB not available'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function loadState() {
  try {
    const db = await openDB();
    const raw = await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(STATE_KEY);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    if (raw) return mergeWithDefaults(raw);
  } catch (err) {
    console.warn('IndexedDB read fallback to localStorage:', err);
  }

  try {
    const mirror = localStorage.getItem(MIRROR_KEY);
    if (mirror) return mergeWithDefaults(JSON.parse(mirror));
  } catch {}

  const fresh = createDefaultState();
  await saveState(fresh);
  return fresh;
}

export async function saveState(state) {
  state.updatedAt = new Date().toISOString();
  try {
    const db = await openDB();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(state, STATE_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (err) {
    console.warn('IndexedDB write failed, saving mirror:', err);
  }

  // Mirror compact copy without large vision board base64 images if quota exceeded
  try {
    localStorage.setItem(MIRROR_KEY, JSON.stringify(state));
  } catch {
    try {
      const light = { ...state, visionBoard: state.visionBoard.filter((v) => v.type !== 'image') };
      localStorage.setItem(MIRROR_KEY, JSON.stringify(light));
    } catch {}
  }
}

// Safe non-destructive backup merge
export function mergeImportedBackup(current, incoming) {
  const inc = mergeWithDefaults(incoming);
  const mergedDays = { ...current.days };
  for (const [k, v] of Object.entries(inc.days)) {
    if (!mergedDays[k]) {
      mergedDays[k] = v;
    } else {
      const existingIds = new Set((mergedDays[k].tasks || []).map((t) => t.id));
      mergedDays[k] = {
        ...mergedDays[k],
        mood: mergedDays[k].mood || v.mood,
        water: Math.max(mergedDays[k].water || 0, v.water || 0),
        journal: mergedDays[k].journal || v.journal,
        habitsDone: { ...(v.habitsDone || {}), ...(mergedDays[k].habitsDone || {}) },
        tasks: [
          ...(mergedDays[k].tasks || []),
          ...(v.tasks || []).filter((t) => !existingIds.has(t.id)),
        ],
      };
    }
  }
  const dedupe = (a, b) => {
    const seen = new Set(a.map((x) => x.id));
    return [...a, ...b.filter((x) => !seen.has(x.id))];
  };
  return {
    ...current,
    profile: { ...current.profile, ...inc.profile },
    goals: dedupe(current.goals, inc.goals),
    habits: dedupe(current.habits, inc.habits),
    events: dedupe(current.events, inc.events),
    days: mergedDays,
    health: {
      exercises: dedupe(current.health.exercises, inc.health.exercises),
      sleeps: dedupe(current.health.sleeps, inc.health.sleeps),
      focusSessions: dedupe(current.health.focusSessions, inc.health.focusSessions),
    },
    finances: {
      transactions: dedupe(current.finances.transactions, inc.finances.transactions),
      savingsGoals: dedupe(current.finances.savingsGoals, inc.finances.savingsGoals),
    },
    content: {
      ideas: dedupe(current.content.ideas, inc.content.ideas),
      items: dedupe(current.content.items, inc.content.items),
    },
    visionBoard: dedupe(current.visionBoard, inc.visionBoard),
    monthlyResets: { ...inc.monthlyResets, ...current.monthlyResets },
  };
}

// Trigger file download (works in Browser & Android WebView)
export function downloadFile(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, 150);
}

function csvEscape(v) {
  const s = String(v ?? '').replace(/"/g, '""');
  return `"${s}"`;
}

export function exportDatasetCSV(state, type) {
  const BOM = '\uFEFF';
  let rows = [];
  if (type === 'journal') {
    rows.push(['تاریخ میلادی', 'حال روحی (۱ تا ۵)', 'آب (لیوان)', 'متن وقایع روز']);
    Object.entries(state.days)
      .sort(([a], [b]) => a.localeCompare(b))
      .forEach(([iso, d]) => {
        if (d.journal || d.mood || d.water) {
          rows.push([iso, d.mood || '', d.water || 0, d.journal || '']);
        }
      });
  } else if (type === 'tasks') {
    rows.push(['تاریخ', 'عنوان کار', 'وضعیت', 'شناسه هدف']);
    Object.entries(state.days)
      .sort(([a], [b]) => a.localeCompare(b))
      .forEach(([iso, d]) => {
        (d.tasks || []).forEach((t) => {
          rows.push([iso, t.title, t.done ? 'انجام‌شده' : 'در انتظار', t.goalId || '']);
        });
      });
  } else if (type === 'finances') {
    rows.push(['تاریخ', 'نوع', 'دسته‌بندی', 'مبلغ', 'واحد پول', 'توضیح']);
    state.finances.transactions.forEach((tx) => {
      rows.push([tx.date, tx.type === 'income' ? 'درآمد' : 'هزینه', tx.category, tx.amount, state.profile.currency, tx.note || '']);
    });
  } else if (type === 'health') {
    rows.push(['تاریخ', 'نوع ثبت', 'عنوان / کیفیت', 'مدت (دقیقه یا ساعت)', 'توضیح']);
    state.health.exercises.forEach((e) => rows.push([e.date, 'ورزش', e.type, e.minutes, e.note || '']));
    state.health.sleeps.forEach((s) => rows.push([s.date, 'خواب', `کیفیت ${s.quality}/5`, s.hours, `${s.bedtime || ''} - ${s.waketime || ''}`]));
    state.health.focusSessions.forEach((f) => rows.push([f.date, 'مطالعه/تمرکز', f.label || 'درس خوندن', f.minutes, '']));
  }
  const csv = BOM + rows.map((r) => r.map(csvEscape).join(',')).join('\n');
  downloadFile(`farzad-planner-${type}-${new Date().toISOString().slice(0, 10)}.csv`, csv, 'text/csv;charset=utf-8');
}
