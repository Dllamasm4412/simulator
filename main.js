import {randomFormation, instantiateDefense, assignDefensiveBehaviors, simulateDefenseTick, planDefensiveTrajectories, resetDefenseConfig, setDefenseConfig, clearDefensiveMemory} from './defense.js';
import {listPlays, instantiatePlay, positionAlongRoute} from './plays.js';
import {createRenderer} from './renderer.js';
import {playSetHut, startBackgroundMusic, loadAudioAssets, playPassCall, stopBackgroundMusic, toggleMusic, setPassFile, setMusicFile, toggleSpotify, tryStartMusic} from './audio.js';
import {now, lerp} from './utils.js';

// ============================================
// RASPBERRY PI GPIO CONFIGURATION
// ============================================
const RASPBERRY_PI_MODE = true;  // Set to false for keyboard-only dev mode
const GPIO_SERVER_URL = 'http://localhost:5000/button-state';
const GPIO_POLL_INTERVAL = 50;  // Poll every 50ms

const canvas = document.getElementById('field');
const playSelect = document.getElementById('play-select');
const formationNameEl = document.getElementById('formation-name');
const startBtn = document.getElementById('start-play');
const resetBtn = document.getElementById('reset-play');
const lastResult = document.getElementById('last-result');
const timeToThrowEl = document.getElementById('time-to-throw');
const legendText = document.getElementById('legend-text');
const summaryStatsEl = document.getElementById('summary-stats');

// ============================================
// RESPONSIVE CANVAS SYSTEM
// ============================================
// This system makes the football field scale dynamically
// while maintaining aspect ratio and game coordinate system

function updateCanvasSize() {
  const fieldWrap = document.getElementById('field-wrap');
  const container = document.getElementById('field-container');
  
  if (!fieldWrap || !container) return;
  
  // Get available space in the container
  const containerRect = container.getBoundingClientRect();
  const wrapPadding = 16; // Account for field-wrap padding (reduced to make field wider)
  
  // Calculate maximum available dimensions
  const maxWidth = containerRect.width - wrapPadding;
  const maxHeight = containerRect.height - wrapPadding;
  
  // Football field aspect ratio (wider to show more side-to-side)
  const aspectRatio = 16 / 9;
  
  // Calculate optimal dimensions maintaining aspect ratio
  let optimalWidth = maxWidth;
  let optimalHeight = maxWidth / aspectRatio;
  
  // If height is too large, scale down based on height
  if (optimalHeight > maxHeight) {
    optimalHeight = maxHeight;
    optimalWidth = maxHeight * aspectRatio;
  }
  
  // Set minimum and maximum sizes for usability
  const minWidth = 560;
  // allow much wider canvases on large displays (e.g., 1920x1080)
  const maxWidthLimit = 1700;
  
  optimalWidth = Math.max(minWidth, Math.min(maxWidthLimit, optimalWidth));
  optimalHeight = optimalWidth / aspectRatio;
  
  // Update canvas dimensions
  canvas.width = optimalWidth;
  canvas.height = optimalHeight;
  canvas.style.width = optimalWidth + 'px';
  canvas.style.height = optimalHeight + 'px';
  
  return { width: optimalWidth, height: optimalHeight };
}

// Initialize canvas size
const initialSize = updateCanvasSize();

// Setup resize observer for responsive behavior
if (window.ResizeObserver) {
  const resizeObserver = new ResizeObserver(() => {
    const newSize = updateCanvasSize();
    if (newSize && (newSize.width !== canvas.width || newSize.height !== canvas.height)) {
      // Re-initialize game objects with new dimensions
      formation = randomFormation(); 
      formationNameEl.textContent = formation.name;
      defense = instantiateDefense(formation, canvas.width, canvas.height);
      offense = instantiatePlay(currentPlayName, canvas.width, canvas.height);
      assignDefensiveBehaviors(defense, offense.players);
      planDefensiveTrajectories(defense, offense.players, canvas.width, canvas.height, formation.name, null);
      renderer.renderPreSnap(offense, defense, formation.name);
    }
  });
  
  const fieldContainer = document.getElementById('field-container');
  if (fieldContainer) {
    resizeObserver.observe(fieldContainer);
  }
}

