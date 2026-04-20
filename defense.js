import {randChoice} from './utils.js';

const FIELD_W = 1000; const FIELD_H = 600;

const formations = {
  'Man': {
    type:'man',
    players:[
      {role:'CB', x:0.12,y:0.25}, {role:'CB', x:0.88,y:0.25}, // MOVED DOWN from y:0.15 to y:0.25
      {role:'S', x:0.5,y:0.22}, {role:'LB', x:0.45,y:0.45}, {role:'LB', x:0.55,y:0.45},
      {role:'DL', x:0.35,y:0.3}, {role:'DL', x:0.65,y:0.3}, {role:'DL', x:0.5,y:0.28},
      {role:'QB', x:0.5,y:0.1}
    ]
  },
  'Blitz':{
    type:'blitz',
    players:[
      {role:'CB', x:0.12,y:0.25}, {role:'CB', x:0.88,y:0.25}, // MOVED DOWN from y:0.15 to y:0.25
      {role:'S', x:0.5,y:0.25}, {role:'LB', x:0.45,y:0.4}, {role:'LB', x:0.55,y:0.4},
      {role:'DL', x:0.33,y:0.3}, {role:'DL', x:0.43,y:0.28}, {role:'DL', x:0.57,y:0.28}, {role:'DL', x:0.67,y:0.3},
      {role:'QB', x:0.5,y:0.1}
    ]
  }
  ,
  // additional tactical formations (approx normalized positions)
  '6-2': {
    type:'run',
    players:[
      {role:'DL', x:0.18,y:0.32},{role:'DL', x:0.28,y:0.30},{role:'DL', x:0.38,y:0.29},
      {role:'DL', x:0.62,y:0.29},{role:'DL', x:0.72,y:0.30},{role:'DL', x:0.82,y:0.32},
      {role:'LB', x:0.4,y:0.45},{role:'LB', x:0.6,y:0.45},
      {role:'CB', x:0.08,y:0.26},{role:'CB', x:0.92,y:0.26},{role:'S', x:0.5,y:0.22} // MOVED DOWN from y:0.16 to y:0.26
    ]
  },
  '5-3': {
    type:'run',
    players:[
      {role:'DL', x:0.22,y:0.3},{role:'DL', x:0.36,y:0.29},{role:'DL', x:0.5,y:0.28},{role:'DL', x:0.64,y:0.29},{role:'DL', x:0.78,y:0.3},
      {role:'LB', x:0.34,y:0.44},{role:'LB', x:0.5,y:0.46},{role:'LB', x:0.66,y:0.44},
      {role:'CB', x:0.1,y:0.26},{role:'CB', x:0.9,y:0.26},{role:'S', x:0.5,y:0.24} // MOVED DOWN from y:0.16 to y:0.26
    ]
  },
  '52 Eagle':{
    type:'balanced',
    players:[
      {role:'DL', x:0.22,y:0.3},{role:'DL', x:0.35,y:0.3},{role:'DL', x:0.5,y:0.28},{role:'DL', x:0.65,y:0.3},{role:'DL', x:0.78,y:0.3},
      {role:'LB', x:0.4,y:0.45},{role:'LB', x:0.6,y:0.45},
      {role:'CB', x:0.08,y:0.28},{role:'CB', x:0.92,y:0.28},{role:'S', x:0.35,y:0.26},{role:'S', x:0.65,y:0.26} // MOVED DOWN from y:0.18 to y:0.28
    ]
  },
  '4-4':{
    type:'front',
    players:[
      {role:'DL', x:0.28,y:0.3},{role:'DL', x:0.38,y:0.29},{role:'DL', x:0.62,y:0.29},{role:'DL', x:0.72,y:0.3},
      {role:'LB', x:0.2,y:0.42},{role:'LB', x:0.4,y:0.44},{role:'LB', x:0.6,y:0.44},{role:'LB', x:0.8,y:0.42},
      {role:'CB', x:0.08,y:0.26},{role:'CB', x:0.92,y:0.26},{role:'S', x:0.5,y:0.26} // MOVED DOWN from y:0.16 to y:0.26
    ]
  },
  '3-4':{
    type:'flex',
    players:[
      {role:'DL', x:0.38,y:0.3},{role:'DL', x:0.5,y:0.28},{role:'DL', x:0.62,y:0.3},
      {role:'LB', x:0.24,y:0.4},{role:'LB', x:0.4,y:0.42},{role:'LB', x:0.6,y:0.42},{role:'LB', x:0.76,y:0.4},
      {role:'CB', x:0.08,y:0.26},{role:'CB', x:0.92,y:0.26},{role:'S', x:0.35,y:0.26},{role:'S', x:0.65,y:0.26} // MOVED DOWN from y:0.16 to y:0.26
    ]
  },
  '4-3':{
    type:'base',
    players:[
      {role:'DL', x:0.3,y:0.3},{role:'DL', x:0.42,y:0.29},{role:'DL', x:0.58,y:0.29},{role:'DL', x:0.7,y:0.3},
      {role:'LB', x:0.4,y:0.45},{role:'LB', x:0.5,y:0.47},{role:'LB', x:0.6,y:0.45},
      {role:'CB', x:0.08,y:0.26},{role:'CB', x:0.92,y:0.26},{role:'S', x:0.5,y:0.26},{role:'S', x:0.3,y:0.28} // MOVED DOWN from y:0.16 to y:0.26
    ]
  },
  '46 Bear':{
    type:'heavy',
    players:[
      {role:'DL', x:0.28,y:0.28},{role:'DL', x:0.36,y:0.28},{role:'DL', x:0.44,y:0.28},{role:'DL', x:0.56,y:0.28},{role:'DL', x:0.64,y:0.28},
      {role:'LB', x:0.45,y:0.4},{role:'LB', x:0.55,y:0.4},{role:'S', x:0.5,y:0.2},{role:'CB', x:0.15,y:0.26},{role:'CB', x:0.85,y:0.26} // MOVED DOWN from y:0.16 to y:0.26
    ]
  },
  'Nickel':{
    type:'nickel',
    players:[
      // Four down linemen (balanced across the LOS). These are aligned across the center of the field
      {role:'DL', x:0.32, y:0.30}, // left defensive end
      {role:'DL', x:0.44, y:0.29}, // left tackle
      {role:'DL', x:0.56, y:0.29}, // right tackle
      {role:'DL', x:0.68, y:0.30}, // right defensive end

      // Two linebackers (MLB / Will) positioned slightly behind the DL, evenly spaced
      {role:'LB', x:0.46, y:0.45}, // Mike (interior LB)
      {role:'LB', x:0.54, y:0.45}, // Will (outside LB)

      // Five defensive backs:
      // - Outside left CB near the left sideline
      {role:'CB', x:0.06, y:0.26}, // outside left corner - MOVED DOWN from y:0.16 to y:0.26
      // - Outside right CB near the right sideline
      {role:'CB', x:0.94, y:0.26}, // outside right corner - MOVED DOWN from y:0.16 to y:0.26
      // - Nickel corner (NB) aligned over the slot receiver area (slightly inside)
      {role:'NB', x:0.34, y:0.28}, // nickel slot corner (over the slot) - MOVED DOWN from y:0.22 to y:0.28
      // - Two safeties deeper to cover middle/overload help
      {role:'S', x:0.50, y:0.26}, // free safety (deep middle)
      {role:'S', x:0.50, y:0.30}  // strong safety (deeper support)
    ]
  },
  'Dime':{
    type:'dime',
    players:[
      // Dime (4-1-6 expressed as 11 players):
      // 4 DL: evenly spaced near the line of scrimmage
      { role: 'DL', x: 0.25, y: 0.32 },
      { role: 'DL', x: 0.40, y: 0.32 },
      { role: 'DL', x: 0.60, y: 0.32 },
      { role: 'DL', x: 0.75, y: 0.32 },

      // 1 LB: centered behind the DL
      { role: 'LB', x: 0.50, y: 0.44 },

      // Outside cornerbacks (wide and deeper near the sidelines)
      { role: 'CB', x: 0.08, y: 0.28 }, // outside left CB - MOVED DOWN from y:0.20 to y:0.28
      { role: 'CB', x: 0.92, y: 0.28 }, // outside right CB - MOVED DOWN from y:0.20 to y:0.28

      // Slot / intermediate DBs (cover slot/intermediate depths)
      { role: 'CB', x: 0.25, y: 0.32 }, // slot DB left - MOVED DOWN from y:0.29 to y:0.32
      { role: 'CB', x: 0.75, y: 0.32 }, // slot DB right - MOVED DOWN from y:0.29 to y:0.32

      // Two deep safeties providing middle field coverage
      { role: 'S',  x: 0.35, y: 0.15 }, // deep safety left-of-center - MOVED DOWN from y:0.10 to y:0.15
      { role: 'S',  x: 0.65, y: 0.15 }  // deep safety right-of-center - MOVED DOWN from y:0.10 to y:0.15
    ]
  }
};

