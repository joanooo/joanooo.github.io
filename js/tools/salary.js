// 薪水小偷計算器（無後端版）：資料存在瀏覽器的 localStorage
const STORE_KEY = 'salary-thief-v1';
const LEGAL_HOURLY = 196;
const LEGAL_MONTHLY = 29500;
const MONTHLY_DIVISOR = 240;

let jobs = [];          // 所有工作
let recordsByJob = {};  // { jobId: [ {record_date, ms, earned}, ... ] }（本月的）
let knownNames = [];
let profilesByName = {};
let loaded = false;

const els = {};
['loadingHint','jobList','emptyHint','showFormBtn','jobForm','cancelFormBtn','saveJobBtn',
 'fName','nameList','profileHint','fMaxHours','totalDollar','totalCent','totalSub','todayDate',
 'monthDollar','monthCent','monthSub'
].forEach(id => els[id] = document.getElementById(id));

function todayStr(){
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}
function monthKey(dateStr){ return dateStr.slice(0,7); }

function capMs(job){ return job.daily_max_hours ? job.daily_max_hours * 3600000 : Infinity; }

function earnedFromMs(job, ms){
  const cappedMs = Math.min(ms, capMs(job));
  const ratePerMs = job.hourly_rate / 3600000;
  if(job.granularity === 'minute'){
    const wholeMinutes = Math.floor(cappedMs / 60000);
    return wholeMinutes * 60000 * ratePerMs;
  }
  return cappedMs * ratePerMs;
}

function fmtTime(ms){
  const totalSec = Math.floor(ms/1000);
  const h = Math.floor(totalSec/3600);
  const m = Math.floor((totalSec%3600)/60);
  const s = totalSec%60;
  return `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
}

function payModeLabel(job){
  switch(job.pay_mode){
    case 'hourly_custom': return `時薪 ${job.hourly_rate.toLocaleString('zh-TW')} 元`;
    case 'hourly_legal': return `法定基本時薪 ${LEGAL_HOURLY} 元`;
    case 'monthly_custom': return `月薪換算時薪 ≈ ${job.hourly_rate.toFixed(1)} 元`;
    case 'monthly_legal': return `法定基本月薪換算 ≈ ${job.hourly_rate.toFixed(1)} 元`;
  }
}
function statusLabel(status){
  if(status === 'active') return '上班中';
  if(status === 'paused') return '暫停中';
  return '未上班';
}

// ------------------------------------------------------------------
// 讀取與存檔
// ------------------------------------------------------------------

function esc(s){ return String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`); }

function save(){
  try{
    localStorage.setItem(STORE_KEY, JSON.stringify({ jobs, recordsByJob, profilesByName }));
  }catch(e){ console.error(e); alert('這個瀏覽器不允許儲存，重新整理後資料會消失'); }
}

function readStore(){
  try{
    const d = JSON.parse(localStorage.getItem(STORE_KEY)) || {};
    jobs = d.jobs || [];
    recordsByJob = d.recordsByJob || {};
    profilesByName = d.profilesByName || {};
    knownNames = Object.keys(profilesByName);
  }catch(e){ console.error(e); }
}

function addRecord(job, ms){
  if(!recordsByJob[job.id]) recordsByJob[job.id] = [];
  recordsByJob[job.id].unshift({ record_date: job.today_date, ms, earned: earnedFromMs(job, ms) });
}

function init(){
  readStore();
  rolloverIfNeeded();
  loaded = true;
  els.loadingHint.style.display = 'none';
  els.jobList.style.display = 'flex';
  renderNameList();
  renderJobs();
}

// 同一個瀏覽器開兩個分頁時，跟著另一頁更新
window.addEventListener('storage', e => {
  if(e.key === STORE_KEY){ readStore(); renderNameList(); renderJobs(); }
});

// 換日：如果讀到的工作 today_date 不是今天，把還沒下班的部分自動存成一筆紀錄
function rolloverIfNeeded(){
  const today = todayStr();
  let changed = false;
  for(const job of jobs){
    if(job.today_date !== today){
      if(job.status !== 'off'){
        let ms = job.today_ms || 0;
        if(job.status === 'active' && job.session_start){
          ms += Date.now() - new Date(job.session_start).getTime();
        }
        if(ms > 0) addRecord(job, ms);
      }
      job.today_ms = 0;
      job.status = 'off';
      job.session_start = null;
      job.today_date = today;
      changed = true;
    }
  }
  if(changed) save();
}

// ------------------------------------------------------------------
// 新增 / 動作
// ------------------------------------------------------------------

els.showFormBtn.addEventListener('click', () => { els.jobForm.style.display = 'flex'; });
els.cancelFormBtn.addEventListener('click', () => { els.jobForm.style.display = 'none'; });