// Also handle window resize as fallback
window.addEventListener('resize', () => {
  setTimeout(updateCanvasSize, 100);
});

const renderer = createRenderer(canvas);

let formation = randomFormation(); formationNameEl.textContent = formation.name;
let defense = instantiateDefense(formation, canvas.width, canvas.height);
// expose refs for defense helper
try{ if(typeof window !== 'undefined'){ window.__defendersRef = defense; } }catch(e){}

// helper to show/hide receiver probability panel
function setReceiverPanelVisible(visible){ const panel = document.getElementById('receiver-panel'); if(!panel) return; panel.style.display = visible? 'block':'none'; }

// populate plays
listPlays().forEach(p=>{ const opt=document.createElement('option'); opt.value=p; opt.textContent=p; playSelect.appendChild(opt); });
let currentPlayName = playSelect.value || listPlays()[0];
let offense = instantiatePlay(currentPlayName, canvas.width, canvas.height);
try{ if(typeof window !== 'undefined'){ window.__offenseRef = offense; } }catch(e){}

assignDefensiveBehaviors(defense, offense.players);

// try load audio assets (non-blocking)
loadAudioAssets().then(()=>{ document.getElementById('audio-status').innerText = 'Audio: loaded'; }).catch(()=>{ document.getElementById('audio-status').innerText = 'Audio: not available'; });

// On load: try to show Spotify embed and auto-start background music. If autoplay is blocked,
// show a small overlay prompting the user to enable audio (this requires user interaction).
document.addEventListener('DOMContentLoaded', async ()=>{
  try{
    // show spotify embed immediately
  try{ toggleSpotify('https://open.spotify.com/playlist/0HfMEoW0TBvzD4HFxTTlaz?si=cANhZf8qRTqOEVtpChiKAQ'); document.getElementById('audio-status').innerText='Spotify: visible'; }catch(e){ console.warn('toggleSpotify failed',e); }
    // try to start bundled background music
    let started = false;
    try{ started = await tryStartMusic(); }catch(e){ started = false; }
    if(!started){
      // autoplay blocked — show small overlay prompting user action
      const overlay = document.createElement('div'); overlay.id='audio-overlay';
      overlay.style.position='fixed'; overlay.style.left='0'; overlay.style.top='0'; overlay.style.right='0'; overlay.style.bottom='0'; overlay.style.display='flex'; overlay.style.alignItems='center'; overlay.style.justifyContent='center'; overlay.style.background='rgba(0,0,0,0.4)'; overlay.style.zIndex=2000;
      const box = document.createElement('div'); box.style.background='#111'; box.style.color='#fff'; box.style.padding='20px'; box.style.borderRadius='8px'; box.style.boxShadow='0 6px 20px rgba(0,0,0,0.6)';
      box.innerHTML = `<div style="font-size:16px;margin-bottom:12px;">Audio está bloqueado por el navegador. Por favor, haz clic para activar la música.</div>`;
      const btn = document.createElement('button'); btn.textContent='Activar audio'; btn.className='btn-primary'; btn.style.padding='10px 16px'; btn.style.fontSize='14px';
      btn.addEventListener('click', ()=>{
  try{ toggleSpotify('https://open.spotify.com/playlist/0HfMEoW0TBvzD4HFxTTlaz?si=cANhZf8qRTqOEVtpChiKAQ'); }catch(e){}
        try{ startBackgroundMusic(); }catch(e){}
        document.body.removeChild(overlay);
      });
      box.appendChild(btn); overlay.appendChild(box); document.body.appendChild(overlay);
    }
  }catch(e){ console.warn('Autoplay/init audio error', e); }
});

// Spotify playlist control (embed)
try{
  const spotifyBtn = document.getElementById('toggle-spotify');
  if(spotifyBtn){ spotifyBtn.addEventListener('click', ()=>{ try{ const ok = toggleSpotify('https://open.spotify.com/playlist/0HfMEoW0TBvzD4HFxTTlaz?si=cANhZf8qRTqOEVtpChiKAQ'); document.getElementById('audio-status').innerText = ok? 'Spotify: visible' : 'Spotify: failed'; }catch(e){ console.warn('Spotify toggle failed',e); } }); }
}catch(e){}