export function randomFormation(){
  const keys = Object.keys(formations);
  const name = randChoice(keys);
  const f = JSON.parse(JSON.stringify(formations[name]));
  return {name, ...f};
}

// helper: compute interception point on a receiver's route (based on lookahead fraction or defender speed)
function computeInterceptPoint(defender, receiver, pct){
  if(!receiver) return {x: defender.x, y: defender.y};
  if(!receiver.route || receiver.route.length===0) return {x: receiver.x, y: receiver.y};
  const route = receiver.route;
  // find nearest route index to receiver current position
  let nearestIdx = 0; let bestDist = 1e9;
  for(let i=0;i<route.length;i++){ const d = Math.hypot(route[i].x - receiver.x, route[i].y - receiver.y); if(d < bestDist){ bestDist = d; nearestIdx = i; } }
  const remain = Math.max(1, route.length - 1 - nearestIdx);
  const look = (typeof pct === 'number') ? pct : 0.3;
  const targetIdx = Math.min(route.length-1, nearestIdx + Math.max(1, Math.floor(remain * look)));
  return route[targetIdx];
}

// NEW: Analyze route type and direction for better defensive anticipation
function analyzeRoute(receiver) {
  if (!receiver || !receiver.route || receiver.route.length < 2) {
    return { type: 'unknown', direction: 'none', depth: 0, breakPoint: null };
  }
  
  const route = receiver.route;
  const start = route[0];
  const end = route[route.length - 1];
  const totalDx = end.x - start.x;
  const totalDy = end.y - start.y;
  const depth = Math.abs(totalDy);
  
  // Find potential break point (sharp direction change)
  let breakPoint = null;
  let maxAngleChange = 0;
  for (let i = 1; i < route.length - 1; i++) {
    const p1 = route[i - 1];
    const p2 = route[i];
    const p3 = route[i + 1];
    
    const angle1 = Math.atan2(p2.y - p1.y, p2.x - p1.x);
    const angle2 = Math.atan2(p3.y - p2.y, p3.x - p2.x);
    let angleDiff = Math.abs(angle2 - angle1);
    if (angleDiff > Math.PI) angleDiff = 2 * Math.PI - angleDiff;
    
    if (angleDiff > maxAngleChange) {
      maxAngleChange = angleDiff;
      breakPoint = { ...p2, index: i };
    }
  }
  
  // Classify route type based on movement patterns
  let routeType = 'unknown';
  const isVertical = Math.abs(totalDx) < 30 && depth > 60;
  const isHorizontal = Math.abs(totalDy) < 30 && Math.abs(totalDx) > 40;
  const hasCut = maxAngleChange > Math.PI / 3; // 60 degree turn
  
  if (isVertical) {
    routeType = totalDy > 0 ? 'comeback' : 'go';
  } else if (isHorizontal) {
    routeType = totalDx > 0 ? 'out' : 'in';
  } else if (hasCut && depth < 40) {
    routeType = totalDx > 0 ? 'slant_out' : 'slant_in';
  } else if (hasCut && depth > 60) {
    routeType = totalDx > 0 ? 'post' : 'curl';
  } else if (depth > 80) {
    routeType = 'deep';
  } else {
    routeType = 'short';
  }
  
  return {
    type: routeType,
    direction: totalDx > 20 ? 'right' : (totalDx < -20 ? 'left' : 'straight'),
    depth: depth,
    breakPoint: breakPoint,
    totalDistance: Math.hypot(totalDx, totalDy)
  };
}

// NEW: Calculate optimal pursuit angle for interception
function calculatePursuitAngle(defender, receiver, cfg) {
  if (!receiver || !receiver.route) return { x: receiver.x, y: receiver.y };
  
  const route = receiver.route;
  if (route.length < 2) return { x: receiver.x, y: receiver.y };
  
  // Find receiver's current position on route
  let nearestIdx = 0;
  let bestDist = 1e9;
  for (let i = 0; i < route.length; i++) {
    const d = Math.hypot(route[i].x - receiver.x, route[i].y - receiver.y);
    if (d < bestDist) {
      bestDist = d;
      nearestIdx = i;
    }
  }
  
  // Estimate receiver speed and time to future points
  const receiverSpeed = 4; // pixels per tick estimate
  const defenderSpeed = cfg.manClosingSpeed * 3; // pixels per tick
  
  // Find optimal interception point
  for (let i = nearestIdx + 1; i < Math.min(route.length, nearestIdx + 10); i++) {
    const futurePoint = route[i];
    const distToReceiver = Math.hypot(futurePoint.x - receiver.x, futurePoint.y - receiver.y);
    const distToDefender = Math.hypot(futurePoint.x - defender.x, futurePoint.y - defender.y);
    
    const timeForReceiver = distToReceiver / receiverSpeed;
    const timeForDefender = distToDefender / defenderSpeed;
    
    // If defender can reach point before or around same time as receiver
    if (timeForDefender <= timeForReceiver * 1.1) {
      return futurePoint;
    }
  }
  
  // Fallback: anticipate based on route analysis
  const routeInfo = analyzeRoute(receiver);
  if (routeInfo.breakPoint && nearestIdx < routeInfo.breakPoint.index) {
    return routeInfo.breakPoint;
  }
  
  return computeInterceptPoint(defender, receiver, cfg.manAnticipationFactor);
}

// For simulation: create runtime defenders with pixel positions and target behaviors
export function instantiateDefense(formation, canvasWidth, canvasHeight){
  // Some formation definitions include a 'QB' marker (used as a visual anchor);
  // we don't want to instantiate that as a defender player (it created stray IDs
  // like D10 that the renderer then labeled). Filter those out here.
  const list = formation.players
    .filter(p => p.role !== 'QB')
    .map((p, idx) => ({
      id: 'D' + idx,
      role: p.role,
      x: p.x * canvasWidth,
      y: p.y * canvasHeight,
      home: { x: p.x * canvasWidth, y: p.y * canvasHeight },
      type: formation.type,
      target: null,
      state: 'pre',
      // plannedTrajectory: array of points to follow during play (populated when play starts)
      plannedTrajectory: [],
      trajProgress: 0,
      // Clear any accumulated state from previous plays
      behavior: null,
      dlTicks: 0,
      blockFactor: 1.0,
      _vibPhase: Math.random() * Math.PI * 2,
      __olContactTime: 0,
      routeComplete: false
    }));
  return list;
}