function applyProfileToForm(profile){
  document.querySelector(`input[name=payMode][value="${profile.pay_mode}"]`).checked = true;
  if(profile.pay_mode === 'hourly_custom'){
    document.getElementById('rateHourlyCustom').value = profile.raw_rate ?? '';
  } else if(profile.pay_mode === 'monthly_custom'){
    document.getElementById('rateMonthlyCustom').value = profile.raw_rate ?? '';
  }
  document.querySelector(`input[name=granularity][value="${profile.granularity}"]`).checked = true;
  els.fMaxHours.value = profile.daily_max_hours ?? '';
}

els.fName.addEventListener('input', () => {
  const name = els.fName.value.trim();
  const profile = profilesByName[name];
  if(profile){
    applyProfileToForm(profile);
    els.profileHint.textContent = `已帶入「${name}」上次的薪資設定，可以直接改`;
    els.profileHint.style.display = 'block';
  } else {
    els.profileHint.style.display = 'none';
  }
});

els.saveJobBtn.addEventListener('click', () => {
  const name = els.fName.value.trim() || '未命名工作';
  const payMode = document.querySelector('input[name=payMode]:checked').value;
  const granularity = document.querySelector('input[name=granularity]:checked').value;
  const maxHoursRaw = els.fMaxHours.value.trim();
  const dailyMaxHours = maxHoursRaw === '' ? null : Math.max(0, parseFloat(maxHoursRaw));

  let hourlyRate, rawRate = null;
  if(payMode === 'hourly_custom'){
    rawRate = parseFloat(document.getElementById('rateHourlyCustom').value) || 0;
    hourlyRate = rawRate;
  } else if(payMode === 'hourly_legal'){
    hourlyRate = LEGAL_HOURLY;
  } else if(payMode === 'monthly_custom'){
    rawRate = parseFloat(document.getElementById('rateMonthlyCustom').value) || 0;
    hourlyRate = rawRate / MONTHLY_DIVISOR;
  } else {
    hourlyRate = LEGAL_MONTHLY / MONTHLY_DIVISOR;
  }

  const job = {
    id: 'j' + Date.now().toString(36), name, pay_mode: payMode, hourly_rate: hourlyRate,
    raw_rate: rawRate, granularity, daily_max_hours: dailyMaxHours,
    status: 'off', today_ms: 0, session_start: null, today_date: todayStr()
  };
  jobs.push(job);
  recordsByJob[job.id] = [];

  profilesByName[name] = { name, pay_mode: payMode, raw_rate: rawRate, granularity, daily_max_hours: dailyMaxHours };
  if(!knownNames.includes(name)) knownNames.push(name);
  save();

  els.fName.value = '';
  document.getElementById('rateHourlyCustom').value = '';
  document.getElementById('rateMonthlyCustom').value = '';
  els.fMaxHours.value = '';
  els.profileHint.style.display = 'none';
  els.jobForm.style.display = 'none';
  renderNameList();
  renderJobs();
});

function renderNameList(){
  els.nameList.innerHTML = knownNames.map(n => `<option value="${esc(n)}">`).join('');
}

function startJob(job){
  job.session_start = new Date().toISOString();
  job.status = 'active';
}
function pauseJob(job){
  if(job.status === 'active' && job.session_start){
    job.today_ms = (job.today_ms || 0) + (Date.now() - new Date(job.session_start).getTime());
  }
  job.session_start = null;
  job.status = 'paused';
}
function clockOutJob(job){
  let ms = job.today_ms || 0;
  if(job.status === 'active' && job.session_start){
    ms += Date.now() - new Date(job.session_start).getTime();
  }
  if(ms > 0) addRecord(job, ms);
  job.today_ms = 0;
  job.session_start = null;
  job.status = 'off';
}
function removeJob(id){
  jobs = jobs.filter(j => j.id !== id);
  delete recordsByJob[id];
}

function handleAction(id, action){
  const job = jobs.find(j => j.id === id);
  if(!job) return;
  if(action === 'start') startJob(job);
  else if(action === 'pause') pauseJob(job);
  else if(action === 'stop') clockOutJob(job);
  else if(action === 'remove') removeJob(id);
  save();
  renderJobs();
}

// ------------------------------------------------------------------
// 畫面渲染
// ------------------------------------------------------------------