// plan defensive trajectories for this play (auto-generated based on formation)
planDefensiveTrajectories(defense, offense.players, canvas.width, canvas.height, formation.name, null);

// pre-snap visualization
renderer.renderPreSnap(offense, defense, formation.name);
setReceiverPanelVisible(false);
renderReceiverStats(null, null);

// Initialize receiver button mapping for UI display
updateReceiverMapping();

// UI events
playSelect.addEventListener('change', ()=>{
  // prevent changing plays while a play is running
  if(running){
    // revert the UI selection to the current play
    playSelect.value = currentPlayName;
    return;
  }
  currentPlayName = playSelect.value;
  offense = instantiatePlay(currentPlayName, canvas.width, canvas.height);
  try{ if(typeof window !== 'undefined'){ window.__offenseRef = offense; } }catch(e){}
  assignDefensiveBehaviors(defense, offense.players);
  renderer.renderPreSnap(offense, defense, formation.name);
  updateReceiverMapping();
});

startBtn.addEventListener('click', ()=>startPlay());
resetBtn.addEventListener('click', ()=>reset({ clearStats: true }));
document.getElementById('rand-defense').addEventListener('click', ()=>{
  formation = randomFormation(); formationNameEl.textContent = formation.name;
  defense = instantiateDefense(formation, canvas.width, canvas.height);
  assignDefensiveBehaviors(defense, offense.players);
  planDefensiveTrajectories(defense, offense.players, canvas.width, canvas.height, formation.name, null);
  renderer.renderPreSnap(offense, defense, formation.name);
});
document.getElementById('reset-system').addEventListener('click', ()=>{
  resetSystem();
});
document.getElementById('toggle-music').addEventListener('click', ()=>{
  try{ const on = toggleMusic(); document.getElementById('audio-status').innerText = on? 'Music: playing':'Music: paused'; }catch(e){ document.getElementById('audio-status').innerText='Music: not available'; }
});

// audio upload handlers
const uploadPass = document.getElementById('upload-pass'); const uploadMusic = document.getElementById('upload-music');
if(uploadPass){ uploadPass.addEventListener('change',(ev)=>{ const f = ev.target.files[0]; if(f){ setPassFile(f); document.getElementById('audio-status').innerText='Pass call: loaded'; } }); }
if(uploadMusic){ uploadMusic.addEventListener('change',(ev)=>{ const f = ev.target.files[0]; if(f){ setMusicFile(f); document.getElementById('audio-status').innerText='Music: loaded'; } }); }

// Trajectory loading removed - planDefensiveTrajectories will auto-generate trajectories per formation

// ============================================
// RASPBERRY PI BUTTON MAPPING
// ============================================
let receiverButtonMapping = null; // Will map button colors to player objects

function getEligibleReceivers() {
  // Get receivers excluding QB and OL, prefer non-RB
  const allReceivers = offense.players.filter(p => p.role !== 'QB' && p.role !== 'OL');
  const nonRB = allReceivers.filter(p => p.id !== 'RB');
  
  // Use non-RB receivers if we have at least 3, otherwise include RB as fallback
  const eligible = nonRB.length >= 3 ? nonRB : allReceivers;
  
  // Sort left-to-right by x position
  eligible.sort((a, b) => a.x - b.x);
  
  // Return first 3
  return eligible.slice(0, 3);
}

function updateReceiverMapping() {
  const receivers = getEligibleReceivers();
  receiverButtonMapping = {
    blue: receivers[0] || null,
    yellow: receivers[1] || null,
    green: receivers[2] || null
  };
  
  // Update UI to show current mapping
  updateReceiverMappingUI();
}

function updateReceiverMappingUI() {
  const legendEl = document.getElementById('legend-text');
  if (!legendEl || !receiverButtonMapping) return;
  
  const blue = receiverButtonMapping.blue ? receiverButtonMapping.blue.id : 'N/A';
  const yellow = receiverButtonMapping.yellow ? receiverButtonMapping.yellow.id : 'N/A';
  const green = receiverButtonMapping.green ? receiverButtonMapping.green.id : 'N/A';
  
  legendEl.innerHTML = `
    <div style="margin-bottom: 8px;"><strong>🎮 Raspberry Pi Controls:</strong></div>
    <div>🔴 Red Button = Start Play</div>
    <div>🔵 Blue Button = ${blue}</div>
    <div>🟡 Yellow Button = ${yellow}</div>
    <div>🟢 Green Button = ${green}</div>
  `;
}