// indicate that defense module provides an external simulation/tick loop
try{ if(typeof window !== 'undefined') window.__externalDefenseSim = true; }catch(e){ }

export function assignDefensiveBehaviors(defenders, offensePlayers){
  // IMPROVED assignment: better matching with route analysis and threat assessment
  if(defenders.length===0) return;
  const type = defenders[0].type;
  
  if(type==='man'){
    // ENHANCED man coverage assignment with route-based matching
    const receivers = offensePlayers.filter(o=> o.role && /WR|TE|RB|HB/.test(o.role));
    const coverage = defenders.filter(d=> /CB|S|LB|NB/.test(d.role));
    
    // Analyze receiver routes for better assignment
    const receiverAnalysis = receivers.map(r => ({
      player: r,
      routeInfo: analyzeRoute(r),
      threat: calculateReceiverThreat(r, offensePlayers)
    }));
    
    // Sort receivers by threat level (highest first)
    receiverAnalysis.sort((a, b) => b.threat - a.threat);
    
    // Assign coverage based on positional matching and threat
    const assignments = new Map();
    const availableDefenders = [...coverage];
    
    receiverAnalysis.forEach(analysis => {
      const receiver = analysis.player;
      const routeInfo = analysis.routeInfo;
      
      let bestDefender = null;
      let bestScore = -1;
      let bestIndex = -1;
      
      availableDefenders.forEach((defender, index) => {
        const distance = Math.hypot(receiver.x - defender.x, receiver.y - defender.y);
        let score = 100 / (distance + 1); // Base score from distance
        
        // Position-based bonuses
        if (defender.role === 'CB') {
          // CBs better for outside receivers
          const isOutsideReceiver = receiver.x < 200 || receiver.x > 800;
          if (isOutsideReceiver) score *= 1.4;
          
          // CBs better for shorter, quicker routes
          if (routeInfo.depth < 60) score *= 1.2;
          if (routeInfo.type.includes('slant') || routeInfo.type.includes('out')) score *= 1.3;
        }
        
        if (defender.role === 'S') {
          // Safeties better for deep threats
          if (routeInfo.depth > 80) score *= 1.5;
          if (routeInfo.type.includes('deep') || routeInfo.type.includes('post')) score *= 1.3;
          
          // Inside receivers for free safeties
          const isInsideReceiver = receiver.x > 300 && receiver.x < 700;
          if (isInsideReceiver) score *= 1.2;
        }
        
        if (defender.role === 'LB') {
          // LBs better for underneath routes and RBs/TEs
          if (routeInfo.depth < 50) score *= 1.3;
          if (receiver.role === 'RB' || receiver.role === 'TE') score *= 1.4;
          if (routeInfo.type.includes('slant') || routeInfo.type === 'short') score *= 1.2;
        }
        
        // Lateral position matching
        const defenderSide = defender.x < 500 ? 'left' : 'right';
        const receiverSide = receiver.x < 500 ? 'left' : 'right';
        if (defenderSide === receiverSide) score *= 1.2;
        
        if (score > bestScore) {
          bestScore = score;
          bestDefender = defender;
          bestIndex = index;
        }
      });
      
      if (bestDefender) {
        assignments.set(receiver.id, bestDefender.id);
        bestDefender.behavior = { mode: 'man', target: receiver.id };
        availableDefenders.splice(bestIndex, 1);
      }
    });
    
    // Assign remaining defenders to zone or QB spy
    availableDefenders.forEach(d => {
      d.behavior = { mode: 'zone', zoneIndex: defenders.indexOf(d) };
    });
    
    // Ensure all defenders have behavior assigned
    defenders.forEach(d => {
      if (!d.behavior) {
        if (/LB|CB|S|DB|NB/i.test(d.role)) {
          d.behavior = { mode: 'zone', zoneIndex: defenders.indexOf(d) };
        } else if (/DL|DE|DT/i.test(d.role)) {
          d.behavior = { mode: 'rush' };
        } else {
          d.behavior = { mode: 'zone', zoneIndex: defenders.indexOf(d) };
        }
      }
    });
    
  } else if(type==='blitz'){
    // ENHANCED blitz assignment: smarter selection of blitzers
    const dlPool = defenders.filter(d=>d.role==='DL');
    const lbPool = defenders.filter(d=>d.role==='LB');
    const dbPool = defenders.filter(d=>/CB|S|NB/.test(d.role));
    
    // Select blitzers based on position and effectiveness
    const allRushers = [...dlPool, ...lbPool];
    allRushers.sort((a,b) => {
      const aDistance = Math.hypot(a.x-500, a.y-200);
      const bDistance = Math.hypot(b.x-500, b.y-200);
      // Prefer inside rushers for blitz
      return aDistance - bDistance;
    });
    
    // Assign blitz to best positioned rushers
    const numBlitzers = Math.min(3, allRushers.length);
    for (let i = 0; i < numBlitzers; i++) {
      allRushers[i].behavior = { mode: 'blitz' };
    }
    
    // Assign remaining defenders
    defenders.forEach(d => {
      if (!d.behavior) {
        if (/LB|CB|S|DB|NB/i.test(d.role)) {
          d.behavior = { mode: 'zone', zoneIndex: defenders.indexOf(d) };
        } else if (/DL|DE|DT/i.test(d.role)) {
          d.behavior = { mode: 'rush' };
        } else {
          d.behavior = { mode: 'zone', zoneIndex: defenders.indexOf(d) };
        }
      }
    });
    
  } else { 
    // ENHANCED zone assignment with better role-based positioning
    defenders.forEach((d,i)=>{
      if(/LB|CB|S|DB|NB/i.test(d.role)){
        // Assign zone with enhanced spatial awareness
        let zoneType = 'standard';
        
        // Determine zone type based on formation and position
        if (d.role === 'CB') {
          zoneType = d.x < 300 || d.x > 700 ? 'outside' : 'slot';
        } else if (d.role === 'S') {
          zoneType = 'deep';
        } else if (d.role === 'LB') {
          zoneType = 'underneath';
        }
        
        d.behavior = { 
          mode: 'zone', 
          zoneIndex: i,
          zoneType: zoneType,
          primaryArea: {
            x: d.home.x,
            y: d.home.y,
            radius: d.role === 'S' ? 180 : (d.role === 'LB' ? 140 : 110)
          }
        };
      } else if(/DL|DE|DT/i.test(d.role)){
        d.behavior = { mode: 'rush' };
      } else {
        d.behavior = { mode: 'zone', zoneIndex: i };
      }
    });
  }
}

