import {positionAlongRoute} from './plays.js';
import {distance, lerp} from './utils.js';

export function createRenderer(canvas){
  const ctx = canvas.getContext('2d');
  const W = canvas.width; const H = canvas.height;
  
  // Remove any existing defense settings panel (user requested removal)
  try{ if(typeof document !== 'undefined'){ const existing = document.getElementById('def-config-panel'); if(existing) existing.remove(); } }catch(e){ }

  // defense configuration defaults (UI disabled per user request)
  window.defenseConfig = window.defenseConfig || { followPoint: 'follow', baseSmooth: 1.0, variability: 0.18, backpedal:18, rushStepY:3.0, rushStepX:0.12, zonePull:0.55, rushSpeed:0.02, rushSpeedPx:3.2, verticalBias:2.8, minBlockFactor:0.6 };
  // UI disabled by user request
  function ensureConfigUI(){ return; }
  try{ ensureConfigUI(); }catch(e){ /* ignore */ }

  function drawField(){
    // draw a centered field rectangle so yard lines always fill the playable area
    ctx.clearRect(0,0,W,H);
    // outer background
    ctx.fillStyle = '#0f0f0f'; ctx.fillRect(0,0,W,H);
    // field rectangle with padding that scales with canvas
    const padX = Math.max(24, Math.round(W * 0.06));
    const padY = Math.max(24, Math.round(H * 0.06));
    const fieldX = padX; const fieldY = padY;
    const fieldW = Math.max(200, W - padX*2);
    const fieldH = Math.max(120, H - padY*2);

    // field green
    ctx.fillStyle = '#167232'; ctx.fillRect(fieldX, fieldY, fieldW, fieldH);
    // field border
    ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = Math.max(4, Math.round(Math.min(W,H)*0.006));
    ctx.strokeRect(fieldX, fieldY, fieldW, fieldH);

    // endzones (top and bottom) with text COLORADO
    const endzoneH = Math.max(28, Math.round(fieldH * 0.08));
    ctx.fillStyle = '#14501a'; ctx.fillRect(fieldX, fieldY, fieldW, endzoneH); // top
    ctx.fillRect(fieldX, fieldY + fieldH - endzoneH, fieldW, endzoneH); // bottom
  // endzone text with buffalo emoji and a more aesthetic serif font
  const textSize = Math.max(18, Math.round(endzoneH*0.6));
  // use a bold serif for a more classic athletic look; emoji will use fallback emoji font
  ctx.fillStyle = '#ffd200'; ctx.textAlign='center'; ctx.textBaseline='middle';
  ctx.font = `700 ${textSize}px "Georgia", "Times New Roman", serif`;
  // add subtle shadow for contrast
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 2;
  ctx.fillText('COLORADO 🦬', fieldX + fieldW/2, fieldY + endzoneH/2);
  ctx.fillText('COLORADO 🦬', fieldX + fieldW/2, fieldY + fieldH - endzoneH/2);
  ctx.restore();

    // draw horizontal yard lines inside field rect
    ctx.strokeStyle='rgba(255,255,255,0.12)'; ctx.lineWidth = Math.max(1, Math.round(Math.min(W,H)*0.0025));
    const rows = 10;
    for(let i=0;i<=rows;i++){
      const y = fieldY + i*(fieldH/rows);
      ctx.beginPath(); ctx.moveTo(fieldX + 10, y); ctx.lineTo(fieldX + fieldW - 10, y); ctx.stroke();
    }
    // faint dashed hash marks scaled to field width
    ctx.strokeStyle='rgba(255,255,255,0.06)'; ctx.lineWidth=1;
    const hashStep = Math.max(20, Math.round(fieldW / 30));
    for(let i=1;i<rows;i++){
      const y = fieldY + i*(fieldH/rows);
      for(let x=fieldX + 12; x<=fieldX + fieldW - 12; x+=hashStep){ ctx.beginPath(); ctx.moveTo(x,y-2); ctx.lineTo(x,y+2); ctx.stroke(); }
    }
  }

  function drawZone(d){
    // draw a translucent ellipse for zone defenders (CB, S, LB)
    ctx.save();
  let rx = 70, ry = 40; let color = 'rgba(0,102,204,0.18)';
  if(d.role==='S'){ rx=120; ry=60; color='rgba(0,0,160,0.18)'; }
  if(d.role==='LB'){ rx=90; ry=50; color='rgba(200,120,0,0.12)'; }
    ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(d.home.x, d.home.y, rx, ry, 0, 0, Math.PI*2); ctx.fill();
    ctx.restore();
  }

  // draw zone at a given position (visual only)
  function drawZoneAt(d, x, y){
    ctx.save();
    let rx = 70, ry = 40; let color = 'rgba(0,102,204,0.18)';
    if(d.role==='S'){ rx=120; ry=60; color='rgba(0,0,160,0.18)'; }
    if(d.role==='LB'){ rx=90; ry=50; color='rgba(200,120,0,0.12)'; }
    ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI*2); ctx.fill();
    ctx.restore();
  }

  function drawPlayer(p,selected=false){
    ctx.save();
    // color by role for clearer visuals similar to image
    let bg = p.color || '#ffffff'; let textColor='#000';
  if(p.role==='CB' || p.role==='DB' || p.role==='S') { bg='#ffd23a'; textColor='#000'; }
  if(p.role==='DL' || p.role==='DE' || p.role==='DT') { bg='#8b0000'; textColor='#fff'; }
  if(p.role==='LB') { bg='#ffb347'; textColor='#000'; }
  if(p.role==='OL') { bg='#f0f0f0'; textColor='#000'; }
    if(p.role==='QB') { bg='#ffffff'; textColor='#000'; }
    if(p.role==='HB' || p.id==='RB') { bg='#9effa1'; textColor='#000'; }
    // draw rectangular badge
  const w = 40, h = 22;
    ctx.fillStyle = selected? '#ffea00' : bg;
    ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 2;
  if(ctx.roundRect){ ctx.beginPath(); ctx.roundRect(p.x - w/2, p.y - h/2, w, h, 6); }
  else { ctx.beginPath(); const r=6; const x=p.x - w/2, y=p.y - h/2; ctx.moveTo(x+r,y); ctx.arcTo(x+w,y,x+w,y+h,r); ctx.arcTo(x+w,y+h,x,y+h,r); ctx.arcTo(x,y+h,x,y,r); ctx.arcTo(x,y,x+w,y,r); ctx.closePath(); }
    ctx.fill(); ctx.stroke();
    // role or id label
  ctx.fillStyle = textColor; ctx.font='13px "Helvetica Neue", Arial, sans-serif'; ctx.textAlign='center'; ctx.textBaseline='middle';
    // show role abbreviation for defenders, id for receivers/QB
    const label = (p.role && (p.role==='DL' || p.role==='DE' || p.role==='DT' || p.role==='LB' || p.role==='CB' || p.role==='S')) ? p.role : p.id;
    ctx.fillText(label, p.x, p.y);
    ctx.restore();
  }

  // draw a player at a visual x/y (does not mutate player state)
  function drawPlayerAt(p, x, y, selected=false){
    const sx = p.x, sy = p.y;
    p.x = x; p.y = y;
    drawPlayer(p, selected);
    p.x = sx; p.y = sy;
  }

  // compute visual positions for defenders relative to the offensive alignment
  function computeDefenseVisualPositions(defense, offense, formationName){
    const positions = new Map();
    // find OL center using offense players (C or OL roles)
    const olPlayers = (offense && offense.players) ? offense.players.filter(p=>p.role==='OL' || p.role==='OL' || /C|LG|RG|LT|RT|OT/i.test(p.id)) : [];
    const olCenterX = olPlayers.length ? Math.round(olPlayers.reduce((s,p)=>s+p.x,0)/olPlayers.length) : Math.round(W/2);
    const olY = olPlayers.length ? Math.round(olPlayers.reduce((s,p)=>s+p.y,0)/olPlayers.length) : Math.round(H*0.48);
  // ordered list of OL for lining up DL
  const olOrder = (offense && offense.players)? offense.players.filter(p=>p.role==='OL' || /LT|LG|C|RG|RT/.test(p.id)).slice().sort((a,b)=>a.x-b.x) : [];
    // categorize defenders
    const dls = defense.filter(d=>/(DE|DT|DL)/i.test(d.role));
    const lbs = defense.filter(d=>/LB/i.test(d.role));
    const cbs = defense.filter(d=>/CB/i.test(d.role));
    const safeties = defense.filter(d=>/(FS|SS|S)/i.test(d.role));
    const isNickel = (formationName||'').toLowerCase().includes('nickel');
    if(isNickel){
      // explicit Nickel (4-2-5) alignment: 4 DL, 2 LB, 5 DB (2 CB, NB, SS, FS)
      // place DL over OL similar to before
      if(olOrder.length>=dls.length){ dls.forEach((d,i)=> positions.set(d.id, {x: Math.round(olOrder[Math.min(i, olOrder.length-1)].x), y: Math.round(olY - 28)})); }
      else { const dlSpacing = 54; const dlStart = olCenterX - ((dls.length-1)/2)*dlSpacing; dls.forEach((d,i)=> positions.set(d.id, {x: Math.round(dlStart + i*dlSpacing), y: Math.round(olY - 42)})); }
      // linebackers: MLB and WLB - pick two and place in interior gaps
      const lbXs = [];
      if(olPlayers.length>1){ for(let i=0;i<olPlayers.length-1;i++) lbXs.push(Math.round((olPlayers[i].x + olPlayers[i+1].x)/2)); }
      if(lbXs.length>=2){ lbs.forEach((d,i)=> positions.set(d.id, {x: lbXs[i], y: Math.round(olY - 64)})); }
      else { const lbSpacing = 110; const lbStart = olCenterX - ((lbs.length-1)/2)*lbSpacing; lbs.forEach((d,i)=> positions.set(d.id, {x: Math.round(lbStart + i*lbSpacing), y: Math.round(olY - 64)})); }
      // DBs: assign outside CBs to outer receivers, NB to slot (S), safeties deeper inside
      const receivers = (offense && offense.players) ? offense.players.filter(p=>/WR|TE|HB|RB|WR1|WR2|WR3/i.test(p.role) || /^[AHTS]$/.test(p.id)) : [];
      const sortedRec = receivers.slice().sort((a,b)=>a.x-b.x);
      // find outermost WRs for CBs
      const leftWR = sortedRec[0] || null; const rightWR = sortedRec[sortedRec.length-1] || null;
      if(cbs.length>=1 && leftWR) positions.set(cbs[0].id, {x: Math.round(leftWR.x), y: Math.round(olY - 72), assignedReceiverId: leftWR.id});
      if(cbs.length>=2 && rightWR) positions.set(cbs[1].id, {x: Math.round(rightWR.x), y: Math.round(olY - 72), assignedReceiverId: rightWR.id});
      // find slot receiver (S) for Nickelback
      const slot = (offense && offense.players)? offense.players.find(p=>p.id==='S') : null;
      const nb = defense.find(d=>/NB|nickel/i.test(d.role)) || defense.find(d=>/CB/i.test(d.role) && !positions.has(d.id));
      if(nb){ if(slot) positions.set(nb.id, {x: Math.round(slot.x), y: Math.round(olY - 72), assignedReceiverId: slot.id}); else { const mid = sortedRec[Math.floor(sortedRec.length/2)] || null; if(mid) positions.set(nb.id, {x: Math.round(mid.x), y: Math.round(olY - 72), assignedReceiverId: mid.id}); }}
      // safeties: FS deep middle, SS shallower
      const fs = safeties.find(s=>/FS/i.test(s.role)) || safeties[0];
      const ss = safeties.find(s=>/SS/i.test(s.role)) || safeties[1] || safeties[0];
      if(fs) positions.set(fs.id, {x: olCenterX, y: Math.round(olY - 160)});
      if(ss) positions.set(ss.id, {x: Math.round(olCenterX + 120), y: Math.round(olY - 120)});
      // any remaining defenders fallback
      defense.forEach(d=>{ if(!positions.has(d.id)) positions.set(d.id, {x: Math.round(olCenterX + (Math.random()-0.5)*200), y: Math.round(olY - 20)}); });
      return positions;
    }
  // DL: place each DL above the corresponding OL (LT LG C RG RT) and TE if present
    const dlCount = dls.length;
    if(olOrder.length>=dlCount){
      dls.forEach((d,i)=> positions.set(d.id, {x: Math.round(olOrder[Math.min(i, olOrder.length-1)].x), y: Math.round(olY - 28)}));
    } else {
      const dlSpacing = 54; const dlStart = olCenterX - ((dlCount-1)/2)*dlSpacing;
      dls.forEach((d,i)=> positions.set(d.id, {x: Math.round(dlStart + i*dlSpacing), y: Math.round(olY - 42)}));
    }
    // LBs: align to gaps between OL when possible, otherwise spread behind DL
    const lbCount = lbs.length;
    const gapXs = [];
    if(olPlayers.length>1){
      for(let i=0;i<olPlayers.length-1;i++){ gapXs.push(Math.round((olPlayers[i].x + olPlayers[i+1].x)/2)); }
    }
    if(gapXs.length>=lbCount){
      // place LBs higher (more coverage) than DL
      lbs.forEach((d,i)=> positions.set(d.id, {x: gapXs[i], y: Math.round(olY - 64)}));
    } else {
      const lbSpacing = 110; const lbStart = olCenterX - ((lbCount-1)/2)*lbSpacing;
      lbs.forEach((d,i)=> positions.set(d.id, {x: Math.round(lbStart + i*lbSpacing), y: Math.round(olY - 64)}));
    }
    // CBs: prefer to align with receivers A and H if they exist, else fall back to WR positions or sideline defaults
    const playA = (offense && offense.players) ? offense.players.find(p=>p.id==='A') : null;
    const playH = (offense && offense.players) ? offense.players.find(p=>p.id==='H') : null;
    const wrs = (offense && offense.players) ? offense.players.filter(p=>/WR|WR2|WR1|WR3/i.test(p.role) || /WR/i.test(p.id)) : [];
    if(playA || playH){
      if(cbs.length>=1 && playA) positions.set(cbs[0].id, {x: Math.round(playA.x), y: Math.round(olY - 72), assignedReceiverId: 'A'});
      if(cbs.length>=2 && playH) positions.set(cbs[1].id, {x: Math.round(playH.x), y: Math.round(olY - 72), assignedReceiverId: 'H'});
      // if we have fewer than 2 CBs and one of A/H exists, still set whichever available
    } else if(wrs.length>=2){
      const sorted = wrs.slice().sort((a,b)=>a.x-b.x);
      if(cbs.length>=1) positions.set(cbs[0].id, {x: Math.round(sorted[0].x), y: Math.round(olY - 72), assignedReceiverId: sorted[0].id});
      if(cbs.length>1) positions.set(cbs[1].id, {x: Math.round(sorted[sorted.length-1].x), y: Math.round(olY - 72), assignedReceiverId: sorted[sorted.length-1].id});
    } else {
      if(cbs.length>=1) positions.set(cbs[0].id, {x: Math.round(W*0.12), y: Math.round(olY - 72), assignedReceiverId: null});
      if(cbs.length>=2) positions.set(cbs[1].id, {x: Math.round(W*0.88), y: Math.round(olY - 72), assignedReceiverId: null});
    }
    // safeties: center over middle, slightly offset for multiple safeties
    safeties.forEach((d,i)=>{ const sx = olCenterX + (i===0?-80:80); positions.set(d.id, {x: sx, y: Math.round(olY - 140)}); });
    // fallback for any remaining defenders
    defense.forEach(d=>{ if(!positions.has(d.id)) positions.set(d.id, {x: Math.round(olCenterX + (Math.random()-0.5)*200), y: Math.round(olY - 20)}); });
    return positions;
  }

  // ensure each side has 11 players
  function ensureEleven(sideObj, isOffense){
    if(!sideObj) return sideObj;
    sideObj.players = sideObj.players || [];
    const wanted = 11;
    const missing = wanted - sideObj.players.length;
    for(let i=0;i<missing;i++){
      const id = (isOffense? 'XOFF':'XDEF') + '_' + i + '_' + Date.now().toString(36).slice(-4);
      const role = isOffense ? 'WR' : 'CB';
      sideObj.players.push({ id, role, x: Math.round(W*0.5 + (i-2)*40), y: Math.round(H*0.45 + (isOffense?20: -60)), color: isOffense? '#ddd':'#ffd23a' });
    }
    return sideObj;
  }

  // compute Cover 4 zone centers for defenders (returns Map by defender id)
  function computeCover4Zones(defense, offense){
    const map = new Map();
    // determine ol center Y like other functions
    const olPlayers = (offense && offense.players) ? offense.players.filter(p=>p.role==='OL' || /C|LG|RG|LT|RT|OT/i.test(p.id)) : [];
    const olCenterX = olPlayers.length ? Math.round(olPlayers.reduce((s,p)=>s+p.x,0)/olPlayers.length) : Math.round(W/2);
    const olY = olPlayers.length ? Math.round(olPlayers.reduce((s,p)=>s+p.y,0)/olPlayers.length) : Math.round(H*0.48);
  // deep Y for quarters (moved closer to LOS so zones are lower on Y)
  // pull deep zones further down (closer to LOS) by reducing the negative offset
  const deepY = Math.round(olY - 90);
    // quarter centers left-to-right
    const quarterXs = [Math.round(W*0.12), Math.round(W*0.36), Math.round(W*0.64), Math.round(W*0.88)];
    // collect DBs (CB + S)
    const dbs = defense.filter(d=>/(CB|DB|S|FS|SS)/i.test(d.role)).slice().sort((a,b)=> (a.x||0)-(b.x||0));
    // assign deep quarters to up to 4 deepest DBs left->right
    for(let i=0;i<dbs.length;i++){
      const idx = Math.min(i, quarterXs.length-1);
      map.set(dbs[i].id, {x: quarterXs[idx], y: deepY});
    }
    // linebackers: assign two underneath zones (covering middle flats)
    const lbs = defense.filter(d=>/LB/i.test(d.role)).slice().sort((a,b)=> (a.x||0)-(b.x||0));
    const lbXs = [ Math.round(W*0.35), Math.round(W*0.65) ];
  // place linebacker zones shallower (closer to LOS)
  // linebackers a bit lower too
  const lbY = Math.round(olY - 36);
    for(let i=0;i<lbs.length;i++){
      map.set(lbs[i].id, {x: lbXs[Math.min(i,lbXs.length-1)], y: lbY});
    }
    // DL and others keep gap-control positions from computeDefenseVisualPositions fallback; don't override here
    return map;
  }

  // compute Cover 3 Sky zones (thirds with a sky rotation: FS middle third, SS/NB rotate to flat)
  function computeCover3SkyZones(defense, offense){
    const map = new Map();
    const olPlayers = (offense && offense.players) ? offense.players.filter(p=>p.role==='OL' || /C|LG|RG|LT|RT|OT/i.test(p.id)) : [];
    const olCenterX = olPlayers.length ? Math.round(olPlayers.reduce((s,p)=>s+p.x,0)/olPlayers.length) : Math.round(W/2);
    const olY = olPlayers.length ? Math.round(olPlayers.reduce((s,p)=>s+p.y,0)/olPlayers.length) : Math.round(H*0.48);
  // move deep Y closer to LOS
  const deepY = Math.round(olY - 80);
    // thirds centers
    const thirdXs = [Math.round(W*0.16), Math.round(W*0.5), Math.round(W*0.84)];
    // gather CBs and safeties
    const cbsAll = defense.filter(d=>/(CB|DB|S|FS|SS|NB)/i.test(d.role)).slice().sort((a,b)=> (a.x||0)-(b.x||0));
    // assign outside thirds to first and last, middle third to FS
    if(cbsAll.length>0) map.set(cbsAll[0].id, {x: thirdXs[0], y: deepY});
    if(cbsAll.length>1) map.set(cbsAll[cbsAll.length-1].id, {x: thirdXs[2], y: deepY});
    // find a deep middle safety (FS) candidate
    const fs = defense.find(d=>/FS/i.test(d.role)) || cbsAll[Math.floor(cbsAll.length/2)];
    if(fs) map.set(fs.id, {x: thirdXs[1], y: deepY});
    // SS or NB rotates to flat: assign nearest slot/flat X
    const nb = defense.find(d=>/NB|nickel/i.test(d.role));
    const ss = defense.find(d=>/SS/i.test(d.role));
  const flatY = Math.round(olY - 48);
    const flatLeftX = Math.round(W*0.28), flatRightX = Math.round(W*0.72);
    if(nb) map.set(nb.id, {x: flatLeftX, y: flatY});
    if(ss) map.set(ss.id, {x: flatRightX, y: flatY});
    // LBs keep underneath zones
    const lbs = defense.filter(d=>/LB/i.test(d.role)).slice().sort((a,b)=> (a.x||0)-(b.x||0));
    const lbXs = [ Math.round(W*0.42), Math.round(W*0.58) ];
  const lbY = Math.round(olY - 36);
    for(let i=0;i<lbs.length;i++) map.set(lbs[i].id, {x: lbXs[Math.min(i,1)], y: lbY});
    return map;
  }

  // compute pure Cover-3 zones: three deep zones assigned to safeties/DBs
  function computeCover3Zones(defense, offense){
    const map = new Map();
    const olPlayers = (offense && offense.players) ? offense.players.filter(p=>p.role==='OL' || /C|LG|RG|LT|RT|OT/i.test(p.id)) : [];
    const olCenterX = olPlayers.length ? Math.round(olPlayers.reduce((s,p)=>s+p.x,0)/olPlayers.length) : Math.round(W/2);
    const olY = olPlayers.length ? Math.round(olPlayers.reduce((s,p)=>s+p.y,0)/olPlayers.length) : Math.round(H*0.48);
  const deepY = Math.round(olY - 90);
    const thirdXs = [Math.round(W*0.16), Math.round(W*0.5), Math.round(W*0.84)];
    // prefer safeties and DBs for deep thirds
    const deepCandidates = defense.filter(d=>/(FS|SS|S|CB|DB)/i.test(d.role)).slice().sort((a,b)=> (a.x||0)-(b.x||0));
    if(deepCandidates.length>0) map.set(deepCandidates[0].id, {x: thirdXs[0], y: deepY});
    if(deepCandidates.length>1) map.set(deepCandidates[deepCandidates.length-1].id, {x: thirdXs[2], y: deepY});
    // middle third -> FS if exists
    const fs = defense.find(d=>/FS/i.test(d.role)) || deepCandidates[Math.floor(deepCandidates.length/2)];
    if(fs) map.set(fs.id, {x: thirdXs[1], y: deepY});
    // assign LBs to underneath hook areas
    const lbs = defense.filter(d=>/LB/i.test(d.role)).slice().sort((a,b)=> (a.x||0)-(b.x||0));
    const lbXs = [ Math.round(W*0.38), Math.round(W*0.62) ];
  const lbY = Math.round(olY - 36);
    for(let i=0;i<lbs.length;i++) map.set(lbs[i].id, {x: lbXs[Math.min(i,1)], y: lbY});
    return map;
  }

  // select blitzers by proximity to centerline and role (only DL)
  function selectBlitzers(defense, offense, count=1){
    const olPlayers = (offense && offense.players) ? offense.players.filter(p=>p.role==='OL' || /C|LG|RG|LT|RT|OT/i.test(p.id)) : [];
    const olCenterX = olPlayers.length ? Math.round(olPlayers.reduce((s,p)=>s+p.x,0)/olPlayers.length) : Math.round(W/2);
    // candidates: DL only (DE/DT/DL)
    const candidates = defense.filter(d=>/(DE|DT|DL)/i.test(d.role)).map(d=>({d,dist: Math.abs((d.x||0)-olCenterX)})).sort((a,b)=>a.dist-b.dist);
    const chosen = candidates.slice(0,count).map(c=>c.d.id);
    return { chosen, olCenterX };
  }

  // --- New helpers: player attributes, assignments, pursuit/intercept, cost function ---
  function ensurePlayerAttributes(player){
    // default attributes if not present
    player.attrs = player.attrs || {};
    player.attrs.speed = player.attrs.speed || (player.role && /DE|DT|DL/.test(player.role) ? 65 : (player.role && /LB/.test(player.role) ? 72 : (player.role && /(CB|DB|S)/.test(player.role) ? 78 : 70)));
    player.attrs.agility = player.attrs.agility || (player.role && /(CB|DB|S)/.test(player.role) ? 80 : (player.role && /LB/.test(player.role) ? 72 : 60));
  }

  // assign defenders to receivers for man-to-man using a simple cost minimization (distance and coverage skill)
  function assignManCoverage(defense, offense){
    // ensure attrs
    offense.players.forEach(p=> ensurePlayerAttributes(p));
    defense.forEach(d=> ensurePlayerAttributes(d));
    // collect potential targets (receivers and QBs for spy)
    const targets = (offense && offense.players)? offense.players.filter(p=> /WR|TE|RB|HB|A|H|S/.test(p.role) || /^[AHTS]$/.test(p.id) ) : [];
    const defenders = defense.slice().filter(d=>/(CB|DB|S|NB|LB)/i.test(d.role));
    const assignment = new Map();
    // greedy assignment using cost function (distance / defender agility)
    const remainingTargets = targets.slice();
    defenders.forEach(d=>{
      let best = null; let bestCost = 1e9; for(const t of remainingTargets){ const dx = (d.x||0) - t.x, dy = (d.y||0) - t.y; const dist = Math.hypot(dx,dy); const skill = (d.attrs && d.attrs.agility) || 60; const cost = dist / Math.max(1, skill/40); if(cost < bestCost){ bestCost = cost; best = t; } }
      if(best){ assignment.set(d.id, best.id); // remove target
        const idx = remainingTargets.findIndex(x=>x.id===best.id); if(idx>=0) remainingTargets.splice(idx,1);
      }
    });
    return assignment; // Map defenderId -> targetId
  }

  // compute coarse zone assignments (returns map defenderId -> zone center)
  function computeZoneAssignments(defense, offense, scheme){
    // scheme: 'cover4'|'cover3sky'|'quarters' etc.
    if(scheme && scheme.toLowerCase().includes('cover 4')) return computeCover4Zones(defense, offense);
    if(scheme && scheme.toLowerCase().includes('cover3') || scheme && scheme.toLowerCase().includes('3-sky')) return computeCover3SkyZones(defense, offense);
    // fallback: split field into 3 central zones
    const map = new Map(); const thirdXs=[Math.round(W*0.18), Math.round(W*0.5), Math.round(W*0.82)]; const olPlayers = (offense&&offense.players)?offense.players.filter(p=>p.role==='OL' || /C|LG|RG|LT|RT/.test(p.id)):[]; const olY = olPlayers.length?Math.round(olPlayers.reduce((s,p)=>s+p.y,0)/olPlayers.length):Math.round(H*0.48);
    const deep = olY - 120; const dbs = defense.filter(d=>/(CB|DB|S|FS|SS|NB)/i.test(d.role)).slice().sort((a,b)=> (a.x||0)-(b.x||0));
    for(let i=0;i<dbs.length;i++){ const idx = Math.min(Math.floor(i*(thirdXs.length)/Math.max(1,dbs.length)), thirdXs.length-1); map.set(dbs[i].id, {x: thirdXs[idx], y: deep}); }
    return map;
  }

  // compute intercept/pursuit point: approximate where to cut off route by estimating receiver velocity
  function pursuitPoint(defender, receiver, lookahead=0.35){
    // lookahead fraction of route from receiver current position towards end
    if(!receiver.route || receiver.route.length<2) return {x: receiver.x, y: receiver.y};
    const route = receiver.route; // find nearest segment index
    let nearestIdx = 0; let bestDist = 1e9; for(let i=0;i<route.length;i++){ const d = Math.hypot(route[i].x - receiver.x, route[i].y - receiver.y); if(d < bestDist){ bestDist = d; nearestIdx = i; } }
    const remain = Math.max(1, route.length - 1 - nearestIdx);
    const targetIdx = Math.min(route.length-1, nearestIdx + Math.max(1, Math.floor(remain * lookahead)));
    const pt = route[targetIdx]; // simple intercept target
    // nudge slightly towards defender (contain) depending on defender agility
    const ag = (defender.attrs && defender.attrs.agility) || 60; const factor = 1 - Math.min(0.5, ag/200);
    return { x: Math.round(lerp(pt.x, defender.x || pt.x, factor)), y: Math.round(lerp(pt.y, defender.y || pt.y, factor)) };
  }

  // jockeying behavior for DBs: mirror receiver direction with small offset to delay commit
  function jockeyBehavior(defender, receiver){
    if(!receiver.route || receiver.route.length<2) return {x: defender.x, y: defender.y};
    // follow a point slightly behind the receiver along route
    const idx = Math.max(0, receiver.route.length-2); const behind = receiver.route[Math.max(0, idx-1)] || receiver.route[0];
    const cushion = (window.defenseConfig && window.defenseConfig.cushion) || 26;
    return { x: Math.round(lerp(behind.x, receiver.x, 0.3)) + (defender.x < receiver.x ? -cushion : cushion), y: Math.round(lerp(behind.y, receiver.y, 0.3)) };
  }

  // simple cost function: lower cost for coverage when defender agility and proximity are higher
  function coverageCost(defender, receiver){
    const dx = (defender.x||0) - receiver.x; const dy = (defender.y||0) - receiver.y; const dist = Math.hypot(dx,dy);
    const ag = (defender.attrs && defender.attrs.agility) || 60; const sp = (defender.attrs && defender.attrs.speed) || 65;
    // cost increases with distance, decreases with agility and relative speed
    return dist / Math.max(1, (ag*0.6 + sp*0.4)/40);
  }

  function drawRoute(player){
    if(!player.route) return;
    ctx.save();
    ctx.strokeStyle = player.color || '#fff'; ctx.lineWidth=3; ctx.globalAlpha=0.9;
    ctx.beginPath();
    ctx.moveTo(player.route[0].x, player.route[0].y);
    for(let i=1;i<player.route.length;i++){
      const pt = player.route[i]; ctx.lineTo(pt.x, pt.y);
    }
    ctx.stroke();
    // arrow at end
    const last = player.route[player.route.length-1];
    const prev = player.route[Math.max(0,player.route.length-2)];
    const ang = Math.atan2(last.y-prev.y, last.x-prev.x);
    ctx.beginPath(); ctx.fillStyle=player.color||'#fff';
    ctx.moveTo(last.x,last.y);
    ctx.lineTo(last.x - 10*Math.cos(ang-0.3), last.y - 10*Math.sin(ang-0.3));
    ctx.lineTo(last.x - 10*Math.cos(ang+0.3), last.y - 10*Math.sin(ang+0.3));
    ctx.fill();
    ctx.restore();
  }

  return {
    renderPreSnap(offense,defense,formationName){
      drawField();
      // draw formation legend circle (top-left) like the reference
      ctx.save(); ctx.beginPath(); ctx.fillStyle='rgba(0,0,0,0.35)'; ctx.fillRect(8,8,120,80); ctx.strokeStyle='rgba(255,255,255,0.12)'; ctx.strokeRect(8,8,120,80);
        // small circle with simple formation diagram (thick black outline)
        const cx = 40, cy = 48, rad = 26;
        ctx.beginPath(); ctx.fillStyle='#0a2'; ctx.arc(cx, cy-18, rad, 0, Math.PI*2); ctx.fill(); ctx.lineWidth=4; ctx.strokeStyle='#000'; ctx.stroke(); ctx.lineWidth=1;
      ctx.fillStyle='#fff'; ctx.font='14px sans-serif'; ctx.fillText(formationName, 140, 30);
      ctx.restore();


      // draw defender coverage zones
      defense.forEach(d=>{ drawZone(d); });

      // draw routes faint
      offense.players.forEach(p=>{ if(p.route) { ctx.globalAlpha=0.6; drawRoute(p); ctx.globalAlpha=1.0; }});

    // draw defenders (visual positions per formation to match screenshots)
  const dpos = computeDefenseVisualPositions(defense, offense, formationName);
    // zones
    defense.forEach(d=>{ const p = dpos.get(d.id); if(p) drawZoneAt(d, p.x, p.y); else drawZone(d); });
    // players
    defense.forEach(d=>{ const p = dpos.get(d.id); if(p) drawPlayerAt(d, p.x, p.y, false); else drawPlayer(d,false); });

      // draw offense (OL emphasized) - tighten OL spacing and lower QB/RB slightly
      offense.players.forEach(p=>{
        if(p.role==='OL'){
          // tighten horizontal spacing visually
          p.x = p.x; // keep x but we may later apply formation-specific shifts
          p.y = Math.round(H*0.48);
        }
        if(p.role==='QB'){ p.y = Math.round(H*0.48 + Math.max(28, H*0.04)); }
        if(p.id==='RB'){ p.y = Math.round(H*0.48 + Math.max(48, H*0.07)); }
        drawPlayer(p, p.role!=='QB' && p.role!=='HB' && p.id!=='RB' );
      });
      // draw timeline baseline
      ctx.fillStyle='rgba(255,255,255,0.06)'; ctx.fillRect(20,H-28,W-40,18);
    },

    renderPlay(offense,defense,progressMap,selectedId,formationName, ball){
      // ensure both sides have 11 players
      ensureEleven(offense, true); ensureEleven(defense, false);
      drawField();
      // formation label
      ctx.fillStyle='rgba(0,0,0,0.25)'; ctx.fillRect(8,8,260,30);
      ctx.fillStyle='#fff'; ctx.font='16px sans-serif'; ctx.fillText(formationName, 18+120, 30);

      // update offense routes first (positions along route)
      offense.players.forEach(p=>{
        if(p.route){ drawRoute(p); const prog = progressMap[p.id] || 0; const pos = positionAlongRoute(p, Math.min(1, prog * (p.routeProgressSpeed||1))); p.x = pos.x; p.y = pos.y; }
      });

      // prepare defense targets using adjusted offense depending on followPoint
      const cfg = window.defenseConfig || { followPoint: 'follow', baseSmooth: 1.0, variability: 0.18, cbMode: 'zone', cushion:26, backpedal:18 };
      const followMode = cfg.followPoint || 'follow';
      const adjustedOffense = { players: (offense && offense.players) ? offense.players.map(p=>{
        if(!p.route || followMode==='follow') return { ...p };
        const len = p.route.length; if(len===0) return { ...p };
        let pt = p.route[0]; if(followMode==='mid') pt = p.route[Math.floor((len-1)/2)]; if(followMode==='end') pt = p.route[len-1];
        return { ...p, x: Math.round(pt.x), y: Math.round(pt.y) };
      }) : [] };

  const dposPlay = computeDefenseVisualPositions(defense, adjustedOffense, formationName);
  const isCover4 = (formationName||'').toLowerCase().includes('cover 4') || (formationName||'').toLowerCase().includes('cover4');
  const cover4Map = isCover4 ? computeCover4Zones(defense, offense) : null;

  // prepare assignments depending on mode
  const cbMode = cfg.cbMode || 'zone';
  const manAssignments = cbMode==='man' ? assignManCoverage(defense, offense) : new Map();
  const zoneMap = cbMode!=='man' ? computeZoneAssignments(defense, offense, formationName) : null;
  // blitz configuration
  const enableBlitz = !!cfg.enableBlitz;
  const blitzCount = cfg.blitzCount || 1;
  if(enableBlitz && typeof window.__snapBlitzState === 'undefined'){
    const sel = selectBlitzers(defense, offense, blitzCount);
    window.__snapBlitzState = { chosen: sel.chosen, olCenterX: sel.olCenterX, startTime: Date.now(), speeds: {} };
  }

      // simple heuristics
      const recsWithRoutes = (offense && offense.players) ? offense.players.filter(p=>p.route) : [];
      let isLikelyPass = false;
      if(recsWithRoutes.length >= 3) isLikelyPass = true; else { recsWithRoutes.forEach(r=>{ const start = r.route && r.route[0]; const last = r.route && r.route[r.route.length-1]; if(start && last && (last.y < start.y - 40)) isLikelyPass = true; }); }

      // OL list for simple blocking
      const olList = (offense && offense.players) ? offense.players.filter(p=>p.role==='OL' || /LT|LG|C|RG|RT/.test(p.id)) : [];
      const qb = (offense && offense.players)? offense.players.find(p=>p.role==='QB' || p.id==='QB') : null;

      // assign DL rush styles once per snap: speed (edge), bull (interior), stunt (loop)
      const dlOrdered = defense.filter(d=>/(DE|DT|DL)/i.test(d.role)).slice().sort((a,b)=> (a.home? a.home.x: a.x) - (b.home? b.home.x: b.x));
      if(dlOrdered.length){
        dlOrdered.forEach((d,i)=>{
          d.dlStyle = d.dlStyle || ( (dlOrdered.length>=4) ? (i===0||i===dlOrdered.length-1 ? 'speed' : (i===1||i===dlOrdered.length-2 ? 'stunt' : 'bull')) : (i===0||i===dlOrdered.length-1 ? 'speed' : 'bull') );
          d._dlTicks = d._dlTicks || 0;
        });
      }

      // move defenders toward targets with improved zone/man behaviors, DL vertical rush, and OL blocking
      // Pre-assign OL <-> DL pairings by proximity so OL can slide to block before DL move.
      const dlToOl = new Map(); const olToDl = new Map();
      const engageDist = 64; // pixels for OL/DL engagement
      // assign nearest OL to each DL
      defense.filter(x=>/(DE|DT|DL)/i.test(x.role)).forEach(d=>{
        const nearest = olList.reduce((best,p)=>{ const dist0 = distance({x:d.x,y:d.y},{x:p.x,y:p.y}); return (!best || dist0 < best.dist) ? {player:p,dist:dist0} : best; }, null);
        if(nearest && nearest.dist < engageDist){ dlToOl.set(d.id, nearest.player.id); olToDl.set(nearest.player.id, d.id); }
      });

      // Move OL to block positions before DL movement so they can engage in time
      // However, during the initial DL stop phase (dlStopMs) we should NOT slide OL toward the center;
      // OL should remain at their pre-snap `home` positions and hold ground to engage DL there.
      const simTval = (typeof window !== 'undefined' && typeof window.__simT === 'number') ? window.__simT : 0;
      const dlStopMs = (window && window.defenseConfig && typeof window.defenseConfig.dlStopMs === 'number') ? window.defenseConfig.dlStopMs : 5000;
      olList.forEach(ol=>{
        const blockingDlId = olToDl.get(ol.id);
        if(blockingDlId){
          const dl = defense.find(x=>x.id===blockingDlId); if(!dl) return;
          const idealX = Math.round(dl.x + (qb? (qb.x - dl.x) * 0.12 : 0));
          const slideFactor = 0.32;
          // if we're still in the DL initial stop window, keep OL at their home positions (do not slide to center)
          if(simTval < dlStopMs){
            if(ol.home && typeof ol.home.x === 'number') ol.x = ol.home.x;
            if(ol.home && typeof ol.home.y === 'number') ol.y = ol.home.y;
            // mark DL as engaged so movement will be reduced when DL runs (but not zero)
            dl.blockFactor = 0.6;
          } else {
            ol.x = Math.round(lerp(ol.x, idealX, slideFactor));
            ol.y = Math.round(lerp(ol.y, Math.round(H*0.48), 0.12));
            // mark DL as engaged so movement will be reduced when DL runs (but not zero)
            dl.blockFactor = 0.6;
          }
        }
      });

  // if an external defense simulation is present we should not override DL positions here
  const externalSim = (typeof window !== 'undefined') && !!window.__externalDefenseSim;
  defense.forEach((d, idx)=>{
        const orig = dposPlay.get(d.id) || {x: (d.x|| Math.round(W/2)), y: (d.y || Math.round(H*0.4))};
        if(typeof d.x !== 'number') d.x = orig.x; if(typeof d.y !== 'number') d.y = orig.y;
        let target = {x: orig.x, y: orig.y};

        // base zone center if available (Cover4 / zone schemes)
        // Move zone centers slightly toward nearby offensive receivers to tighten coverage
        if(isCover4){ const zm = cover4Map.get(d.id); if(zm){ target.x = zm.x; target.y = zm.y; } }
        else if(zoneMap){ const zm = zoneMap.get(d.id); if(zm){
            // find nearest offensive receiver and pull the zone center toward them by 25%
            const recs = (offense && offense.players)? offense.players.filter(p=> /WR|TE|RB|HB|A|H|S/.test(p.role) || /^[AHTS]$/.test(p.id) ) : [];
            let pullX = zm.x, pullY = zm.y;
            if(recs.length>0){
              const nearest = recs.slice().sort((a,b)=> Math.hypot(a.x-zm.x,a.y-zm.y) - Math.hypot(b.x-zm.x,b.y-zm.y))[0];
              let zp = (cfg.zonePull != null) ? cfg.zonePull : 0.25;
                // if play looks like a pass (play running), pull zones closer to receivers
                if(isLikelyPass) zp = Math.max(zp, 0.6);
                pullX = Math.round(lerp(zm.x, nearest.x, zp));
              // also pull the zone Y down toward the LOS (olY) so CB zones sit nearer the linemen
              const olPlayers = (offense && offense.players) ? offense.players.filter(p=>p.role==='OL' || /C|LG|RG|LT|RT/.test(p.id)) : [];
              const olCenterY = olPlayers.length ? Math.round(olPlayers.reduce((s,p)=>s+p.y,0)/olPlayers.length) : Math.round(H*0.48);
              // blend nearest.y and olCenterY to lower the zone center
              // increase vertical blend so CB zones sit much closer to the LOS
              const verticalBlendToOl = 0.65;
              pullY = Math.round(lerp(zm.y, Math.round(lerp(nearest.y, olCenterY, verticalBlendToOl)), zp));
            }
            target.x = pullX; target.y = pullY;
          } }

        // helper: find nearest offense receiver considered a threat (within radius)
        function findNearestThreatInZone(defender, radius){
          radius = radius || (defender.role==='S'?120:(defender.role==='LB'?100:90));
          const recs = (offense && offense.players)? offense.players.filter(p=> /WR|TE|RB|HB|A|H|S|WR1|WR2/.test(p.role) || /^[AHTS]$/.test(p.id) ) : [];
          let best = null; let bestDist = 1e9;
          recs.forEach(r=>{ const dx = r.x - (defender.home&&defender.home.x?defender.home.x:orig.x); const dy = r.y - (defender.home&&defender.home.y?defender.home.y:orig.y); const dist = Math.hypot(dx,dy); if(dist < bestDist && dist <= radius){ bestDist = dist; best = r; } });
          return best;
        }

        // MAN coverage: mirror receiver with a cushion and position for leverage (cut-off)
        if(cbMode==='man' && manAssignments.has(d.id)){
          const tid = manAssignments.get(d.id); const recv = (offense && offense.players)? offense.players.find(p=>p.id===tid) : null;
          if(recv){
            const cushion = (cfg.cushion || 26);
            const dx = recv.x - (qb? qb.x : recv.x); const dy = recv.y - (qb? qb.y : recv.y);
            // desired is slightly between receiver and QB to take away inside leverage
            const desiredX = Math.round(recv.x + (qb? (qb.x - recv.x) * 0.18 : 0));
            const desiredY = Math.round(recv.y + (qb? (qb.y - recv.y) * 0.18 : 0));
            const distToRecv = Math.hypot((d.x||0)-recv.x, (d.y||0)-recv.y);
            if(distToRecv < cushion + 8){
              // close: mirror tightly
              target.x = recv.x; target.y = recv.y;
            } else {
              // follow a leverage/cutoff point rather than orbiting
              target.x = Math.round(lerp(target.x, desiredX, 0.5));
              target.y = Math.round(lerp(target.y, desiredY, 0.5));
            }
          }
        }

  // ZONE coverage: only react when a receiver is inside/near the zone
  // Zone defenders track receiver in area, not orbiting.
  // Skip zone logic for defensive linemen so DL always execute pursuit logic below
  if(cbMode !== 'man' && !/(DE|DT|DL)/i.test(d.role)){
          const assignedId = dposPlay.get(d.id) && dposPlay.get(d.id).assignedReceiverId;
          const zoneRadius = (d.role==='S'?120:(d.role==='LB'?100:90));
          // prefer explicit assigned receiver first (from presnap), otherwise find nearest threat
          let threat = null;
          if(assignedId){ threat = (offense && offense.players)? offense.players.find(p=>p.id===assignedId): null; if(threat){ const hx = (d.home&&d.home.x)?d.home.x:orig.x; const hy = (d.home&&d.home.y)?d.home.y:orig.y; if(Math.hypot(threat.x-hx, threat.y-hy) > zoneRadius) threat = null; } }
          if(!threat) threat = findNearestThreatInZone(d, zoneRadius);
          if(threat){
            // compute a leverage/cut-off point between threat and QB (cut the receiver's path)
            const leverageX = Math.round(threat.x + (qb? (qb.x - threat.x) * 0.22 : 0));
            const leverageY = Math.round(threat.y + (qb? (qb.y - threat.y) * 0.22 : 0));
            // prefer intercept when closer, otherwise hold leverage
            const distToThreat = Math.hypot((d.x||0)-threat.x, (d.y||0)-threat.y);
            // direct incremental tracking towards the receiver/leverage (no orbiting)
            // Zone defenders track receiver in area, not orbiting
            const trackFactor = 0.10; // as requested: defenders move 10% of distance per tick toward threat
            if(distToThreat < 120){
              // move toward an intercept/pursuit point for closer threats
              const intercept = pursuitPoint(d, threat, 0.35);
              d.x += (intercept.x - d.x) * trackFactor;
              d.y += (intercept.y - d.y) * trackFactor;
            } else {
              // move toward leverage point to cut off path
              d.x += (leverageX - d.x) * trackFactor;
              d.y += (leverageY - d.y) * trackFactor;
            }
            drawZoneAt(d, d.x, d.y);
            // we've updated position directly; skip the generic lerp at the end of loop
            return;
          } else {
            // no immediate threat: hold position with minimal drift (no large circling)
            d.x += (orig.x - d.x) * 0.02; d.y += (orig.y - d.y) * 0.02;
            drawZoneAt(d, d.x, d.y);
            return;
          }
        }
        // DL direct pursuit: always move straight at QB using normalized vector.
        // Remove patrol/circle behavior for DL — they should pursue the QB directly each tick.
  if(/(DE|DT|DL)/i.test(d.role) && qb){
          if(externalSim){
            // external sim updates d.x/d.y each tick; draw zone and skip movement logic
            drawZoneAt(d, d.x, d.y);
            return;
          }
          // mark engagement with nearest OL for blocking logic
          const nearestOL = olList.reduce((best,p)=>{ const dist0 = distance({x:d.x,y:d.y},{x:p.x,y:p.y}); return dist0 < (best.dist||1e9) ? {player:p,dist:dist0} : best; },{});
          if(nearestOL && nearestOL.dist < engageDist){
            // OL assigned to block this DL
            dlToOl.set(d.id, nearestOL.player.id);
            olToDl.set(nearestOL.player.id, d.id);
            // DL effectiveness reduced while engaged (blockFactor multiplies rush speed)
            d.blockFactor = 0.6; // when blocked, DL keeps 60% effectiveness (configurable via minBlockFactor)
          } else {
            d.blockFactor = undefined;
          }

          // DL pursuit: normalized vector toward QB with a vertical bias and speed in pixels per tick
          // This replaces the older stepY/stepX approach so DL consistently move toward the pocket.
          const rushSpeedPx = (typeof cfg.rushSpeedPx === 'number') ? cfg.rushSpeedPx : 1.6; // pixels per tick baseline
          const verticalBias = (typeof cfg.verticalBias === 'number') ? cfg.verticalBias : 1.8; // multiplier for Y component to favor north-south push
          const minBlock = (typeof cfg.minBlockFactor === 'number') ? cfg.minBlockFactor : 0.6;
          const eff = (typeof d.blockFactor === 'number') ? Math.max(d.blockFactor, minBlock) : 1.0; // respect a minimum effectiveness when blocked
          const dx = qb.x - d.x; const dy = qb.y - d.y;
          const dist = Math.hypot(dx, dy);
          const minDistance = 10; // px for sack
          if(dist > minDistance && dist > 0.001){
            // Per-style pursuit behavior
            d._dlTicks = (d._dlTicks || 0) + 1;
            const style = d.dlStyle || 'bull';
            let styleSpeed = rushSpeedPx * eff;
            let styleYBias = verticalBias;
            if(style === 'speed'){
              styleSpeed *= 1.8; // edge speeders are faster
              styleYBias *= 1.4;
            } else if(style === 'bull'){
              styleSpeed *= 1.1; // interior bull rush slightly slower but direct
              styleYBias *= 2.2; // strong vertical push
            } else if(style === 'stunt'){
              // stunt: brief lateral loop then a dive; simulate by oscillating X for first 6 ticks
              styleSpeed *= 1.15;
              styleYBias *= 1.6;
              if(d._dlTicks < 6){
                // lateral feint: move slightly across the line toward inside then back
                const sign = ((d._dlTicks % 2) === 0) ? 1 : -1;
                d.x += Math.round( (Math.sign(qb.x - d.x) * 6 + sign*4) );
                d.y = Math.round(lerp(d.y, qb.y, 0.06 * styleYBias));
                drawZoneAt(d, d.x, d.y);
                return;
              }
            }
            // compute fraction lerp toward QB using styleSpeed
            const fraction = Math.min(0.95, Math.max(0.02, (styleSpeed) / Math.max(1, dist)));
            d.x = Math.round(lerp(d.x, qb.x, fraction));
            const yFrac = Math.min(0.98, fraction * styleYBias);
            d.y = Math.round(lerp(d.y, qb.y, yFrac));
          } else {
            // within sack range: mark sack and stop movement
            d.atQB = true; d.sacked = true; if(qb) qb.sacked = true;
            window.__lastSack = { time: Date.now(), dlId: d.id, qbId: qb && qb.id };
          }
          // draw and skip generic lerp
          drawZoneAt(d, d.x, d.y);
          return;
        }

        // LB: advance on run, drop on pass (similar to prior logic but less orbiting)
        if(/LB/i.test(d.role)){
          if(isLikelyPass) target.y = Math.round(target.y + 18); else target.y = Math.round(target.y - 18);
        }

        // existing CB/DB/S logic refined: if assignedReceiverId exists, and in press/man/zone treat accordingly
        if(/(CB|DB|S)/i.test(d.role)){
          const dposLocal = dposPlay.get(d.id) || {};
          const mode = cfg.cbMode || 'zone';
          if(dposLocal && dposLocal.assignedReceiverId){
            const recv = (offense && offense.players)? offense.players.find(p=>p.id===dposLocal.assignedReceiverId) : null;
            if(recv){
              if(mode==='man'){
                // mirror with cushion and cut-off leverage
                const cushion = cfg.cushion || 26;
                const desiredX = Math.round(recv.x + (qb? (qb.x - recv.x) * 0.18 : 0));
                const desiredY = Math.round(recv.y + (qb? (qb.y - recv.y) * 0.18 : 0));
                const distToRecv = Math.hypot((d.x||0)-recv.x, (d.y||0)-recv.y);
                if(distToRecv < cushion + 8){ target.x = recv.x; target.y = recv.y; }
                else { target.x = Math.round(lerp(target.x, desiredX, 0.6)); target.y = Math.round(lerp(target.y, desiredY, 0.6)); }
              } else if(mode==='press'){
                // jam at the start point
                const start = recv.route && recv.route[0] ? recv.route[0] : {x: recv.x, y: recv.y};
                target.x = Math.round(lerp(target.x, start.x, 0.9)); target.y = Math.round(lerp(target.y, start.y, 0.9));
              } else {
                // zone-lean: only chase if receiver enters local zone (we already computed findNearestThreatInZone earlier)
                const zoneRadius = (d.role==='S'?120:90);
                const hx = (d.home&&d.home.x)?d.home.x:orig.x; const hy = (d.home&&d.home.y)?d.home.y:orig.y;
                const dist = Math.hypot(recv.x-hx, recv.y-hy);
                if(dist < zoneRadius){
                  // take a leverage point instead of direct orbit
                  const leverageX = Math.round(recv.x + (qb? (qb.x - recv.x) * 0.22 : 0));
                  const leverageY = Math.round(recv.y + (qb? (qb.y - recv.y) * 0.22 : 0));
                  target.x = Math.round(lerp(target.x, leverageX, 0.7)); target.y = Math.round(lerp(target.y, leverageY, 0.7));
                } else {
                  // minimal stand-in-place anticipation
                  target.x = Math.round(lerp(target.x, orig.x, 0.06)); target.y = Math.round(lerp(target.y, orig.y, 0.04));
                }
              }
            }
          }
        }

        // determine base speed then apply per-player variability
        let speed = 0.16 * (cfg.baseSmooth || 1.0);
        if(/(DE|DT|DL)/i.test(d.role)) speed = 0.22;
        if(/LB/i.test(d.role)) speed = 0.18;
        if(/(CB|DB|S)/i.test(d.role)) speed = 0.14;
        const idHash = (d.id || '').split('').reduce((s,ch)=>((s<<5)-s)+ch.charCodeAt(0), 0);
        const variability = cfg.variability || 0.18;
        const mult = 1 + ((idHash % 100)/100 - 0.5) * variability;
        speed = Math.max(0.02, Math.min(0.9, speed * mult));

        // apply blocking slowdown if engaged by OL
        if(d.blockFactor){ speed = Math.max(0.02, speed * d.blockFactor); }

        // if this defender is the chosen blitzer, override target towards QB and boost speed
        if(window.__snapBlitzerChosen && window.__snapBlitzerChosen === d.id && qb){ target.x = qb.x; target.y = qb.y; speed = Math.max(speed, 0.32); }

        // move smoothly toward computed target (single lerp step)
        d.x = Math.round(lerp(d.x, target.x, speed)); d.y = Math.round(lerp(d.y, target.y, speed));
        drawZoneAt(d, d.x, d.y);
      });

      // --- OL blocking logic: slide OL to interpose between assigned DL and QB and reduce DL effectiveness ---
      // For each OL that was paired to a DL, move the OL to a blocking position (between DL and QB)
      olList.forEach(ol => {
        const blockingDlId = olToDl.get(ol.id);
        if(blockingDlId){
          const dl = defense.find(x=>x.id===blockingDlId);
          if(!dl) return;
          // OL blocking logic: try to stay between DL and QB horizontally and maintain engagement
          // compute ideal X to force DL away from QB pocket
          const idealX = Math.round(dl.x + (qb? (qb.x - dl.x) * 0.12 : 0));
          // slide horizontally to re-engage if DL wins outside
          const slideFactor = 0.22;
          ol.x = Math.round(lerp(ol.x, idealX, slideFactor));
          // small vertical hold (stay near line)
          const baseY = Math.round(H*0.48);
          ol.y = Math.round(lerp(ol.y, baseY, 0.12));
          // mark DL as engaged by this OL to reduce DL movement effectiveness
          dl.blockFactor = dl.blockFactor || 0.6;
        }
      });

      // draw defenders at their updated positions
      defense.forEach(d=>{ drawPlayer(d,false); });

      // draw offense players (after updating positions)
      offense.players.forEach(p=>{ drawPlayer(p, selectedId===p.id); });

      // draw ball if present
      if(ball && ball.active){ ctx.save(); ctx.fillStyle='#c96b00'; ctx.beginPath(); ctx.ellipse(ball.x, ball.y,8,6,ball.rot,0,Math.PI*2); ctx.fill(); ctx.restore(); }

      // timeline indicator
      ctx.fillStyle='rgba(255,255,255,0.06)'; ctx.fillRect(20,H-28,W-40,18);
      const norm = Math.min(1, Object.values(progressMap).reduce((a,b)=>Math.max(a,b),0));
      ctx.fillStyle='#fff'; ctx.fillRect(20+ (W-40)*norm - 2, H-28, 4, 18);
    }
  }
}