// GPIO Button Polling
if (RASPBERRY_PI_MODE) {
  setInterval(async () => {
    try {
      const response = await fetch(GPIO_SERVER_URL);
      const data = await response.json();
      
      if (data.events && data.events.length > 0) {
        for (const event of data.events) {
          // Red button starts play
          if (event.red === true && !running) {
            startPlay();
            console.log('Play started via Red button');
          }
          
          // Blue, Yellow, Green throw to receivers (only during running play)
          if (running && !throwTime) {
            if (event.blue === true && receiverButtonMapping?.blue) {
              doThrowToPlayer(receiverButtonMapping.blue);
              console.log(`Threw to ${receiverButtonMapping.blue.id} via Blue button`);
            } else if (event.yellow === true && receiverButtonMapping?.yellow) {
              doThrowToPlayer(receiverButtonMapping.yellow);
              console.log(`Threw to ${receiverButtonMapping.yellow.id} via Yellow button`);
            } else if (event.green === true && receiverButtonMapping?.green) {
              doThrowToPlayer(receiverButtonMapping.green);
              console.log(`Threw to ${receiverButtonMapping.green.id} via Green button`);
            }
          }
        }
      }
    } catch (err) {
      // Silently ignore polling errors (server may not be running in dev mode)
    }
  }, GPIO_POLL_INTERVAL);
}

// Keyboard fallback (only Space key for dev mode)
window.addEventListener('keydown', (e)=>{ 
  if(e.code==='Space'){ 
    e.preventDefault(); 
    if (!RASPBERRY_PI_MODE || !running) {
      // Allow Space in dev mode, or to start play even in Pi mode
      startPlay(); 
    }
  } 
});

// click to choose receiver
let selectedReceiver = null;
canvas.addEventListener('click',(ev)=>{
  const rect=canvas.getBoundingClientRect(); const x=ev.clientX-rect.left, y=ev.clientY-rect.top;
  // find nearest offense player (excluding QB)
  let best=null; offense.players.forEach(p=>{ if(p.role!=='QB'){ const d = Math.hypot(p.x-x,p.y-y); if(!best||d<best.d){best={p,d}} }});
  if(best && best.d<40){ selectedReceiver = best.p.id; }
});

// Keyboard throw shortcuts DISABLED for Raspberry Pi mode
// (kept commented for reference in case dev mode is needed)
/*
window.addEventListener('keydown',(e)=>{
  if(e.code==='Space') return;
  if(!running) return;
  const key = e.key.toLowerCase();
  const roleMap = { 'a':'A', 't':'T', 'h':'H', 'g':'H', 'r':'RB', 's':'S' };
  if(roleMap[key]){
    const targetId = roleMap[key];
    const player = offense.players.find(p=>p.id.toUpperCase()===targetId.toUpperCase());
    if(player) doThrowToPlayer(player);
    return;
  }
  if(['d','f'].includes(key)){
    const receivers = offense.players.filter(p=>p.role!=='QB' && p.role!=='OL');
    receivers.sort((a,b)=>a.x-b.x);
    const idxMap = { 'd':1, 'f':2 };
    const idx = idxMap[key];
    if(receivers[idx]) doThrowToPlayer(receivers[idx]);
  }
});
*/

function doThrowToPlayer(player){
  if(!player) return;
  if(!running) return;
  if(throwTime) return; // already thrown this play
  selectedReceiver = player.id;
  throwTime = now() - startTime;
  const res = evaluateThrow(selectedReceiver, throwTime);
  lastResult.textContent = res.best ? `Best choice: ${selectedReceiver}` : `Not optimal: ${selectedReceiver}`;
  timeToThrowEl.textContent = `Time to throw: ${Math.round(throwTime)} ms`;
  renderReceiverStats(selectedReceiver, res);
  // launch ball from QB to receiver
  const qb = offense.players.find(p=>p.role==='QB');
  const rec = player;
  if(qb && rec){ ball.active=true; ball.x=qb.x; ball.y=qb.y; ball.tx=rec.x; ball.ty=rec.y; ball.progress=0; }
  // persist stat with computed result
  const chosenObj = res.scores.find(s=>s.id===selectedReceiver);
  let result='incomplete';
  if(chosenObj){ if(chosenObj.completionProb >= 0.5) result='complete'; else if(chosenObj.interceptionProb > 0.12) result='interception'; }
  saveStat({time:Math.round(throwTime), chosen:selectedReceiver, best:res.best, timestamp:Date.now(), result});
  // ensure receiver panel is visible so user sees stats
  setReceiverPanelVisible(true);
  }