// NEW: Calculate receiver threat level for assignment priority
function calculateReceiverThreat(receiver, allOffensePlayers) {
  const qb = allOffensePlayers.find(p => p.role === 'QB');
  const routeInfo = analyzeRoute(receiver);
  
  let threat = 1.0;
  
  // Route depth factor
  if (routeInfo.depth > 100) threat *= 1.5; // Deep threats
  else if (routeInfo.depth > 60) threat *= 1.2; // Medium threats
  else if (routeInfo.depth < 20) threat *= 0.8; // Short routes less threatening
  
  // Route type factor
  if (routeInfo.type.includes('post') || routeInfo.type.includes('deep')) threat *= 1.4;
  if (routeInfo.type.includes('slant')) threat *= 1.1; // Quick game
  if (routeInfo.type === 'go') threat *= 1.3; // Vertical threat
  
  // Position factor (outside receivers often primary)
  if (receiver.x < 200 || receiver.x > 800) threat *= 1.2;
  
  // Player type factor
  if (receiver.role === 'WR') threat *= 1.0; // Base
  else if (receiver.role === 'TE') threat *= 0.9; // Slightly less
  else if (receiver.role === 'RB') threat *= 0.7; // Usually checkdown
  
  // Distance from QB (farther = more threatening)
  if (qb) {
    const distFromQB = Math.hypot(receiver.x - qb.x, receiver.y - qb.y);
    if (distFromQB > 150) threat *= 1.2;
  }
  
  return threat;
}