function renderJobs(){
  els.emptyHint.style.display = (jobs.length === 0 && loaded) ? 'block' : 'none';

  els.jobList.innerHTML = jobs.map(job => {
    const records = (recordsByJob[job.id] || []).filter(r => monthKey(r.record_date) === monthKey(todayStr()));
    const historyHtml = records.length
      ? `<details class="history"><summary>本月每日紀錄（${records.length}）</summary><ul>${
          records.map(r => `<li>${r.record_date}：${fmtTime(r.ms)}，賺 ${Number(r.earned).toFixed(2)} 元</li>`).join('')
        }</ul></details>`
      : '';

    return `
    <div class="job ${job.status}" data-id="${job.id}">
      <div class="job-top">
        <div>
          <div class="job-name">${esc(job.name)}</div>
          <div class="job-meta">${payModeLabel(job)} · ${job.granularity === 'minute' ? '按分鐘計' : '按秒精算'}${job.daily_max_hours ? ` · 上限 ${job.daily_max_hours} 小時/天` : ''}</div>
          <div class="job-meta" data-role="monthMeta">本月累計 0.00 元</div>
          <span class="job-status ${job.status}">${statusLabel(job.status)}</span>
          <span class="job-status" data-role="capBadge" style="display:none;background:#f3e0d9;color:var(--danger);">已達今日上限</span>
        </div>
        <div class="job-earn">
          <div class="amt" data-role="amt">0.00</div>
          <div class="time" data-role="time">00:00:00</div>
        </div>
      </div>
      <div class="job-actions">
        <button class="ghost" data-action="remove">刪除</button>
        ${job.status === 'off' ? `<button class="primary" data-action="start">開始上班</button>` : ''}
        ${job.status === 'active' ? `
          <button class="pause" data-action="pause">暫停</button>
          <button class="stop" data-action="stop">下班</button>
        ` : ''}
        ${job.status === 'paused' ? `
          <button class="primary" data-action="start">繼續上班</button>
          <button class="stop" data-action="stop">下班</button>
        ` : ''}
      </div>
      ${historyHtml}
    </div>`;
  }).join('');

  els.jobList.querySelectorAll('button[data-action]').forEach(btn => {
    btn.addEventListener('click', e => {
      const id = e.target.closest('.job').dataset.id;
      handleAction(id, e.target.dataset.action);
    });
  });
}

function tick(){
  if(!loaded){ requestAnimationFrame(tick); return; }

  const today = todayStr();
  if(jobs.some(j => j.today_date !== today)){
    rolloverIfNeeded();
    renderJobs();
  }

  let grandTotal = 0, activeCount = 0, pausedCount = 0;
  let monthTotal = 0, monthMs = 0;
  const thisMonth = monthKey(today);

  jobs.forEach(job => {
    const elapsedMs = (job.status === 'active' && job.session_start)
      ? (Date.now() - new Date(job.session_start).getTime()) : 0;
    const totalMs = (job.today_ms || 0) + elapsedMs;
    const earned = earnedFromMs(job, totalMs);
    grandTotal += earned;
    if(job.status === 'active') activeCount++;
    if(job.status === 'paused') pausedCount++;

    let jobMonthMs = Math.min(totalMs, capMs(job));
    let jobMonthEarned = earned;
    (recordsByJob[job.id] || []).forEach(r => {
      if(monthKey(r.record_date) === thisMonth){
        jobMonthMs += r.ms;
        jobMonthEarned += Number(r.earned);
      }
    });
    monthTotal += jobMonthEarned;
    monthMs += jobMonthMs;

    const row = els.jobList.querySelector(`.job[data-id="${job.id}"]`);
    if(row){
      row.querySelector('[data-role=amt]').textContent = earned.toFixed(2);
      row.querySelector('[data-role=time]').textContent = fmtTime(Math.min(totalMs, capMs(job)));
      const badge = row.querySelector('[data-role=capBadge]');
      if(badge) badge.style.display = (job.daily_max_hours && totalMs >= capMs(job)) ? 'inline-block' : 'none';
      const monthMetaEl = row.querySelector('[data-role=monthMeta]');
      if(monthMetaEl) monthMetaEl.textContent = `本月累計 ${jobMonthEarned.toFixed(2)} 元 · ${fmtTime(jobMonthMs)}`;
    }
  });

  const [d, c] = grandTotal.toFixed(2).split('.');
  els.totalDollar.textContent = Number(d).toLocaleString('zh-TW');
  els.totalCent.textContent = c;
  let subText = '尚未開始任何工作';
  if(jobs.length > 0){
    const parts = [];
    if(activeCount) parts.push(`${activeCount} 份上班中`);
    if(pausedCount) parts.push(`${pausedCount} 份暫停中`);
    subText = parts.length ? parts.join('、') : '今天目前沒有工作進行中';
  }
  els.totalSub.textContent = subText;
  els.todayDate.textContent = today;

  const [md, mc] = monthTotal.toFixed(2).split('.');
  els.monthDollar.textContent = Number(md).toLocaleString('zh-TW');
  els.monthCent.textContent = mc;
  els.monthSub.textContent = jobs.length
    ? `累計工時約 ${(monthMs/3600000).toFixed(1)} 小時（含今天進行中的部分）`
    : '還沒有任何工作';

  requestAnimationFrame(tick);
}

init();
requestAnimationFrame(tick);