// Stats persistence
const STATS_KEY = 'madden_qb_stats_v1';
function loadStats(){ try{ const raw = localStorage.getItem(STATS_KEY); return raw?JSON.parse(raw):[] }catch(e){return[]} }
function saveStat(entry){ const all = loadStats(); all.push(entry); localStorage.setItem(STATS_KEY, JSON.stringify(all)); renderStatsSummary(); }
function renderStatsSummary(){ const arr = loadStats(); const total = arr.length; const bestCount = arr.filter(a=>a.best).length; const completions = arr.filter(a=>a.result==='complete').length; const interceptions = arr.filter(a=>a.result==='interception').length; const avg = total? Math.round(arr.reduce((s,x)=>s+x.time,0)/total):0; const completionRate = total? Math.round((completions/total)*100):0; lastResult.innerText = `Plays: ${total} | Mejor: ${bestCount} | AvgThrow: ${avg} ms`; if(summaryStatsEl) summaryStatsEl.innerText = `Plays: ${total} | Completions: ${completions} | Avg decision: ${avg} ms | Completion rate: ${completionRate}% | Interceptions: ${interceptions}`; }

// NEW: Reset entire system function
function resetSystem() {
  // 1. Clear all statistics
  localStorage.removeItem(STATS_KEY);
  
  // 2. Clear all defensive memory and reset configuration
  clearDefensiveMemory();
  resetDefenseConfig();
  
  // 3. Reset formations and defense
  formation = randomFormation(); 
  formationNameEl.textContent = formation.name;
  defense = instantiateDefense(formation, canvas.width, canvas.height);
  
  // 4. Reset offense
  offense = instantiatePlay(currentPlayName, canvas.width, canvas.height);
  
  // 5. Re-establish references
  try{ 
    if(typeof window !== 'undefined'){ 
      window.__defendersRef = defense; 
      window.__offenseRef = offense;
    } 
  }catch(e){}
  
  // 6. Re-assign behaviors and trajectories
  assignDefensiveBehaviors(defense, offense.players);
  planDefensiveTrajectories(defense, offense.players, canvas.width, canvas.height, formation.name, null);
  
  // 7. Reset UI
  reset({ clearStats: false }); // Don't clear stats again since we already did
  renderer.renderPreSnap(offense, defense, formation.name);
  setReceiverPanelVisible(false);
  renderReceiverStats(null, null);
  renderStatsSummary();
  
  // 8. Re-apply improved defensive settings
  setDefenseConfig({
    zoneRadiusBase: 80,
    zoneSafetyRadius: 140,
    zoneReactionSpeed: 0.20,
    zoneDepthAdjustment: 0.8,
    zoneLateralDrift: 0.4,
    leftDlSpeedMultiplier: 0.75
  });
  
  // Visual feedback
  document.getElementById('audio-status').innerText = 'System reset complete';
  setTimeout(() => {
    document.getElementById('audio-status').innerText = 'Audio: loaded';
  }, 2000);
}

renderStatsSummary();