export function simulateDefenseTick(defenders, offensePlayers, t, dt){
  const cfg = (typeof window !== 'undefined' && window.defenseConfig) ? window.defenseConfig : {};
  const baseSmooth = (typeof cfg.baseSmooth === 'number') ? cfg.baseSmooth : 1.0;
  const variability = (typeof cfg.variability === 'number') ? cfg.variability : 0.18;
  const maxDbMove = (typeof cfg.maxDbMove === 'number') ? cfg.maxDbMove : 8; // px per tick for DBs
  const engageDist = (typeof cfg.engageDist === 'number') ? cfg.engageDist : 64;

  // NEW: Enhanced defensive AI configuration parameters
  // Man coverage parameters
  cfg.manCoverageDistance = (typeof cfg.manCoverageDistance === 'number') ? cfg.manCoverageDistance : 25; // Closer coverage distance
  cfg.manReactionSpeed = (typeof cfg.manReactionSpeed === 'number') ? cfg.manReactionSpeed : 0.18; // Faster reaction to receiver movements
  cfg.manAnticipationFactor = (typeof cfg.manAnticipationFactor === 'number') ? cfg.manAnticipationFactor : 0.4; // Look ahead on receiver route
  cfg.manClosingSpeed = (typeof cfg.manClosingSpeed === 'number') ? cfg.manClosingSpeed : 1.3; // Speed multiplier when closing gap
  
  // Zone coverage parameters - ADJUSTED: Smaller zones closer to receiver routes
  cfg.zoneRadiusBase = (typeof cfg.zoneRadiusBase === 'number') ? cfg.zoneRadiusBase : 80; // REDUCED from 120 - CBs cover smaller, tighter zones
  cfg.zoneSafetyRadius = (typeof cfg.zoneSafetyRadius === 'number') ? cfg.zoneSafetyRadius : 140; // REDUCED from 180 - Safeties closer coverage
  cfg.zoneReactionSpeed = (typeof cfg.zoneReactionSpeed === 'number') ? cfg.zoneReactionSpeed : 0.20; // INCREASED from 0.15 - Faster zone reaction
  cfg.zoneDepthAdjustment = (typeof cfg.zoneDepthAdjustment === 'number') ? cfg.zoneDepthAdjustment : 0.8; // INCREASED from 0.6 - More depth adjustment
  cfg.zoneLateralDrift = (typeof cfg.zoneLateralDrift === 'number') ? cfg.zoneLateralDrift : 0.4; // INCREASED from 0.3 - More lateral movement toward routes
  
  // Route anticipation parameters
  cfg.routeAnticipationDistance = (typeof cfg.routeAnticipationDistance === 'number') ? cfg.routeAnticipationDistance : 80; // Distance to start anticipating
  cfg.routeJumpThreshold = (typeof cfg.routeJumpThreshold === 'number') ? cfg.routeJumpThreshold : 0.7; // Confidence threshold to jump a route
  cfg.pursuitAngleOptimization = (typeof cfg.pursuitAngleOptimization === 'number') ? cfg.pursuitAngleOptimization : 0.8; // Intercept angle efficiency

  // default tunables for DL/OL interactions (set on window.defenseConfig to override)
  cfg.rushSpeedPx = (typeof cfg.rushSpeedPx === 'number') ? cfg.rushSpeedPx : 140; // interior DL
  cfg.rushSpeedEdgePx = (typeof cfg.rushSpeedEdgePx === 'number') ? cfg.rushSpeedEdgePx : 110; // edge DL slower
  cfg.verticalBias = (typeof cfg.verticalBias === 'number') ? cfg.verticalBias : 1.05;
  cfg.dlStopMs = (typeof cfg.dlStopMs === 'number') ? cfg.dlStopMs : 5000;
  cfg.dlVibAmp = (typeof cfg.dlVibAmp === 'number') ? cfg.dlVibAmp : 4;
  cfg.dlVibFreq = (typeof cfg.dlVibFreq === 'number') ? cfg.dlVibFreq : 20;
  cfg.dlStopOffsetY = (typeof cfg.dlStopOffsetY === 'number') ? cfg.dlStopOffsetY : -8;
  cfg.olBlockRadius = (typeof cfg.olBlockRadius === 'number') ? cfg.olBlockRadius : 28;
  cfg.olBlockFactor = (typeof cfg.olBlockFactor === 'number') ? cfg.olBlockFactor : 0.22;
  cfg.olHoldIncreasePerSec = (typeof cfg.olHoldIncreasePerSec === 'number') ? cfg.olHoldIncreasePerSec : 0.6;
  
  // NEW: Left-side DL speed adjustment
  cfg.leftDlSpeedMultiplier = (typeof cfg.leftDlSpeedMultiplier === 'number') ? cfg.leftDlSpeedMultiplier : 0.75; // Make left DL slower

  // precompute OL list for blocker engagement
  const olPlayers = (offensePlayers || []).filter(p=>/OL|LT|LG|C|RG|RT|OT/.test(p.role) || /LT|LG|C|RG|RT|OT/.test(p.id));
  // ensure mapping exists (may be created at startPlay time via exported helper)
  if(typeof window.__olToDl === 'undefined'){
    // lazy-create mapping here as well
    const dlList = defenders.filter(d=>/(DE|DT|DL)/i.test(d.role));
    const map = new Map(); const dlToOl = new Map();
    olPlayers.forEach(ol => {
      let nearest = null; let nd = 1e9;
      dlList.forEach(dl => { const dist = Math.hypot(dl.x - ol.x, dl.y - ol.y); if(dist < nd){ nd = dist; nearest = dl; } });
      if(nearest){ map.set(ol.id, nearest.id); dlToOl.set(nearest.id, ol); }
    });
    window.__olToDl = map; window.__dlToOl = dlToOl;
    // initialize tick counters on DL
    dlList.forEach(dl => { dl.dlTicks = dl.dlTicks || 0; dl.blockFactor = dl.blockFactor || 1.0; dl._vibPhase = dl._vibPhase || (Math.random()*Math.PI*2); });
  }

  // move defenders based on behavior
  defenders.forEach(d=>{
    // reference to QB for use in multiple behavior branches
    const qb = (offensePlayers || []).find(o=>o.role==='QB');
    // If there is a plannedTrajectory, allow non-DL to follow it; force DL to ignore plannedTrajectory so they always rush the QB
    if(d.plannedTrajectory && d.plannedTrajectory.length>0){
      if(!/(DE|DT|DL)/i.test(d.role)){
        // non-DL follow planned trajectory
        d.trajProgress = Math.min(1, d.trajProgress + dt/1800); // ~1.8s full
        const idx = Math.floor(d.trajProgress*(d.plannedTrajectory.length-1));
        const pt = d.plannedTrajectory[idx];
        d.x += (pt.x - d.x)*0.28 * baseSmooth; d.y += (pt.y - d.y)*0.28 * baseSmooth;
        return;
      } else {
        // DL should not follow planned trajectories for zone behavior; clear to allow pursuit logic
        d.plannedTrajectory = [];
      }
    }

    // DL and rushers: force DL to use direct pursuit toward QB (disable zone logic for DL)
    const DEDTDLi = /(DE|DT|DL)/i;
    if(DEDTDLi.test(d.role) || (d.behavior && d.behavior.mode==='rush')){
      // qb defined at top of loop
      if(qb){
        // if play start < configured stop, stop DL at assigned OL and vibrate horizontally
        const stopDurationMs = (typeof cfg.dlStopMs === 'number') ? cfg.dlStopMs : 5000;
        const dlToOl = (typeof window !== 'undefined' && window.__dlToOl) ? window.__dlToOl : new Map();
        const assignedOl = dlToOl.get(d.id);
        const stoppingSet = (typeof window !== 'undefined' && window.__stoppingDLs) ? window.__stoppingDLs : null;
        const explicitStop = stoppingSet ? stoppingSet.has(d.id) : false;
        if(t < stopDurationMs && (assignedOl || explicitStop)){
          const stoppedX = assignedOl ? assignedOl.x : d.home.x;
          const stoppedY = assignedOl ? (assignedOl.y - (typeof cfg.dlStopOffsetY === 'number' ? cfg.dlStopOffsetY : 42)) : d.home.y;
          const amp = (typeof cfg.dlVibAmp === 'number') ? cfg.dlVibAmp : 4;
          const freq = (typeof cfg.dlVibFreq === 'number') ? cfg.dlVibFreq : 20;
          d._vibPhase = d._vibPhase || (Math.random()*Math.PI*2);
          d.x = Math.round(stoppedX + Math.sin((t*0.001*freq) + d._vibPhase) * amp);
          d.y += (stoppedY - d.y) * 0.6;
          d.blockFactor = d.blockFactor || Math.max(0.12, (typeof cfg.olBlockFactor === 'number' ? cfg.olBlockFactor : 0.22));
          return;
        }

        // after stop, DL pursue QB but slowed by OL engagement when close to assigned OL
        // find if any OL is assigned to this DL
        const olToDl = (typeof window !== 'undefined' && window.__olToDl) ? window.__olToDl : new Map();
        let engagedBy = null;
        olPlayers.forEach(ol => { try{ if(olToDl.get(ol.id) === d.id) engagedBy = ol; }catch(e){} });

        // update accumulated contact time
        if(engagedBy){ d.__olContactTime = (d.__olContactTime || 0) + dt/1000; } else { d.__olContactTime = Math.max(0, (d.__olContactTime || 0) - dt/1000*0.4); }

        // compute block multiplier
        let blockMult = 1.0;
        if(engagedBy){
          const hold = d.__olContactTime || 0;
          blockMult = Math.max(0.06, (typeof cfg.olBlockFactor === 'number' ? cfg.olBlockFactor : 0.22) - hold * (typeof cfg.olHoldIncreasePerSec === 'number' ? cfg.olHoldIncreasePerSec : 0.6));
          // minor push back when held long
          if(hold > 0.8 && engagedBy){ const push = 1.2 * Math.min(1, hold); d.x -= (engagedBy.x - d.x) / (Math.abs(engagedBy.x - d.x) + 1) * push; }
        }

        // compute base rush speed depending on edge/interior
        const isEdge = d.dlStyle === 'edge' || Math.abs(d.home.x - (FIELD_W/2)) > 170;
        const baseRush = isEdge ? cfg.rushSpeedEdgePx : cfg.rushSpeedPx;
        
        // ADJUSTMENT: Slow down left-side DL rush speed
        let rushMultiplier = 1.0;
        const isLeftSide = d.home.x < (FIELD_W * 0.5); // Left side of field
        if (isLeftSide && (isEdge || d.role === 'DL')) {
          rushMultiplier = cfg.leftDlSpeedMultiplier; // Configurable left-side DL speed reduction
        }
        
        // desired move and safety cap
        const desiredMove = baseRush * dt/1000 * (d.blockFactor || 1) * blockMult * rushMultiplier;
        const maxMove = Math.max(5, baseRush * dt/1000 * 1.2 * rushMultiplier);
        const move = Math.min(desiredMove, maxMove);

        // compute vector to QB and apply lateral slowdown for edge DL
        const dx = qb.x - d.x; const dy = qb.y - d.y; const dist = Math.max(1, Math.hypot(dx,dy));
        const lateralSlow = Math.max(0.5, 1 - Math.abs((d.home.x - FIELD_W/2)/420));
        const vBias = (typeof cfg.verticalBias === 'number') ? cfg.verticalBias : 1.05;
  d.x += dx/dist * move * lateralSlow * vBias;
  d.y += dy/dist * move * vBias;
  return;
      }
    } else if(d.behavior && d.behavior.mode==='man'){
      // IMPROVED Man coverage: follow assigned receiver with enhanced shadowing and anticipation
      const target = offensePlayers.find(o=>o.id===d.behavior.target);
      if(target){
        // OLD LOGIC: Simple follow with basic smoothing
        // const smooth = 0.12 * baseSmooth;
        // const rand = (Math.random()-0.5) * variability;
        // d.x += (target.x - d.x) * (smooth + rand);
        // d.y += (target.y - d.y) * (smooth + rand);
        
        // NEW LOGIC: Enhanced man coverage with route anticipation and tighter coverage
        const currentDistance = Math.hypot(target.x - d.x, target.y - d.y);
        const routeInfo = analyzeRoute(target);
        
        // Calculate target position based on anticipation and coverage distance
        let targetPosition;
        if (currentDistance > cfg.manCoverageDistance * 2) {
          // If too far behind, use pursuit angle for catch-up
          targetPosition = calculatePursuitAngle(d, target, cfg);
        } else {
          // Normal coverage: shadow with anticipation
          targetPosition = computeInterceptPoint(d, target, cfg.manAnticipationFactor);
        }
        
        // Adjust position based on route type for better leverage
        if (routeInfo.breakPoint && currentDistance < cfg.routeAnticipationDistance) {
          // Position to contest the break point
          const leverageX = routeInfo.breakPoint.x + (qb ? (qb.x - routeInfo.breakPoint.x) * 0.15 : 0);
          const leverageY = routeInfo.breakPoint.y + (qb ? (qb.y - routeInfo.breakPoint.y) * 0.15 : 0);
          targetPosition = { x: leverageX, y: leverageY };
        }
        
        // Calculate movement with enhanced reaction speed
        const dx = targetPosition.x - d.x;
        const dy = targetPosition.y - d.y;
        const dist = Math.hypot(dx, dy);
        
        // Speed adjustment based on distance and route type
        let moveSpeed = cfg.manReactionSpeed;
        if (currentDistance > cfg.manCoverageDistance) {
          moveSpeed *= cfg.manClosingSpeed; // Speed up when getting beat
        }
        if (routeInfo.type.includes('slant') || routeInfo.type.includes('quick')) {
          moveSpeed *= 1.4; // React faster to quick routes
        }
        
        // Apply movement with slight randomness but maintain tight coverage
        const smoothing = moveSpeed * baseSmooth;
        const rand = (Math.random() - 0.5) * (variability * 0.5); // Reduced randomness for more consistent coverage
        
        if (dist > 0) {
          d.x += (dx / dist) * Math.min(dist, maxDbMove * moveSpeed) + rand;
          d.y += (dy / dist) * Math.min(dist, maxDbMove * moveSpeed) + rand;
        }
        
        // Maintain leverage position relative to QB when possible
        if (qb && currentDistance < cfg.manCoverageDistance * 1.5) {
          const qbLeverageX = (target.x + qb.x) * 0.5;
          const qbLeverageY = (target.y + qb.y) * 0.5;
          const leverageDx = qbLeverageX - d.x;
          const leverageDy = qbLeverageY - d.y;
          d.x += leverageDx * 0.05; // Subtle adjustment toward leverage position
          d.y += leverageDy * 0.05;
        }
      }
    } else if(d.behavior && d.behavior.mode==='blitz'){
      // Blitzers (may be DL or LB): more aggressive rush toward QB
      const qb = offensePlayers.find(o=>o.role==='QB');
      if(qb){ d.x += (qb.x - d.x) * 0.18 * baseSmooth; d.y += (qb.y - d.y) * 0.25 * baseSmooth; }
    } else {
      // IMPROVED zone defenders: enhanced recognition and reaction to receivers entering/exiting zones
      const recs = offensePlayers.filter(o=> o.role && /WR|TE|RB|HB|A|H|S|T|NB|CB/.test(o.role) || /^[AHTS]$/.test(o.id));
      
      // OLD LOGIC: Basic threat radius and simple movement
      // let threatRadius = (d.role==='S'?180:(d.role==='LB'?140:110));
      // let nearest = null; let ndist = 1e9;
      // recs.forEach(r=>{ const dist = Math.hypot(r.x - d.x, r.y - d.y); if(dist < ndist){ ndist = dist; nearest = r; } });
      
      // NEW LOGIC: Enhanced zone coverage with better spatial awareness - ADJUSTED for closer coverage
      let zoneRadius = d.role === 'S' ? cfg.zoneSafetyRadius : cfg.zoneRadiusBase;
      if (d.role === 'LB') zoneRadius = cfg.zoneRadiusBase * 1.0; // INCREASED from 0.85 - LBs cover wider area
      if (d.role === 'CB') zoneRadius = cfg.zoneRadiusBase * 0.9; // INCREASED from 0.75 - CBs cover slightly wider to catch more routes
      
      // Find receivers in or entering zone with route analysis
      let primaryThreat = null;
      let primaryThreatScore = 0;
      
      recs.forEach(r => {
        const currentDist = Math.hypot(r.x - d.x, r.y - d.y);
        const routeInfo = analyzeRoute(r);
        
        // Calculate if receiver is in zone or projected to enter zone
        let inZone = currentDist <= zoneRadius;
        let enteringZone = false;
        
        if (!inZone && r.route && r.route.length > 1) {
          // Check if route will bring receiver into zone - ENHANCED detection range for CBs
          const futurePoint = computeInterceptPoint(d, r, 0.4); // INCREASED from 0.3 - look further ahead
          const futureDist = Math.hypot(futurePoint.x - d.x, futurePoint.y - d.y);
          const detectionMultiplier = d.role === 'CB' ? 1.5 : 1.2; // CBs detect entering receivers from further away
          enteringZone = futureDist < zoneRadius * detectionMultiplier;
        }
        
        if (inZone || enteringZone) {
          // Score threat based on multiple factors
          let threatScore = 1.0;
          
          // Distance factor (closer = higher threat)
          threatScore *= Math.max(0.2, 1.0 - (currentDist / zoneRadius));
          
          // Route depth factor (deeper routes = higher threat for safeties)
          if (d.role === 'S' && routeInfo.depth > 60) threatScore *= 1.4;
          if (d.role === 'CB' && routeInfo.depth < 80) threatScore *= 1.3;
          
          // Route type factor
          if (routeInfo.type.includes('post') || routeInfo.type.includes('deep')) threatScore *= 1.3;
          if (routeInfo.type.includes('slant') && d.role === 'LB') threatScore *= 1.2;
          if (routeInfo.type.includes('out') && d.role === 'CB') threatScore *= 1.4;
          
          // QB position factor (receivers between defender and QB are higher threat)
          if (qb) {
            const receiverToQB = Math.hypot(r.x - qb.x, r.y - qb.y);
            const defenderToQB = Math.hypot(d.x - qb.x, d.y - qb.y);
            if (receiverToQB < defenderToQB) threatScore *= 1.2;
          }
          
          if (threatScore > primaryThreatScore) {
            primaryThreatScore = threatScore;
            primaryThreat = r;
          }
        }
      });
      
      if (primaryThreat && primaryThreatScore > 0) {
        const routeInfo = analyzeRoute(primaryThreat);
        const currentDist = Math.hypot(primaryThreat.x - d.x, primaryThreat.y - d.y);
        
        // Calculate target position based on route type and zone responsibility
        let targetPosition = { x: primaryThreat.x, y: primaryThreat.y };
        
        // For crossing routes, position to contest the route rather than chase
        if (routeInfo.type.includes('in') || routeInfo.type.includes('out')) {
          if (routeInfo.breakPoint) {
            targetPosition = routeInfo.breakPoint;
          } else {
            // Anticipate the crossing pattern
            const futurePoint = computeInterceptPoint(d, primaryThreat, cfg.zoneLateralDrift);
            targetPosition = futurePoint;
          }
        }
        
        // For deep routes, safeties should get depth and leverage
        if (d.role === 'S' && routeInfo.depth > 80) {
          const leverageX = primaryThreat.x + (qb ? (qb.x - primaryThreat.x) * 0.2 : 0);
          const leverageY = Math.min(primaryThreat.y, d.home.y - 40); // Maintain depth
          targetPosition = { x: leverageX, y: leverageY };
        }
        
        // For CBs on out routes, position on outside shoulder
        if (d.role === 'CB' && routeInfo.type.includes('out')) {
          const isLeftCB = d.home.x < FIELD_W * 0.5;
          const shoulderOffset = isLeftCB ? -15 : 15;
          targetPosition.x += shoulderOffset;
        }
        
        // Apply zone movement with appropriate speed
        const dx = targetPosition.x - d.x;
        const dy = targetPosition.y - d.y;
        const dist = Math.hypot(dx, dy);
        
        // Don't abandon zone completely - limit movement from home position
        const homeDistance = Math.hypot(d.x - d.home.x, d.y - d.home.y);
        const maxZoneDeviation = zoneRadius * 1.0; // INCREASED from 0.8 - Allow more movement toward threats
        
        let moveSpeed = cfg.zoneReactionSpeed;
        if (currentDist < zoneRadius * 0.6) moveSpeed *= 1.3; // Speed up when threat is close
        if (routeInfo.type.includes('slant')) moveSpeed *= 1.4; // React faster to quick routes
        
        // ENHANCEMENT: CBs react even faster to threats in their zone
        if (d.role === 'CB' && currentDist < zoneRadius) {
          moveSpeed *= 1.5; // CBs are 50% faster when receiver is in their zone
        }
        
        if (homeDistance < maxZoneDeviation && dist > 0) {
          d.x += (dx / dist) * Math.min(dist, maxDbMove * moveSpeed);
          d.y += (dy / dist) * Math.min(dist, maxDbMove * moveSpeed);
        } else {
          // If at zone boundary, bias movement back toward home
          const homeX = d.home.x - d.x;
          const homeY = d.home.y - d.y;
          d.x += homeX * 0.08 + (dx / dist) * Math.min(dist, maxDbMove * moveSpeed * 0.6);
          d.y += homeY * 0.08 + (dy / dist) * Math.min(dist, maxDbMove * moveSpeed * 0.6);
        }
        
        // Depth adjustment based on route patterns
        if (d.role === 'S' || d.role === 'CB') {
          if (routeInfo.depth > 60 && routeInfo.type !== 'comeback') {
            d.y -= cfg.zoneDepthAdjustment; // Get depth against deep routes
          } else if (routeInfo.type.includes('slant') || routeInfo.depth < 30) {
            d.y += cfg.zoneDepthAdjustment * 0.5; // Come up against short routes
          }
        }
      } else {
        // No immediate threat: maintain zone integrity with controlled patrol
        // OLD LOGIC: Large patrol circles that could cause over-rotation
        // const angle = (t*0.001 + d.home.x*0.0003 + d.home.y*0.0002);
        // const radius = 30 + (d.role==='S'?20:0);
        // const tx = d.home.x + Math.cos(angle)*radius;
        // const ty = d.home.y + Math.sin(angle)*radius*0.6;
        
        // NEW LOGIC: Smaller, more controlled patrol with QB awareness
        const patrolRadius = d.role === 'S' ? 25 : 20;
        const angle = (t * 0.0008 + d.home.x * 0.0002 + d.home.y * 0.0001); // Slower patrol
        
        let tx = d.home.x + Math.cos(angle) * patrolRadius;
        let ty = d.home.y + Math.sin(angle) * patrolRadius * 0.4; // Less vertical movement
        
        // Bias patrol toward QB if no immediate threats
        if (qb) {
          const qbDirection = Math.atan2(qb.y - d.home.y, qb.x - d.home.x);
          tx += Math.cos(qbDirection) * 8;
          ty += Math.sin(qbDirection) * 8;
        }
        
        // Apply smaller smoothing for more stable positioning
        d.x += (tx - d.x) * 0.04 * baseSmooth;
        d.y += (ty - d.y) * 0.04 * baseSmooth;
      }
    }

    // --- Route end boundary clamp for safeties and route-running defenders ---
    try{
      const pad = 4; // pixels padding from exact border
      let clamped = false;
      if(d.role === 'S' || (d.plannedTrajectory && d.plannedTrajectory.length>0) || (d.behavior && d.behavior.mode==='man')){
        if(d.x < pad){ d.x = pad; clamped = true; }
        if(d.x > FIELD_W - pad){ d.x = FIELD_W - pad; clamped = true; }
        if(d.y < pad){ d.y = pad; clamped = true; }
        if(d.y > FIELD_H - pad){ d.y = FIELD_H - pad; clamped = true; }
        if(clamped){
          d.routeComplete = true;
          d.plannedTrajectory = [];
        }
      }
    }catch(e){ /* defensive clamp should not break simulation */ }
  });

  // --- Offensive receiver route boundary clamp (prevent S from disappearing at edges) ---
  try{
    const sPlayer = offensePlayers.find(o => o.role === 'S' || o.id === 'S');
    if(sPlayer){
      let hit = false;
      if(typeof sPlayer.x === 'number'){
        if(sPlayer.x < 0){ sPlayer.x = 0; hit = true; }
        if(sPlayer.x > FIELD_W){ sPlayer.x = FIELD_W; hit = true; }
      }
      if(typeof sPlayer.y === 'number'){
        if(sPlayer.y < 0){ sPlayer.y = 0; hit = true; }
        if(sPlayer.y > FIELD_H){ sPlayer.y = FIELD_H; hit = true; }
      }
      if(hit){
        sPlayer.routeComplete = true;
        if(sPlayer.route) sPlayer.route = null;
      }
    }
  }catch(e){ /* safe guard */ }
}

