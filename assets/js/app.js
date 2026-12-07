/* ============================================================
   نون — دفتر أيامك
   تطبيق صفحة واحدة، بيحفظ على الجهاز نفسه (IndexedDB).
   مفيش سيرفر ومفيش حساب ومفيش رفع لأي مكان.
   ============================================================ */
'use strict';
(function () {
  /* ---------- helpers ---------- */
  const AD = '٠١٢٣٤٥٦٧٨٩';
  const ar = (n) => String(n).replace(/[0-9]/g, (d) => AD[+d]);
  const p2 = (n) => (n < 10 ? '0' + n : '' + n);
  const isoOf = (d) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
  const dateOf = (s) => { const a = s.split('-').map(Number); return new Date(a[0], a[1] - 1, a[2]); };
  const todayISO = () => isoOf(new Date());
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  const WD = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  const SAT_FIRST = ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'];
  const col = (d) => (d.getDay() + 1) % 7; // 0 = السبت

  const MOODS = [
    { v: 1, l: 'تعبانة', c: '#9C6B58' },
    { v: 2, l: 'مش تمام', c: '#A98A6B' },
    { v: 3, l: 'عادي', c: '#B3A183' },
    { v: 4, l: 'كويسة', c: '#8C9C68' },
    { v: 5, l: 'مبسوطة', c: '#C79A4B' }
  ];
  const moodColor = (v) => (MOODS.find((m) => m.v === v) || {}).c || '#B3A183';
  const moodLabel = (v) => (MOODS.find((m) => m.v === v) || {}).l || '';

  const PROMPTS = [
    'إيه الحاجة اللي شغلت بالك النهاردة؟',
    'لو النهاردة كان صفحة، تحبي تمزقيها ولا تحتفظي بيها؟',
    'مين نفسك تقوليله شكرًا؟ ولو مش هتقدري، اكتبيها هنا.',
    'إيه أصغر حاجة فرحتك النهاردة؟',
    'إيه اللي كنتي محتاجة تسمعيه؟ قوليه لنفسك بصوتك.',
    'حاجة عملتيها النهاردة وأنتي فخورة بيها؟',
    'إيه اللي تعبك؟ وإيه اللي ممكن يريّحك؟',
    'لو قعدتي مع نفسك خمس دقايق، هتقوليها إيه؟',
    'إيه الحاجة اللي مؤجلة وبتعملي نفسك نسيتيها؟',
    'وصفي يومك في تلات كلمات.',
    'إيه اللي نفسك تعمليه الأسبوع الجاي؟',
    'حاجة صغيرة نفسك فيها ومش محتاجة فلوس.',
    'إيه اللي خايفة منه دلوقتي؟ وإيه أسوأ حاجة ممكن تحصل؟',
    'مين محتاج منك مكالمة؟',
    'إيه الحاجة اللي بتعمليها وبتنسّيكي نفسك؟',
    'لو صحيتي بكرة وكل حاجة تمام، هتبقى شكلها إيه؟',
    'إيه اللي اتعلمتيه الأسبوع ده؟',
    'إيه الحاجة في بيتك اللي مبسوطة بيها؟',
    'إيه أكتر حاجة ضحكتك قريب؟',
    'لو كتبتي رسالة لنفسك بعد سنة، هتقوليها إيه؟',
    'إيه اللي محتاج مسامحة؟ منك أو من غيرك.',
    'حاجة واحدة تقدري تعمليها بكرة وتخفف يومك.',
    'إيه أكتر حاجة بتحبيها في شغلك؟ وإيه اللي بيستنزفك؟',
    'حاجة واحدة أنتي ممتنة إنها في حياتك من زمان.',
    'إيه اللي كان صعب النهاردة، وإيه اللي عدّى؟',
    'مين الشخص اللي نفسك تقعدي معاه من غير موبايل؟'
  ];
  const TAGS = ['شغل', 'بيت', 'عيلة', 'صحة', 'خروجة', 'فكرة', 'حلم', 'تعب', 'فرح'];
  const PALETTES = [
    { id: 'sky', name: 'سما', sw: 'linear-gradient(135deg,#EAF3FA,#3A7CA5)' },
    { id: 'white', name: 'أبيض', sw: 'linear-gradient(135deg,#FFFFFF,#D8D4CB)' },
    { id: 'warm', name: 'دافي', sw: 'linear-gradient(135deg,#FBF6EA,#B4863C)' },
    { id: 'calm', name: 'هادي', sw: 'linear-gradient(135deg,#EDF1EA,#6E8B6A)' },
    { id: 'rose', name: 'ورد', sw: 'linear-gradient(135deg,#F9EDEC,#B4676A)' },
    { id: 'flower', name: 'زهور', sw: 'linear-gradient(135deg,#FBF4E6,#C98B7A)' }
  ];
  const FONTS = [
    { id: 'amiri', name: 'كلاسيك', css: '"Amiri","Amiri Latin",serif' },
    { id: 'ruqaa', name: 'رقعة', css: '"Aref Ruqaa",serif' },
    { id: 'cairo', name: 'حديث', css: '"Cairo","Cairo Latin",sans-serif' }
  ];
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const micIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/></svg>';

  /* ---------- state ---------- */
  const DEFAULT = { v: 1, entries: {}, settings: { theme: 'paper', palette: 'sky', pin: null, font: 'amiri' } };
  let S = JSON.parse(JSON.stringify(DEFAULT));
  const UI = { q: '', tag: null, ready: false };
  let db = null, idbOK = true, saveTimer = null;

  function openDB() {
    return new Promise((res, rej) => {
      const r = indexedDB.open('noon-diary', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('kv');
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
  }
  async function loadState() {
    const read = (async () => {
      db = await openDB();
      const raw = await new Promise((res, rej) => {
        const t = db.transaction('kv', 'readonly').objectStore('kv').get('state');
        t.onsuccess = () => res(t.result); t.onerror = () => rej(t.error);
      });
      if (raw) S = Object.assign(S, raw);
    })();
    try {
      await Promise.race([read, new Promise((_, rej) => setTimeout(() => rej(new Error('idb-timeout')), 1600))]);
    } catch (e) {
      // التخزين في المتصفح مش راضي يستجيب: نكمل من نسخة localStorage لو موجودة
      idbOK = false;
      try { const raw = localStorage.getItem('noon.diary'); if (raw) S = Object.assign(S, JSON.parse(raw)); } catch (_) {}
    }
    S.entries = S.entries || {};
    S.settings = Object.assign({ theme: 'paper', palette: 'sky', pin: null, font: 'amiri' }, S.settings || {});
    UI.ready = true;
  }
  async function persist() {
    const writeIDB = (idbOK && db)
      ? new Promise((res, rej) => {
          const t = db.transaction('kv', 'readwrite').objectStore('kv').put(S, 'state');
          t.onsuccess = () => res(); t.onerror = () => rej(t.error);
        })
      : Promise.reject(new Error('no-idb'));
    try {
      await Promise.race([writeIDB, new Promise((_, rej) => setTimeout(() => rej(new Error('idb-slow')), 3000))]);
      return true;
    } catch (e) {
      try { localStorage.setItem('noon.diary', JSON.stringify(S)); return true; } catch (_) { return false; }
    }
  }

  /* ---------- entries ---------- */
  const blank = (date) => ({ date, mood: 0, text: '', gratitude: '', small: '', tags: [], photos: [], prompt: null, updatedAt: 0 });
  const getEntry = (date) => S.entries[date] || blank(date);
  const hasContent = (e) => !!(e && ((e.text || '').trim() || (e.gratitude || '').trim() || (e.small || '').trim() || e.mood || (e.tags || []).length || (e.photos || []).length));
  const W = ['صفر', 'واحد', 'اتنين', 'تلاتة', 'أربعة', 'خمسة', 'ستة', 'سبعة', 'تمانية', 'تسعة', 'عشرة'];
  const num = (n) => (n <= 10 ? W[n] : ar(n));
  const plural = (n, one, two, few, many) => (n === 1 ? one : n === 2 ? two : n >= 3 && n <= 10 ? num(n) + ' ' + few : ar(n) + ' ' + many);
  const countWords = (t) => { const s = (t || '').trim(); return s ? s.split(/\s+/).length : 0; };
  const timeLabel = (ts) => { const d = new Date(ts); const h = d.getHours(); return `${ar(p2(h % 12 || 12))}:${ar(p2(d.getMinutes()))} ${h < 12 ? 'ص' : 'م'}`; };

  function touch(date, patch) {
    const e = Object.assign(getEntry(date), patch, { updatedAt: Date.now() });
    if (hasContent(e)) S.entries[date] = e; else delete S.entries[date];
    setSave('saving');
    clearTimeout(saveTimer);
    saveTimer = setTimeout(async () => { setSave((await persist()) ? 'saved' : 'error'); }, 550);
  }
  function setSave(kind) {
    const el = document.getElementById('saveState');
    if (!el) return;
    const dot = el.querySelector('.dot');
    dot.className = 'dot' + (kind === 'saving' ? ' saving' : kind === 'error' ? ' err' : '');
    el.querySelector('b').textContent = kind === 'saving' ? 'بنحفظ…' : kind === 'error' ? 'مش عارف أحفظ — المساحة ممكن تكون مليانة' : 'اتحفظ';
  }

  /* ---------- derived ---------- */
  function streak() {
    let n = 0; const d = new Date();
    for (let i = 0; i < 4000; i++) {
      const k = isoOf(d);
      if (hasContent(S.entries[k])) n++;
      else if (n === 0 && k === todayISO()) { /* لسه النهاردة ما اتكتبش */ }
      else break;
      d.setDate(d.getDate() - 1);
    }
    return n;
  }
  function bestStreak() {
    const keys = Object.keys(S.entries).filter((k) => hasContent(S.entries[k])).sort();
    let best = 0, run = 0, prev = null;
    for (const k of keys) {
      run = prev && isoOf(addDays(dateOf(prev), 1)) === k ? run + 1 : 1;
      if (run > best) best = run;
      prev = k;
    }
    return best;
  }
  function topTag() {
    const c = {};
    Object.values(S.entries).forEach((e) => (e.tags || []).forEach((t) => { c[t] = (c[t] || 0) + 1; }));
    const top = Object.entries(c).sort((a, b) => b[1] - a[1])[0];
    return top ? top[0] : null;
  }
  const promptIndexFor = (date, e) => {
    if (typeof e.prompt === 'number') return e.prompt % PROMPTS.length;
    let h = 0; for (let i = 0; i < date.length; i++) h = (h * 31 + date.charCodeAt(i)) | 0;
    return Math.abs(h) % PROMPTS.length;
  };

  /* ---------- icons ---------- */
  const chev = (dir) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${dir === 'next' ? 'M14 6l-6 6 6 6' : 'M10 6l6 6-6 6'}"/></svg>`;
  function face(v) {
    const mouth = { 1: 'M10.6 23q4.4-3.6 8.8 0', 2: 'M10.8 22.4q4.2-1.8 8.4 0', 3: 'M10.8 22h8.4', 4: 'M10.8 21.2q4.2 4 8.4 0', 5: 'M10.2 20.4q4.8 6 9.6 0' }[v] || 'M10.8 22h8.4';
    return `<svg viewBox="0 0 30 30" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="15" cy="15" r="13.2"/><circle cx="11.1" cy="12.4" r="1.25" fill="currentColor" stroke="none"/><circle cx="18.9" cy="12.4" r="1.25" fill="currentColor" stroke="none"/><path d="${mouth}"/></svg>`;
  }

  /* ---------- shell pieces ---------- */
  function streakCard(date) {
    const n = streak(); const best = bestStreak();
    const d0 = dateOf(date);
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = addDays(d0, -i); const k = isoOf(d);
      days.push(`<i class="${hasContent(S.entries[k]) ? 'on' : ''} ${k === todayISO() ? 'today' : ''}" title="${WD[d.getDay()]} ${ar(d.getDate())}"></i>`);
    }
    return `<div class="card card--plate">
      <div class="streak">
        <div class="streak-num">${ar(n)}</div>
        <div class="streak-txt"><b>${n === 1 ? 'يوم واحد ورا بعض' : num(n) + ' أيام ورا بعض'}</b>أطول سلسلة: ${best === 1 ? 'يوم واحد' : num(best) + ' أيام'}</div>
      </div>
      <div class="week-dots">${days.join('')}</div>
    </div>`;
  }

  function miniCal(date) {
    const d = dateOf(date), y = d.getFullYear(), m = d.getMonth();
    const first = new Date(y, m, 1), len = new Date(y, m + 1, 0).getDate();
    const lead = col(first);
    let cells = '';
    for (let i = 0; i < lead; i++) cells += '<span></span>';
    for (let day = 1; day <= len; day++) {
      const k = `${y}-${p2(m + 1)}-${p2(day)}`;
      const e = S.entries[k]; const has = hasContent(e);
      cells += `<button class="mini-day ${k === todayISO() ? 'today' : ''} ${k === date ? 'is-sel' : ''}" data-act="go" data-date="${k}" title="${ar(day)} ${MONTHS[m]}">${ar(day)}${has && e.mood ? `<span class="m" style="background:${moodColor(e.mood)}"></span>` : has ? '<span class="m" style="background:var(--ink-3)"></span>' : ''}</button>`;
    }
    const prevM = new Date(y, m - 1, 1), nextM = new Date(y, m + 1, 1);
    return `<div class="card card--plate">
      <div class="cal-head">
        <b>${MONTHS[m]} ${ar(y)}</b>
        <span class="cal-nav">
          <a class="icon-btn" href="#/month/${isoOf(nextM).slice(0, 7)}" style="width:28px;height:28px" aria-label="الشهر اللي بعده">${chev('next')}</a>
          <a class="icon-btn" href="#/month/${isoOf(prevM).slice(0, 7)}" style="width:28px;height:28px" aria-label="الشهر اللي قبله">${chev('prev')}</a>
        </span>
      </div>
      <div class="mini-cal">${['س', 'ح', 'ن', 'ث', 'ر', 'خ', 'ج'].map((w) => `<span class="wd">${w}</span>`).join('')}${cells}</div>
    </div>`;
  }

  function memoryCard(date) {
    const md = date.slice(5);
    const past = Object.keys(S.entries).filter((k) => k.slice(5) === md && k !== date && hasContent(S.entries[k])).sort().reverse();
    if (past.length) {
      const k = past[0], e = S.entries[k];
      const y = dateOf(k).getFullYear();
      return `<div class="card card--note memory">
        <div class="eyebrow">في نفس اليوم</div>
        <div class="when">${MONTHS[dateOf(k).getMonth()]} ${ar(y)}</div>
        <p>${esc(e.text || e.gratitude || '')}</p>
        <a href="#/day/${k}">افتحي الصفحة ←</a>
      </div>`;
    }
    const all = Object.keys(S.entries).filter((k) => hasContent(S.entries[k]) && k !== date);
    if (all.length > 6) {
      const k = all[Math.floor(Math.random() * all.length)], e = S.entries[k];
      return `<div class="card card--note memory">
        <div class="eyebrow">من دفترك</div>
        <div class="when">${WD[dateOf(k).getDay()]} ${ar(dateOf(k).getDate())} ${MONTHS[dateOf(k).getMonth()]}</div>
        <p>${esc(e.text || e.gratitude || '')}</p>
        <a href="#/day/${k}">افتحي الصفحة ←</a>
      </div>`;
    }
    return `<div class="card card--note memory">
      <div class="eyebrow">فكرة</div>
      <p style="margin-top:8px">كل يوم صفحة. مش لازم تكون طويلة، ومش لازم تكون حلوة. المهم إنها تبقى لك.</p>
    </div>`;
  }

  /* ---------- day view ---------- */
  function renderDay(date) {
    const e = getEntry(date), d = dateOf(date), isToday = date === todayISO();
    const words = countWords(e.text);
    const prompt = PROMPTS[promptIndexFor(date, e)];
    const pal = S.settings.palette || 'sky';
    const font = S.settings.font || 'amiri';
    const tags = e.tags || [];
    return `<div class="layout fade-in">
      <section class="card card--paper day-card">
        <div class="sky-hero" aria-hidden="true"><span class="orb"></span><span class="cl cl1"></span><span class="cl cl2"></span><span class="cl cl3"></span><span class="drizzle"></span><span class="stars"></span><span class="spark"><i></i><i></i><i></i></span></div>
        <div class="day-head">
          <div>
            <div class="date-block">
              <h1 class="date-main">${ar(d.getDate())} ${MONTHS[d.getMonth()]}</h1>
              <span class="date-year">${ar(d.getFullYear())}</span>
            </div>
            <div class="date-meta">
              <span class="chip">${WD[d.getDay()]}</span>
              ${isToday ? '<span class="chip chip-gold">النهاردة</span>' : ''}
              ${hasContent(e) ? `<span class="chip">${words ? ar(words) + ' كلمة' : 'فيه حاجات صغيرة'}</span>` : ''}
            </div>
          </div>
          <div class="day-nav">
            <a class="icon-btn" href="#/day/${isoOf(addDays(d, 1))}" aria-label="اليوم اللي بعده">${chev('next')}</a>
            <a class="icon-btn" href="#/day/${isoOf(addDays(d, -1))}" aria-label="اليوم اللي قبله">${chev('prev')}</a>
          </div>
        </div>

        <div class="sec first"><span>مزاجك النهاردة</span><i></i></div>
        <div class="mood-row">
          ${MOODS.map((m) => `<button class="mood ${e.mood === m.v ? 'is-on' : ''}" data-act="mood" data-v="${m.v}" data-date="${date}" aria-pressed="${e.mood === m.v}" title="${m.l}">${face(m.v)}<span>${m.l}</span></button>`).join('')}
        </div>

        <div class="sec"><span>صور اليوم</span><i></i></div>
        <div class="photos" id="photoRow">
          ${(e.photos || []).map((p, i) => `<div class="photo"><img src="${p}" alt="صورة من اليوم"><button data-act="delphoto" data-i="${i}" data-date="${date}" aria-label="شيل الصورة">×</button></div>`).join('')}
          <label class="photo-add">＋<span>صورة</span><input type="file" accept="image/*" multiple data-photos data-date="${date}" hidden></label>
        </div>

        <div class="sec"><span>كلامك</span><em>بخط إيدك</em><i></i></div>
        <div class="entry-wrap">
          <textarea class="entry-text" data-field="text" data-date="${date}" placeholder="اكتبي اللي نفسك تقوليه… مفيش حد هيكتبه غيرك.">${esc(e.text)}</textarea>
        </div>
        <div class="entry-foot">
          <span class="save-chip" id="wordsChip"><b>${words ? ar(words) + ' كلمة' : 'لسه فاضية'}</b></span>
          <span style="display:flex;align-items:center;gap:10px">
            ${SR ? `<button class="mic" data-act="mic" data-date="${date}" title="اكتبي بصوتك" aria-label="اكتبي بصوتك">${micIcon}</button>` : ''}
            <span class="save-chip" id="saveState"><i class="dot"></i><b>${e.updatedAt ? 'اتحفظ ' + timeLabel(e.updatedAt) : 'بيتحفظ لوحده'}</b></span>
          </span>
        </div>
        ${SR ? '' : '<p class="mic-note">المايك مش مدعوم في المتصفح ده. استخدمي مايك الكيبورد: دوسي على أيقونة المايك في كيبورد الموبايل واتكلمي، والكلام هينزل هنا.</p>'}

        <div class="suggest">
          <span class="quote">”</span>
          <div style="flex:1">
            <p id="promptText">${prompt}</p>
            <button class="tag-add" data-act="shuffle" data-date="${date}" style="margin-top:8px">سؤال تاني</button>
          </div>
        </div>

        <div class="sec"><span>حاجتين صغيرين</span><i></i></div>
        <div class="prompts">
          <div class="prompt-card">
            <label for="g-${date}">حاجة صغيرة حبيتها النهاردة</label>
            <textarea id="g-${date}" data-field="gratitude" data-date="${date}" rows="2" placeholder="ولو حاجة بسيطة…">${esc(e.gratitude)}</textarea>
          </div>
          <div class="prompt-card alt">
            <label for="s-${date}">حاجة عملتيها لنفسك</label>
            <textarea id="s-${date}" data-field="small" data-date="${date}" rows="2" placeholder="حتى لو خمس دقايق…">${esc(e.small)}</textarea>
          </div>
        </div>

        <div class="sec"><span>وسوم</span><i></i></div>
        <div class="tag-row" id="tagRow">
          ${tags.map((t) => `<span class="tag">${esc(t)}<button data-act="deltag" data-tag="${esc(t)}" data-date="${date}" aria-label="شيل الوسم">×</button></span>`).join('')}
          <input class="tag-input" data-field="tagnew" data-date="${date}" placeholder="+ وسم" enterkeyhint="done" aria-label="زودي وسم">
        </div>


        <div class="sec"><span>شكل الدفتر</span><i></i></div>
        <div class="fmt">
          <div class="fmt-g"><span class="fmt-l">المظهر</span>
            ${PALETTES.map((g) => `<button class="sw ${pal === g.id ? 'on' : ''}" data-act="palette" data-palette="${g.id}" title="${g.name}" aria-label="مظهر ${g.name}" style="background:${g.sw}"></button>`).join('')}
          </div>
          <div class="fmt-g"><span class="fmt-l">الخط</span>
            ${FONTS.map((f) => `<button class="fb ${font === f.id ? 'on' : ''}" data-act="font" data-font="${f.id}" style="font-family:${f.css}">${f.name}</button>`).join('')}
          </div>
        </div>

        <div class="entry-foot" style="margin-top:22px;padding-top:16px;border-top:1px dashed var(--line)">
          <a class="btn btn-quiet" href="#/month/${date.slice(0, 7)}">شوف الشهر</a>
          ${hasContent(e) ? `<button class="btn btn-danger" data-act="delentry" data-date="${date}">امسحي الصفحة</button>` : ''}
        </div>
      </section>

      <aside class="aside">
        ${streakCard(date)}
        ${miniCal(date)}
        ${memoryCard(date)}
        <div style="display:flex;gap:8px;justify-content:space-between;padding:2px 4px">
          <a class="btn btn-quiet" href="#/archive" style="padding:6px 8px">كل الصفحات</a>
          <a class="btn btn-quiet" href="#/settings" style="padding:6px 8px">الإعدادات</a>
        </div>
      </aside>
    </div>`;
  }

  /* ---------- month view ---------- */
  function renderMonth(ym) {
    const key0 = ym || todayISO().slice(0, 7);
    const [y, m] = key0.split('-').map(Number);
    const first = new Date(y, m - 1, 1), len = new Date(y, m, 0).getDate(), lead = col(first);
    const prev = new Date(y, m - 2, 1), next = new Date(y, m, 1);
    let cells = '';
    for (let i = 0; i < lead; i++) cells += '<div class="mcell empty"></div>';
    let count = 0;
    for (let day = 1; day <= len; day++) {
      const k = `${y}-${p2(m)}-${p2(day)}`, e = S.entries[k], has = hasContent(e);
      if (has) count++;
      const w = has ? Math.min(100, 20 + countWords(e.text) * 3) : 0;
      cells += `<button class="mcell ${has ? 'has' : ''} ${k === todayISO() ? 'today' : ''}" data-act="go" data-date="${k}">
        <span class="n">${ar(day)}${has && e.mood ? `<span class="cm" style="color:${moodColor(e.mood)}">${face(e.mood)}</span>` : ''}</span>
        ${has ? `<span class="ex">${esc((e.text || e.gratitude || e.small || '').slice(0, 70) || '—')}</span><span class="bar"><i style="width:${w}%;background:${e.mood ? moodColor(e.mood) : 'var(--gold)'}"></i></span>` : ''}
      </button>`;
    }
    const strip = MONTHS.map((name, i) => {
      const mm = `${y}-${p2(i + 1)}`;
      const c = Object.keys(S.entries).filter((k) => k.startsWith(mm) && hasContent(S.entries[k])).length;
      const h = c ? Math.min(34, 9 + c * 5) : 4;
      const gap = Math.abs(i + 1 - m);
      const near = gap <= 2 || gap >= 10;
      return `<button class="ym ${mm === key0 ? 'is-on' : ''} ${near ? '' : 'far'}" data-act="goMonth" data-ym="${mm}" aria-label="${name} ${y}">
        <i style="height:${h}px"></i>
        <b class="ym-full">${name}</b><b class="ym-num">${ar(i + 1)}</b>
      </button>`;
    }).join('');
    return `<div class="fade-in">
      <div class="month-head">
        <div>
          <h1 class="page-title">${MONTHS[m - 1]} ${ar(y)}</h1>
          <p class="page-sub">${plural(count, 'صفحة واحدة', 'صفحتين', 'صفحات', 'صفحة')} في الشهر ده · أطول سلسلة: ${plural(bestStreak(), 'يوم واحد', 'يومين', 'أيام', 'يوم')}${topTag() ? ' · أكتر وسم: ' + esc(topTag()) : ''}</p>
        </div>
        <div class="day-nav">
          <a class="icon-btn" href="#/month/${isoOf(next).slice(0, 7)}" aria-label="الشهر اللي بعده">${chev('next')}</a>
          <a class="icon-btn" href="#/month/${isoOf(prev).slice(0, 7)}" aria-label="الشهر اللي قبله">${chev('prev')}</a>
        </div>
      </div>
      <div class="card card--panel" style="padding:clamp(12px,2vw,20px)">
        <div class="month-grid">
          ${SAT_FIRST.map((w) => `<div class="wd">${w}</div>`).join('')}
          ${cells}
        </div>
        <div class="eyebrow" style="margin-top:20px">شهور ${ar(y)}</div>
        <div class="year-strip">${strip}</div>
      </div>
      <p class="page-sub" style="margin-top:14px;text-align:center">كل مربع صفحة. دوسي على أي يوم تفتحيه.</p>
    </div>`;
  }

  /* ---------- archive ---------- */
  function renderArchive() {
    return `<div class="fade-in">
      <div class="month-head">
        <div>
          <h1 class="page-title">دفترك</h1>
          <p class="page-sub">${plural(Object.keys(S.entries).length, 'صفحة واحدة', 'صفحتين', 'صفحات', 'صفحة')} · ${plural(streak(), 'يوم واحد', 'يومين', 'أيام', 'يوم')} ورا بعض</p>
        </div>
        <a class="btn" href="#/settings">الإعدادات</a>
      </div>
      <div class="search-row">
        <label class="search">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/></svg>
          <input id="q" data-field="search" value="${esc(UI.q)}" placeholder="دوّري في كلامك…" autocomplete="off">
        </label>
      </div>
      <div class="filters" id="tagFilters">
        <button data-act="filter" data-tag="" class="${!UI.tag ? 'is-on' : ''}">الكل</button>
        ${allTags().map((t) => `<button data-act="filter" data-tag="${esc(t)}" class="${UI.tag === t ? 'is-on' : ''}">${esc(t)}</button>`).join('')}
      </div>
      <div class="entries" id="entryList">${archiveList()}</div>
    </div>`;
  }
  function allTags() {
    const c = {};
    Object.values(S.entries).forEach((e) => (e.tags || []).forEach((t) => { c[t] = (c[t] || 0) + 1; }));
    return Object.keys(c).sort((a, b) => c[b] - c[a]);
  }
  function archiveList() {
    const q = UI.q.trim().toLowerCase();
    let keys = Object.keys(S.entries).filter((k) => hasContent(S.entries[k]));
    if (UI.tag) keys = keys.filter((k) => (S.entries[k].tags || []).includes(UI.tag));
    if (q) keys = keys.filter((k) => {
      const e = S.entries[k];
      return [e.text, e.gratitude, e.small, (e.tags || []).join(' ')].join(' ').toLowerCase().includes(q);
    });
    keys.sort().reverse();
    if (!keys.length) {
      return `<div class="empty"><div class="big">مفيش حاجة هنا</div><p>${q || UI.tag ? 'جرّبي كلمة تانية أو شيل الفلتر.' : 'أول صفحة بتتكتب النهاردة.'}</p><a class="btn" href="#/day">اكتبي النهاردة</a></div>`;
    }
    return keys.map((k) => {
      const e = S.entries[k], d = dateOf(k);
      return `<a class="entry-item" href="#/day/${k}">
        <div class="row1">
          <span class="d">${ar(d.getDate())} ${MONTHS[d.getMonth()]} ${ar(d.getFullYear())}</span>
          <span class="w">${WD[d.getDay()]}</span>
          ${e.mood ? `<span class="mood-mini" style="color:${moodColor(e.mood)}">${face(e.mood)}</span>` : ''}
        </div>
        <p>${esc(e.text || e.gratitude || e.small || '')}</p>
        ${(e.tags || []).length ? `<div class="tag-row" style="margin-top:8px">${e.tags.map((t) => `<span class="tag">${esc(t)}</span>`).join('')}</div>` : ''}
      </a>`;
    }).join('');
  }

  /* ---------- settings ---------- */
  function renderSettings() {
    const hasPin = !!(S.settings.pin && S.settings.pin.hash);
    return `<div class="fade-in" style="max-width:720px">
      <div class="month-head">
        <div><h1 class="page-title">الإعدادات</h1><p class="page-sub">كل حاجة هنا على جهازك انتِ بس.</p></div>
        <a class="btn" href="#/day">رجوع</a>
      </div>

      <div class="card card--plate set-block">
        <div class="set-row">
          <div><h3>الوضع الليلي</h3><p>ورق ناعم بالنهار، وحبر دافي بالليل.</p></div>
          <button class="btn" data-act="theme">${S.settings.theme === 'night' ? 'رجّعي النهاري' : 'شغّلي الليلي'}</button>
        </div>
        <div class="set-row">
          <div><h3>قفل الدفتر</h3><p>${hasPin ? 'الدفتر مقفول برقم سري. بيتقفل لوحده لما تسيبي التطبيق.' : 'رقم سري بسيط يمنع أي حد يفتح الدفتر من موبايلك. ده قفل شاشة، مش تشفير.'}</p></div>
          ${hasPin ? '<button class="btn btn-danger" data-act="rmpin">شيل القفل</button>' : '<button class="btn" data-act="setpin">اختاري رقم</button>'}
        </div>
        <div class="set-row">
          <div><h3>نزّلي نسخة من دفترك</h3><p>ملف واحد فيه كل صفحاتك. احتفظي بيه في مكان آمن.</p></div>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <button class="btn" data-act="exportjson">نسخة كاملة</button>
            <button class="btn" data-act="exportmd">نص مقروء</button>
          </div>
        </div>
        <div class="set-row">
          <div><h3>استرجاع نسخة</h3><p>اختاري ملف النسخة اللي نزّلتيها قبل كده. الصفحات الأحدث بتفضل زي ما هي.</p></div>
          <label class="btn">اختاري ملف<input type="file" accept="application/json,.json" data-import hidden></label>
        </div>
        <div class="set-row">
          <div><h3>على شاشة الموبايل</h3><p>زوّدي نون لشاشة موبايلك من قائمة المتصفح: «إضافة إلى الشاشة الرئيسية». بعدها بيفتح زي أي تطبيق وبيشتغل من غير نت.</p></div>
          <button class="btn install-top" data-act="install" id="installBtn" hidden>تثبيت</button>
        </div>
        <div class="set-row">
          <div><h3>مسح كل حاجة</h3><p>بيمسح كل الصفحات من الجهاز. مفيش رجعة بعد كده، فالنسخة الاحتياطية أهم خطوة.</p></div>
          <button class="btn btn-danger" data-act="wipe">امسحي كل حاجة</button>
        </div>
      </div>

      <p class="page-sub" style="margin-top:16px;line-height:2">
        نون بيسجّل كل حاجة في متصفحك على الجهاز نفسه، ومش بيبعت حاجة لأي سيرفر ومفيش فيه حساب.
        يعني لو مسحتي بيانات المتصفح، أو غيّرتي الموبايل، الكلام بيروح معاه — عشان كده نزّلي نسخة كل فترة.
      </p>
    </div>`;
  }

  /* ---------- routing ---------- */
  function route() {
    const h = location.hash.replace(/^#\/?/, '');
    const p = h.split('/').filter(Boolean);
    return { view: p[0] || 'day', a: p[1] };
  }
  function render() {
    try { paintRoute(); } catch (e) {
      console.error(e);
      document.getElementById('app').innerHTML = '<div class="empty" style="padding:60px 20px"><div class="big">حصلت مشكلة في العرض</div><p>جرّبي تحدّثي الصفحة. كلامك متسجل ومش هيتأثر.</p></div>';
    }
  }
  function paintRoute() {
    const r = route();
    const app = document.getElementById('app');
    document.querySelectorAll('[data-nav]').forEach((a) => a.classList.toggle('is-on', a.dataset.nav === r.view));
    if (r.view === 'day') app.innerHTML = renderDay(/^\d{4}-\d{2}-\d{2}$/.test(r.a || '') ? r.a : todayISO());
    else if (r.view === 'month') app.innerHTML = renderMonth(/^\d{4}-\d{2}$/.test(r.a || '') ? r.a : null);
    else if (r.view === 'archive') app.innerHTML = renderArchive();
    else if (r.view === 'settings') app.innerHTML = renderSettings();
    else app.innerHTML = renderDay(todayISO());
    window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
    const ib = document.getElementById('installBtn');
    if (ib && deferredPrompt) ib.hidden = false;
  }

  /* ---------- theme / lock ---------- */
  function applyPalette() {
    document.documentElement.dataset.palette = S.settings.palette || 'sky';
  }
  function applyFont() {
    const f = FONTS.find((x) => x.id === S.settings.font) || FONTS[0];
    document.documentElement.style.setProperty('--font-write', f.css);
  }
  function applyTheme() {
    const t = S.settings.theme === 'night' ? 'night' : 'paper';
    document.documentElement.dataset.theme = t;
    const m = document.querySelector('meta[name="theme-color"]');
    if (m) m.setAttribute('content', t === 'night' ? '#17130F' : '#F4ECDC');
  }
  async function pinHash(pin, salt) {
    if (window.crypto && crypto.subtle) {
      const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(salt + '|' + pin));
      return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
    }
    let h = 5381; const s = salt + '|' + pin;
    for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
    return 'w' + h.toString(36);
  }
  function lockUI(show) { document.getElementById('lock').hidden = !show; if (show) setTimeout(() => document.getElementById('lockPin').focus(), 60); }
  function lockNow() { if (S.settings.pin && S.settings.pin.hash) lockUI(true); }

  /* ---------- toast ---------- */
  let toastT = null;
  function toast(msg) {
    const t = document.getElementById('toast');
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2600);
  }

  /* ---------- sheet ---------- */
  function sheet(title, html) {
    const el = document.getElementById('sheet');
    document.getElementById('sheetTitle').textContent = title;
    document.getElementById('sheetBody').innerHTML = html;
    el.hidden = false;
  }
  function closeSheet() { document.getElementById('sheet').hidden = true; }

  function installFlow() {
    const standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
    if (standalone) { sheet('نون متثبتة', '<p>التطبيق متثبت على شاشتك بالفعل. افتحيه من الأيقونة.</p>'); return; }
    if (deferredPrompt) { deferredPrompt.prompt(); deferredPrompt = null; return; }
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (ios) {
      sheet('تثبيت نون على الآيفون', '<ol><li>افتحي الصفحة في Safari.</li><li>دوسي على زرار المشاركة (المربع اللي فوقه سهم).</li><li>اختاري «إضافة إلى الشاشة الرئيسية».</li><li>سمّيها «نون» ودوسي إضافة.</li></ol><p>بعدها هتفتح زي أي تطبيق، من غير شريط المتصفح، وبتشتغل من غير نت.</p>');
    } else {
      sheet('تثبيت نون', '<ol><li>من قائمة المتصفح (التلات نقط) اختاري «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».</li><li>لو مش لاقية الاختيار، افتحي الصفحة في Chrome على أندرويد.</li></ol><p>بعد التثبيت هتشتغل من غير نت.</p>');
    }
  }

  let recog = null;
  function startDictation(date, btn) {
    if (!SR) { sheet('المايك مش متاح هنا', '<p>المتصفح ده مش بيدعم تحويل الكلام لنص. استخدمي مايك الكيبورد: دوسي على أيقونة المايك في كيبورد الموبايل واتكلمي، والكلام هينزل في الصفحة.</p>'); return; }
    if (recog) { recog.stop(); return; }
    const ta = document.querySelector('.entry-text[data-date="' + date + '"]');
    const base = (ta ? ta.value : getEntry(date).text) || '';
    const r = new SR();
    r.lang = 'ar-EG'; r.continuous = true; r.interimResults = true;
    let finalTxt = '';
    r.onresult = (ev) => {
      let interim = '';
      for (let i = ev.resultIndex; i < ev.results.length; i++) {
        const res = ev.results[i];
        if (res.isFinal) finalTxt += res[0].transcript + ' ';
        else interim += res[0].transcript;
      }
      const val = (base ? base.replace(/\s*$/, ' ') : '') + finalTxt + interim;
      if (ta) { ta.value = val; ta.scrollTop = ta.scrollHeight; }
      touch(date, { text: val });
      const w = countWords(val), c = document.getElementById('wordsChip');
      if (c) c.innerHTML = `<b>${w ? ar(w) + ' كلمة' : 'لسه فاضية'}</b>`;
    };
    r.onerror = (ev) => {
      if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') toast('لازم تسمحي للمتصفح بالمايك');
      else if (ev.error === 'no-speech') toast('مسمعتش حاجة، جرّبي تاني');
    };
    r.onend = () => { recog = null; if (btn) btn.classList.remove('is-rec'); };
    try { r.start(); recog = r; if (btn) btn.classList.add('is-rec'); toast('بتسمعك… اتكلمي'); }
    catch (e) { recog = null; toast('مش عارف أشغّل المايك'); }
  }

  /* ---------- export / import ---------- */
  function download(name, text, type) {
    const b = new Blob([text], { type: type || 'text/plain;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(b); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  function toMarkdown() {
    const keys = Object.keys(S.entries).filter((k) => hasContent(S.entries[k])).sort();
    const out = ['# دفتر نون', '', `نسخة بتاريخ ${ar(new Date().getDate())} ${MONTHS[new Date().getMonth()]} ${ar(new Date().getFullYear())}`, ''];
    keys.forEach((k) => {
      const e = S.entries[k], d = dateOf(k);
      out.push(`## ${WD[d.getDay()]} ${ar(d.getDate())} ${MONTHS[d.getMonth()]} ${ar(d.getFullYear())}`);
      if (e.mood) out.push(`**المزاج:** ${moodLabel(e.mood)}`);
      if ((e.text || '').trim()) out.push('', e.text.trim());
      if ((e.gratitude || '').trim()) out.push('', `**حاجة حبيتها:** ${e.gratitude.trim()}`);
      if ((e.small || '').trim()) out.push('', `**حاجة عملتها لنفسي:** ${e.small.trim()}`);
      if ((e.tags || []).length) out.push('', e.tags.map((t) => '#' + t).join(' '));
      if ((e.photos || []).length) out.push('', `[${ar(e.photos.length)} صور محفوظة في التطبيق]`);
      out.push('');
    });
    return out.join('\n');
  }

  /* ---------- photos ---------- */
  function compress(file) {
    return new Promise((res, rej) => {
      const img = new Image(), url = URL.createObjectURL(file);
      img.onload = () => {
        const max = 1400, k = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        res(c.toDataURL('image/jpeg', 0.72));
      };
      img.onerror = rej; img.src = url;
    });
  }

  /* ---------- events ---------- */
  let deferredPrompt = null;
  function paint() {
    applyTheme(); applyFont(); applyPalette();
    render();
    if (S.settings.pin && S.settings.pin.hash) lockUI(true);
  }
  function boot() {
    let shown = false;
    const timer = setTimeout(() => { if (!shown) { shown = true; paint(); } }, 1700);
    loadState()
      .then(() => {
        clearTimeout(timer);
        if (shown && document.activeElement && document.activeElement.closest && document.activeElement.closest('#app')) return;
        shown = true; paint();
      })
      .catch((e) => {
        console.error(e); clearTimeout(timer);
        if (!shown) { shown = true; paint(); }
      });
  }
  document.addEventListener('DOMContentLoaded', () => {
    boot();
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
  });

  window.addEventListener('hashchange', render);

  document.addEventListener('click', async (ev) => {
    const el = ev.target.closest('[data-act]');
    if (el) {
      const a = el.dataset.act;
      if (a === 'mood') {
        const date = el.dataset.date, v = +el.dataset.v;
        const next = getEntry(date).mood === v ? 0 : v;
        touch(date, { mood: next });
        el.parentElement.querySelectorAll('.mood').forEach((b) => {
          const on = +b.dataset.v === next;
          b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on);
        });
        return;
      }
      if (a === 'go') { location.hash = '#/day/' + el.dataset.date; return; }
      if (a === 'goMonth') { location.hash = '#/month/' + el.dataset.ym; return; }
      if (a === 'shuffle') {
        const date = el.dataset.date, e = getEntry(date);
        const next = (promptIndexFor(date, e) + 1 + Math.floor(Math.random() * 5)) % PROMPTS.length;
        touch(date, { prompt: next });
        const p = document.getElementById('promptText');
        if (p) p.textContent = PROMPTS[next];
        return;
      }
      if (a === 'deltag') {
        const date = el.dataset.date, t = el.dataset.tag;
        touch(date, { tags: (getEntry(date).tags || []).filter((x) => x !== t) });
        render(); return;
      }
      if (a === 'delphoto') {
        const date = el.dataset.date, i = +el.dataset.i;
        const ph = (getEntry(date).photos || []).slice(); ph.splice(i, 1);
        touch(date, { photos: ph }); render(); return;
      }
      if (a === 'delentry') {
        if (!confirm('تمسحي صفحة اليوم ده خلاص؟')) return;
        delete S.entries[el.dataset.date];
        await persist(); render(); toast('اتمسحت'); return;
      }
      if (a === 'filter') { UI.tag = el.dataset.tag || null; render(); return; }
      if (a === 'palette') { S.settings.palette = el.dataset.palette; applyPalette(); persist(); render(); return; }
      if (a === 'font') { S.settings.font = el.dataset.font; applyFont(); persist(); render(); return; }
      if (a === 'mic') { startDictation(el.dataset.date, el); return; }
      if (a === 'closesheet') { closeSheet(); return; }
      if (a === 'theme') { S.settings.theme = S.settings.theme === 'night' ? 'paper' : 'night'; applyTheme(); persist(); render(); return; }
      if (a === 'setpin') {
        const pin = prompt('اكتبي رقم سري (٤ أرقام على الأقل). خليه حاجة تفتكريها.');
        if (!pin) return;
        if (pin.trim().length < 4) { toast('الرقم قصير، خليه ٤ أرقام على الأقل'); return; }
        const salt = Math.random().toString(36).slice(2, 10);
        S.settings.pin = { salt, hash: await pinHash(pin.trim(), salt) };
        await persist(); render(); toast('اتقفل الدفتر'); return;
      }
      if (a === 'rmpin') {
        const pin = prompt('اكتبي الرقم السري الحالي عشان نشيل القفل');
        if (!pin) return;
        const h = await pinHash(pin.trim(), S.settings.pin.salt);
        if (h !== S.settings.pin.hash) { toast('الرقم مش مظبوط'); return; }
        S.settings.pin = null; await persist(); render(); toast('اتشال القفل'); return;
      }
      if (a === 'exportjson') {
        download(`noon-diary-${todayISO()}.json`, JSON.stringify({ v: 1, exportedAt: new Date().toISOString(), entries: S.entries }, null, 2), 'application/json');
        toast('نزّلنا النسخة'); return;
      }
      if (a === 'exportmd') { download(`noon-diary-${todayISO()}.md`, toMarkdown(), 'text/markdown;charset=utf-8'); toast('نزّلنا النص'); return; }
      if (a === 'install') { installFlow(); return; }
      if (a === 'wipe') {
        if (!confirm('هتمسحي كل الصفحات من الجهاز. مفيش رجعة. متأكدة؟')) return;
        S.entries = {}; await persist(); location.hash = '#/day'; render(); toast('اتمسح كله'); return;
      }
    }
  });

  document.addEventListener('input', (ev) => {
    const t = ev.target, f = t.dataset.field;
    if (!f) return;
    if (f === 'search') { UI.q = t.value; const l = document.getElementById('entryList'); if (l) l.innerHTML = archiveList(); return; }
    if (f === 'tagnew') return;
    const date = t.dataset.date; if (!date) return;
    if (f === 'text' || f === 'gratitude' || f === 'small') {
      touch(date, { [f]: t.value });
      if (f === 'text') {
        const w = countWords(t.value), c = document.getElementById('wordsChip');
        if (c) c.innerHTML = `<b>${w ? ar(w) + ' كلمة' : 'لسه فاضية'}</b>`;
      }
    }
  });

  document.addEventListener('keydown', (ev) => {
    const t = ev.target;
    if (t.dataset && t.dataset.field === 'tagnew' && (ev.key === 'Enter' || ev.key === ',')) {
      ev.preventDefault();
      const v = t.value.trim().replace(/^#/, '');
      if (!v) return;
      const date = t.dataset.date, e = getEntry(date);
      if (!(e.tags || []).includes(v)) touch(date, { tags: [...(e.tags || []), v] });
      render();
    }
  });

  document.addEventListener('change', async (ev) => {
    const t = ev.target;
    if (t.dataset && t.dataset.photos !== undefined && t.files && t.files.length) {
      const date = t.dataset.date, e = getEntry(date);
      const photos = (e.photos || []).slice();
      for (const f of [...t.files].slice(0, 6)) {
        try { photos.push(await compress(f)); } catch (_) { toast('الصورة دي مش راضية تتحمّل'); }
      }
      touch(date, { photos }); render(); toast('اتضافت الصورة');
    }
    if (t.dataset && t.dataset.import !== undefined && t.files && t.files[0]) {
      try {
        const data = JSON.parse(await t.files[0].text());
        const inc = data.entries || data;
        let n = 0;
        Object.keys(inc).forEach((k) => {
          const e = inc[k];
          if (!/^\d{4}-\d{2}-\d{2}$/.test(k) || !e) return;
          const cur = S.entries[k];
          if (!cur || (e.updatedAt || 0) >= (cur.updatedAt || 0)) { S.entries[k] = Object.assign(blank(k), e); n++; }
        });
        await persist(); render(); toast(`اتضافت ${ar(n)} صفحة`);
      } catch (_) { toast('الملف مش مقروء'); }
    }
  });

  document.getElementById('themeBtn').addEventListener('click', () => {
    S.settings.theme = S.settings.theme === 'night' ? 'paper' : 'night';
    applyTheme(); persist();
    if (route().view === 'settings') render();
  });

  document.getElementById('lockForm').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const inp = document.getElementById('lockPin');
    const h = await pinHash(inp.value.trim(), S.settings.pin.salt);
    if (h === S.settings.pin.hash) { inp.value = ''; lockUI(false); render(); }
    else {
      const l = document.getElementById('lock');
      l.classList.add('shake'); setTimeout(() => l.classList.remove('shake'), 400);
      inp.value = ''; toast('الرقم مش مظبوط');
    }
  });

  document.addEventListener('visibilitychange', () => { if (document.hidden) lockNow(); });

  window.addEventListener('beforeinstallprompt', (ev) => {
    ev.preventDefault(); deferredPrompt = ev;
    const b = document.getElementById('installBtn'); if (b) b.hidden = false;
  });
})();