// simulate play
let running=false; let startTime=0; let throwTime=0; let progressMap={}; let simT=0;
let ball = {active:false,x:0,y:0,tx:0,ty:0,rot:0,progress:0};
function startPlay(){
  if(running) return;
  // guard: perform initialization atomically and ensure we revert running/UI on error
  running = true; // tentatively mark running to prevent re-entrancy
  try{
    simT = 0; startTime = now(); throwTime = 0; selectedReceiver = null; progressMap = {};
    
    // Initialize receiver-to-button mapping at play start
    updateReceiverMapping();
    
    // expose play start time and simT for other modules to read
    try{ if(typeof window !== 'undefined'){ window.__playStartTime = startTime; window.__simT = simT; } }catch(e){}
    // audio: call and music
      try{ playPassCall(); }catch(e){ playSetHut(); }
      startBackgroundMusic();
      // move QB slightly lower on Y axis to create a deeper pocket
      try{
        const qb = offense.players.find(p=>p.role==='QB');
        if(qb){ qb.y += 28; }
      }catch(e){ /* ignore */ }
      // ensure OL->DL mapping exists so DL know their assigned OL immediately
      try{ if(typeof window !== 'undefined' && window.__ensureOlToDl === 'function'){ window.__ensureOlToDl(); } }catch(e){ /* ignore */ }
      // mark DL that must stop at start (those aligned to LT, LG, C, RG, RT)
      try{
        const stopRoles = ['LT','LG','C','RG','RT','RT'];
        const stopping = new Set();
        if(typeof window !== 'undefined' && window.__olToDl){
          stopRoles.forEach(role => {
            const ol = offense.players.find(p=>p.role===role);
            if(ol){ const dlId = window.__olToDl.get(ol.id); if(dlId) stopping.add(dlId); }
          });
        }
        if(typeof window !== 'undefined') window.__stoppingDLs = stopping;
      }catch(e){}
    // prevent changing the play while the play is active
    if(playSelect) playSelect.disabled = true;
    const randBtn = document.getElementById('rand-defense'); if(randBtn) randBtn.disabled = true;
    // re-plan defensive trajectories for this play and reset progress
    planDefensiveTrajectories(defense, offense.players, canvas.width, canvas.height, formation.name, null);
    defense.forEach(d=>{ d.trajProgress = 0; });
    // reset ball
    ball.active=false; ball.progress=0;
    // hide receiver probabilities during play
    setReceiverPanelVisible(false);
  }catch(err){
    // if an error occurs during start, ensure the UI/flags are restored so user can retry
    console.error('Error starting play:', err);
    running = false;
    if(playSelect) playSelect.disabled = false;
    const randBtn = document.getElementById('rand-defense'); if(randBtn) randBtn.disabled = false;
    console.warn('Start play failed but UI restored; check console for details.');
  }
}

let _resetTimer = null; let _resetScheduled = false;
function reset(opts = { clearStats: true }){
  const { clearStats } = opts;
  if(_resetTimer){ clearTimeout(_resetTimer); _resetTimer = null; }
  _resetScheduled = false;
  formation = randomFormation(); formationNameEl.textContent = formation.name; defense = instantiateDefense(formation, canvas.width, canvas.height);
  offense = instantiatePlay(currentPlayName, canvas.width, canvas.height);
  assignDefensiveBehaviors(defense, offense.players);
  running=false; selectedReceiver=null; progressMap={};
  renderer.renderPreSnap(offense, defense, formation.name);
  // re-enable play selection after play ends/reset
  if(playSelect) playSelect.disabled = false;
  const randBtn = document.getElementById('rand-defense'); if(randBtn) randBtn.disabled = false;
  if(clearStats){ lastResult.textContent='--'; timeToThrowEl.textContent='Time to throw: -- ms'; setReceiverPanelVisible(false); }
  // if not clearing stats, keep lastResult/time visible so user can review until next start
}