// Create a simple defensive planned trajectory for zone/man/blitz based on play routes
// optional: explicitTrajectories is an object mapping formationName -> array of trajectories per defender (by index)
export function planDefensiveTrajectories(defenders, offensePlayers, canvasW, canvasH, formationName=''){
  // deterministically generate trajectories per formationName
  // defenders: array with d.home{x,y} and d.role; offensePlayers available for targeting
  // compute offensive line Y from offense players (average of OL)
  const olPlayers = offensePlayers.filter(p=>p.role==='OL');
  const olY = olPlayers.length ? Math.round(olPlayers.reduce((s,p)=>s+p.y,0)/olPlayers.length) : Math.round(canvasH*0.48);

  defenders.forEach((d, idx)=>{
    d.plannedTrajectory = [];
    d.trajProgress = 0;
    // if this defender should start above the OL, nudge their home/current Y
    const forcedAbove = new Set(['D3','D4','D5','D6']);
    if(forcedAbove.has(d.id) || d.role==='DL' || d.role==='LB'){
      const targetY = Math.max(8, olY - 48);
      if(d.home && d.home.y > targetY) d.home.y = targetY;
      if(d.y > targetY) d.y = targetY;
    }
    // Helper to generate linear interpolated trajectory between points
    const makeLinear = (pts, steps=40)=>{
      const out = [];
      for(let i=0;i<steps;i++){
        const t = i/(steps-1);
        // simple multi-segment lerp
        if(pts.length===1){ out.push({x:pts[0].x, y:pts[0].y}); continue; }
        const seg = Math.min(pts.length-2, Math.floor(t*(pts.length-1)));
        const localT = (t*(pts.length-1)) - seg;
        const a = pts[seg], b = pts[seg+1];
        out.push({x: a.x + (b.x-a.x)*localT, y: a.y + (b.y-a.y)*localT});
      }
      return out;
    };

    if(formationName === 'Man'){
      // follow assigned receiver route closely with a small fixed offset based on defender index
      if(d.behavior && d.behavior.mode==='man'){
        const target = offensePlayers.find(o=>o.id===d.behavior.target);
        if(target && target.route){
          const offsetX = (idx%2===0)? -12 : 12; const offsetY = 6 + (idx%3);
          const pts = target.route.map(pt=>({x:pt.x + offsetX, y:pt.y + offsetY}));
          d.plannedTrajectory = makeLinear(pts, 40);
          return;
        }
      }
      // fallback: small patrol around current (already nudged) home
      const patrol = [];
      for(let i=0;i<40;i++){ const ang = (i/40)*Math.PI*2; patrol.push({x:d.home.x + Math.cos(ang)*28, y:d.home.y + Math.sin(ang)*12}); }
      d.plannedTrajectory = patrol;
      return;
    }

    if(formationName === 'Blitz'){
      // choose blitzers deterministically: lowest x distance to center
      const pool = defenders.filter(x=> x.role==='DL' || x.role==='LB');
      pool.sort((a,b)=> (Math.hypot(a.x-500,a.y-200) - Math.hypot(b.x-500,b.y-200)) );
      const blitzerIds = pool.slice(0,2).map(x=>x.id);
      if(blitzerIds.includes(d.id)){
        const qb = offensePlayers.find(o=>o.role==='QB');
        if(qb){
          const startY = d.y < olY - 40 ? d.y : (olY - 44);
          const mid = {x:(d.x+qb.x)/2, y:(startY+qb.y)/2 - 60};
          const pts = [{x:d.x,y:startY}, mid, {x:qb.x, y:qb.y+10}];
          d.plannedTrajectory = makeLinear(pts, 40);
          return;
        }
      }
      // non-blitzers do zone arcs with slightly outward bias
      const arc = [];
      for(let i=0;i<40;i++){ const ang = (i/40)*Math.PI*2; arc.push({x:d.home.x + Math.cos(ang)*36, y:d.home.y + Math.sin(ang)*16}); }
      d.plannedTrajectory = arc;
      return;
    }

    if(formationName === 'Cover 2' || formationName === 'Cover 3'){
      // Safety/CB zone drops: generate a backwards then outward path to simulate deep zones
      if(d.role === 'CB'){
        const startY = d.y < olY - 40 ? d.y : (olY - 48);
        const pts = [ {x:d.x,y:startY}, {x:d.x + (d.x<canvasW/2? -40: 40), y:startY - 30}, {x:d.x + (d.x<canvasW/2? -80: 80), y:startY - 140} ];
        d.plannedTrajectory = makeLinear(pts, 40);
        return;
      }
      if(d.role === 'S'){
        // safeties drop deep to middle/outside depending on formation
        const dir = (formationName==='Cover 2')? 0 : (d.home.x < canvasW/2? -1 : 1);
        const startY = d.y < olY - 40 ? d.y : (olY - 52);
        const pts = [ {x:d.x,y:startY}, {x:d.x + dir*10, y:startY - 40}, {x:d.x + dir*40, y:startY - 160} ];
        d.plannedTrajectory = makeLinear(pts, 40);
        return;
      }
      if(d.role === 'LB'){
        // drop into underneath zones (slight forward then lateral)
        const startY = d.y < olY - 40 ? d.y : (olY - 44);
        const pts = [ {x:d.x,y:startY}, {x:d.x + (idx%2? -20: 20), y:startY + 20}, {x:d.x + (idx%2? -60: 60), y:startY + 60} ];
        d.plannedTrajectory = makeLinear(pts, 40);
        return;
      }
      // DL: push forward then stall near pocket edge
      if(d.role === 'DL'){
        const startY = d.y < olY - 40 ? d.y : (olY - 44);
        const pts = [ {x:d.x,y:startY}, {x:d.x + (d.home.x<canvasW/2? 20:-20), y:startY + 40}, {x:d.x + (d.home.x<canvasW/2? 40:-40), y:startY + 80} ];
        d.plannedTrajectory = makeLinear(pts, 40);
        return;
      }
    }

    // default: short patrol arc
    const traj = [];
    for(let i=0;i<40;i++){ const ang = (i/40)*Math.PI*2; traj.push({x:d.home.x + Math.cos(ang)*30, y:d.home.y + Math.sin(ang)*14}); }
    d.plannedTrajectory = traj;
  });
}