function evaluateThrow(chosenId, timeMs){
  // compute per-receiver score combining separation, estimated route speed and pressure
  const receivers = offense.players.filter(p=>p.id!=='QB' && p.id!=='RB' && p.role!=='OL');
  const scores = receivers.map(r=>{
    const sep = Math.min(...defense.map(d=>Math.hypot(d.x-r.x,d.y-r.y)));
    // estimated receiver speed: vertical routes considered faster -> use route end y delta
    const routeLen = r.route? r.route.length:1;
    const verticalFactor = r.route? Math.abs(r.route[r.route.length-1].y - r.route[0].y) : 0;
    const estSpeed = Math.min(1, 0.5 + (verticalFactor/200));
    // pressure: number of defenders near pocket (within 120 px of QB)
    const qb = offense.players.find(p=>p.role==='QB');
    const pressure = defense.filter(d=>Math.hypot(d.x-qb.x,d.y-qb.y) < 120).length / Math.max(1, defense.length);
    // combine into score: 0.6*sep_norm + 0.25*estSpeed - 0.15*pressure
    const sepNorm = Math.min(1, Math.max(0, (sep-40)/200));
    const sc = 0.6*sepNorm + 0.25*estSpeed - 0.15*pressure;
    const score = Math.min(1, Math.max(0, sc));
    // derive outcome probabilities heuristically
    const completionProb = Math.min(1, Math.max(0, 0.55*score + 0.25*(1-pressure) + 0.2*estSpeed));
    let interceptionProb = Math.min(1, Math.max(0, 0.06*(1-score) + 0.08*pressure + (sep<30?0.05:0)));
    // ensure totals <=1
    let incompletionProb = Math.max(0, 1 - completionProb - interceptionProb);
    if(incompletionProb < 0){ incompletionProb = 0; interceptionProb = Math.max(0, 1 - completionProb); }
    // scenario textual hint
    let scenario = '';
    if(interceptionProb > 0.12) scenario = 'High interception risk';
    else if(completionProb > 0.65) scenario = 'High completion probability';
    else if(completionProb > 0.45) scenario = 'Contested pass / possible incomplete';
    else scenario = 'High incompletion probability';
    return {id:r.id,score, sep, estSpeed, pressure, completionProb, interceptionProb, incompletionProb, scenario};
  });
  scores.sort((a,b)=>b.score-a.score);
  const bestId = scores.length? scores[0].id: null;
  const chosen = scores.find(s=>s.id===chosenId);
  const best = chosenId && bestId===chosenId;
  return {best, chosenScore: chosen?chosen.score:0, scores, bestId};
}

function renderReceiverStats(selectedId, evalResult){
  const ul = document.getElementById('receiver-list'); ul.innerHTML='';
  const engBlock = document.getElementById('probabilities-english');
  engBlock.innerText = 'Probabilities (after throw): --';
  const list = evalResult ? evalResult.scores : offense.players.filter(p=>p.role!=='QB'&&p.role!=='HB'&&p.role!=='OL').map(p=>({id:p.id,score:0}));
  list.forEach(it=>{
    const li = document.createElement('li');
    const isBest = evalResult && evalResult.bestId===it.id;
    const pct = evalResult ? Math.round((it.score||0)*100) : 0;
    // main line with percentage and best marker
    li.innerHTML = `<strong>${it.id}:</strong> ${pct}% ${isBest? '<em>(best)</em>':''} ${selectedId===it.id? ' &larr; selected':''}`;
    // add scenario description if available
    if(it.scenario){ const p = document.createElement('div'); p.style.fontSize='12px'; p.style.color='#ddd'; p.textContent = `${it.scenario} — Prob: Complete:${Math.round((it.completionProb||0)*100)}% Int:${Math.round((it.interceptionProb||0)*100)}% Inc:${Math.round((it.incompletionProb||0)*100)}%`; li.appendChild(p); }
    ul.appendChild(li);
  });
  // also populate English summary block if evalResult provided
  if(evalResult && engBlock){
    const lines = evalResult.scores.map(s=> `${s.id}: Completion ${Math.round(s.completionProb*100)}% | Interception ${Math.round(s.interceptionProb*100)}% | Incompletion ${Math.round(s.incompletionProb*100)}%`);
    engBlock.innerText = 'Probabilities (after throw):\n' + lines.join('\n');
  }
}

// animation loop
let last = performance.now();
function loop(ts){
  const dt = ts - last; last = ts;
  if(running){
    simT += dt;
    try{ if(typeof window !== 'undefined') window.__simT = simT; }catch(e){}
  // advance routes over ~2.6s (slower)
  offense.players.forEach(p=>{
    if(!p.route) return;
    // check if this route was clipped at the edge and needs a hold
    const globalT = Math.min(1, (simT/2600));
    // default behavior: progress tracks globalT
    let t = globalT;
    if(p.routeStopAtEdge){
      // if player has already reached the end (t>=1) and a hold hasn't started, start it
      if(globalT >= 1){
        if(p._routeHoldStart == null){ p._routeHoldStart = simT; }
        const held = (simT - (p._routeHoldStart || 0));
        if(held < (p.routeHoldMs || 800)){
          // keep receiver stopped at the end (progress locked at 1)
          t = 1;
          // also ensure routeProgressSpeed remains zero to indicate stopped state
          p.routeProgressSpeed = 0;
        } else {
          // hold expired: keep at end and remain stopped
          t = 1; p.routeProgressSpeed = 0;
        }
      } else {
        // not yet reached end; progress normally but don't advance routeProgressSpeed (visual speed used elsewhere)
        t = globalT;
      }
    }
    progressMap[p.id] = t;
  });
    // move defenders
    simulateDefenseTick(defense, offense.players, simT, dt);

    // if user clicked to select receiver while running, mark throwTime
    if(selectedReceiver && !throwTime){
      throwTime = now() - startTime; const res = evaluateThrow(selectedReceiver, throwTime);
      lastResult.textContent = res.best ? `Best choice: ${selectedReceiver}` : `Not ideal: ${selectedReceiver}`;
      timeToThrowEl.textContent = `Time to throw: ${Math.round(throwTime)} ms`;
      renderReceiverStats(selectedReceiver, res);
      // launch ball from QB to receiver
      const qb = offense.players.find(p=>p.role==='QB'); const rec = offense.players.find(p=>p.id===selectedReceiver);
      if(qb && rec){ ball.active=true; ball.x=qb.x; ball.y=qb.y; ball.tx=rec.x; ball.ty=rec.y; ball.progress=0; }
  // persist stat with computed result
  const chosenObj2 = res.scores.find(s=>s.id===selectedReceiver);
  let result2='incomplete';
  if(chosenObj2){ if(chosenObj2.completionProb >= 0.5) result2='complete'; else if(chosenObj2.interceptionProb > 0.12) result2='interception'; }
  saveStat({time:Math.round(throwTime), chosen:selectedReceiver, best:res.best, timestamp:Date.now(), result: result2});
    }

    // advance ball animation
    if(ball.active){
      ball.progress = Math.min(1, ball.progress + dt/300);
      ball.x = lerp(ball.x, ball.tx, ball.progress);
      ball.y = lerp(ball.y, ball.ty, ball.progress);
      ball.rot += 0.25;
      if(ball.progress>=1){
        ball.active=false;
  if(!_resetScheduled){ _resetScheduled = true; _resetTimer = setTimeout(()=>{ reset({ clearStats: false }); }, 750); }
      }
    }

    renderer.renderPlay(offense, defense, progressMap, selectedReceiver, formation.name, ball);

  // only update/display probabilities when idle or after throw; avoid live updates while the play is running
  if(!running){ const liveEval = evaluateThrow(null, 0); renderReceiverStats(selectedReceiver, liveEval); }

  // stop after 3.0s
  if(simT>3000 && running){ running=false; if(!_resetScheduled){ _resetScheduled = true; _resetTimer = setTimeout(()=>{ reset({ clearStats: false }); }, 750); } }
  } else {
    // idle
  }
  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);

// initial
reset({ clearStats: true });

// Apply improved defensive settings automatically on load
setDefenseConfig({
  zoneRadiusBase: 80,
  zoneSafetyRadius: 140,
  zoneReactionSpeed: 0.20,
  zoneDepthAdjustment: 0.8,
  zoneLateralDrift: 0.4,
  leftDlSpeedMultiplier: 0.75
});

// Enhanced UI Functions
function toggleSection(sectionId) {
  const section = document.getElementById(sectionId);
  const parent = section.closest('.collapsible');
  if (parent) {
    parent.classList.toggle('expanded');
  }
}

// Auto-expand sections on page load
document.addEventListener('DOMContentLoaded', () => {
  // Add smooth transitions
  document.body.classList.add('fade-in');
  
  // Initialize collapsible sections
  const collapsibleSections = document.querySelectorAll('.collapsible');
  collapsibleSections.forEach(section => {
    const header = section.querySelector('h4');
    if (header) {
      header.addEventListener('click', () => {
        section.classList.toggle('expanded');
      });
    }
  });
  
  // Add keyboard shortcuts info to footer
  setTimeout(() => {
    document.getElementById('legend-text').innerHTML = 
      '🎮 <strong>Quick Keys:</strong> SPACE (Start) • A/S/D/F (Select Receiver) • Click field to select receiver manually';
  }, 1000);
});

// Expose toggle function globally
window.toggleSection = toggleSection;