// Helper to create OL->DL and DL->OL mappings on window for immediate access at startPlay
function ensureOlDlMapping(defenders, offensePlayers){
  const olPlayers = (offensePlayers || []).filter(p=>/OL|LT|LG|C|RG|RT|OT/.test(p.role) || /LT|LG|C|RG|RT|OT/.test(p.id));
  const dlList = defenders.filter(d=>/(DE|DT|DL)/i.test(d.role));
  const map = new Map(); const dlToOl = new Map();
  olPlayers.forEach(ol => {
    let nearest = null; let nd = 1e9;
    dlList.forEach(dl => { const dist = Math.hypot(dl.x - ol.x, dl.y - ol.y); if(dist < nd){ nd = dist; nearest = dl; } });
    if(nearest){ map.set(ol.id, nearest.id); dlToOl.set(nearest.id, ol); }
  });
  window.__olToDl = map; window.__dlToOl = dlToOl;
  // initialize tick counters and vibPhase on DL
  dlList.forEach(dl => { dl.dlTicks = dl.dlTicks || 0; dl.blockFactor = dl.blockFactor || 1.0; dl._vibPhase = dl._vibPhase || (Math.random()*Math.PI*2); });
}

// expose on window to be callable from main startPlay
try{ if(typeof window !== 'undefined') window.__ensureOlToDl = ()=> ensureOlDlMapping(window.__defendersRef || [], window.__offenseRef || []); }catch(e){}

// NEW: Expose defensive configuration function for easy tuning
export function setDefenseConfig(config) {
  if (typeof window !== 'undefined') {
    window.defenseConfig = { ...window.defenseConfig, ...config };
  }
}

// NEW: Get current defensive configuration
export function getDefenseConfig() {
  if (typeof window !== 'undefined' && window.defenseConfig) {
    return { ...window.defenseConfig };
  }
  return {};
}

// NEW: Reset to default defensive configuration
export function resetDefenseConfig() {
  if (typeof window !== 'undefined') {
    window.defenseConfig = {};
  }
}

// NEW: Clear all defensive memory and cached states
export function clearDefensiveMemory() {
  if (typeof window !== 'undefined') {
    // Clear DL-OL mappings
    delete window.__olToDl;
    delete window.__dlToOl;
    delete window.__stoppingDLs;
    
    // Clear simulation references
    delete window.__defendersRef;
    delete window.__offenseRef;
    delete window.__playStartTime;
    delete window.__simT;
    delete window.__externalDefenseSim;
    
    // Reset defense config to ensure fresh state
    window.defenseConfig = {};
  }
}

// NEW: Debug function to analyze current defensive coverage
export function analyzeCoverage(defenders, offensePlayers) {
  const analysis = {
    totalDefenders: defenders.length,
    manCoverage: [],
    zoneCoverage: [],
    rushers: [],
    uncoveredReceivers: [],
    coverageGaps: []
  };
  
  const receivers = offensePlayers.filter(o => o.role && /WR|TE|RB|HB/.test(o.role));
  
  defenders.forEach(d => {
    const info = {
      id: d.id,
      role: d.role,
      behavior: d.behavior?.mode || 'unknown',
      position: { x: Math.round(d.x), y: Math.round(d.y) }
    };
    
    if (d.behavior?.mode === 'man') {
      const target = offensePlayers.find(o => o.id === d.behavior.target);
      info.target = target ? target.id : 'none';
      info.distance = target ? Math.round(Math.hypot(target.x - d.x, target.y - d.y)) : 0;
      analysis.manCoverage.push(info);
    } else if (d.behavior?.mode === 'zone') {
      info.zoneType = d.behavior.zoneType || 'standard';
      info.homeDistance = Math.round(Math.hypot(d.x - d.home.x, d.y - d.home.y));
      analysis.zoneCoverage.push(info);
    } else if (d.behavior?.mode === 'rush' || d.behavior?.mode === 'blitz') {
      analysis.rushers.push(info);
    }
  });
  
  // Find uncovered receivers
  const coveredReceiverIds = analysis.manCoverage.map(d => d.target).filter(id => id !== 'none');
  receivers.forEach(r => {
    if (!coveredReceiverIds.includes(r.id)) {
      const nearestDefender = defenders.reduce((nearest, d) => {
        if (d.behavior?.mode === 'zone') {
          const dist = Math.hypot(r.x - d.x, r.y - d.y);
          if (!nearest || dist < nearest.distance) {
            return { defender: d.id, distance: dist };
          }
        }
        return nearest;
      }, null);
      
      analysis.uncoveredReceivers.push({
        id: r.id,
        role: r.role,
        position: { x: Math.round(r.x), y: Math.round(r.y) },
        nearestZoneDefender: nearestDefender
      });
    }
  });
  
  return analysis;
}
