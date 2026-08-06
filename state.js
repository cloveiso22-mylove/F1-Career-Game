"use strict";

// 02. Runtime state, utilities and persistence
// Owns state shape, save migrations, seeded randomness and tiny DOM helpers.
// ============================================================

let state = null;
let pendingAction = null;
let customDraft = null;
const $ = id => document.getElementById(id);

function clamp(n,min,max){return Math.max(min,Math.min(max,n));}
function random(){
  state.seed = (state.seed * 1664525 + 1013904223) >>> 0;
  return state.seed / 4294967296;
}
function realDrivers(){
  if(state?.aiDrivers)return Object.values(state.aiDrivers).filter(d=>!d.retired);
  const profiles=state?.driverProfiles||{};
  return drivers.map(d=>({...d,...(profiles[d.id]||{}),driverType:"real"}));
}
function allDrivers(){const roster=realDrivers();return state?.customDriver?[...roster,state.customDriver]:roster;}
function driver(id){return allDrivers().find(d=>d.id===id)||drivers.find(d=>d.id===id);}
function initialRealDriverProfiles(){
  const ages=typeof REAL_DRIVER_AGES_2026!=="undefined"?REAL_DRIVER_AGES_2026:{};
  return Object.fromEntries(drivers.map(d=>[d.id,{age:ages[d.id]??28,rating:d.rating,experience:d.experience,consistency:d.consistency,retirementPending:false}]));
}
function stableStateNumber(...parts){
  let h=2166136261;
  for(const ch of parts.join("|")){h^=ch.charCodeAt(0);h=Math.imul(h,16777619);}
  return (h>>>0)/4294967296;
}
function initialAIDrivers(profiles=initialRealDriverProfiles()){
  return Object.fromEntries(drivers.map(d=>[d.id,{...d,...(profiles[d.id]||{}),driverType:"real",retired:false,careerWins:0,careerTitles:0,teamsDriven:[d.team]}]));
}
function initialAIContracts(year=2026,registry=initialAIDrivers()){
  return Object.fromEntries(Object.values(registry).map(d=>[d.id,{driverId:d.id,teamId:d.team,startYear:year,endYear:year+1+Math.floor(stableStateNumber("contract",d.id,year)*3)}]));
}
function racingDrivers(){return allDrivers().filter(d=>rosterTeam(d.id));}
function baseDriverTeams(){
  const map=Object.fromEntries(drivers.map(d=>[d.id,d.team]));
  if(state?.customDriver)map[state.customDriver.id]=state.teamId||state.customDriver.team||null;
  return map;
}
function emptySeasonDriverStat(d){return {id:d.id,teamId:state?.driverTeams?.[d.id]??d.team??null,starts:0,wins:0,podiums:0,dnfs:0,bestFinish:null};}
function initializeSeasonTracking(complete=true){
  if(!state||state.careerMode!=="custom")return;
  state.seasonDriverStats=Object.fromEntries(allDrivers().map(d=>[d.id,emptySeasonDriverStat(d)]));
  state.seasonRaceHistory=[];
  state.seasonHistoryComplete=complete;
}
function ensureSeasonTracking(){
  if(!state||state.careerMode!=="custom")return;
  state.seasonDriverStats=state.seasonDriverStats||{};
  allDrivers().forEach(d=>{if(!state.seasonDriverStats[d.id])state.seasonDriverStats[d.id]=emptySeasonDriverStat(d);});
  state.seasonRaceHistory=state.seasonRaceHistory||[];
  if(typeof state.seasonHistoryComplete!=="boolean")state.seasonHistoryComplete=false;
}
function showView(id){document.querySelectorAll(".view").forEach(v=>v.classList.toggle("active",v.id===id));window.scrollTo(0,0);}
function setTheme(teamId){document.documentElement.style.setProperty("--team",teams[teamId]?.color||"#58d3ff");}
const TEAM_PERFORMANCE_KEYS=["base","speed","tyre","reliability","strategy"];
function effectiveTeam(teamId){
  const base=teams[teamId];
  if(!base)return null;
  const form=state?.teamForm?.[teamId]||{};
  const merged={...base,form};
  TEAM_PERFORMANCE_KEYS.forEach(k=>merged[k]=clamp(Math.round((base[k]||0)+(form[k]||0)),k==="base"?55:45,k==="base"?96:99));
  return merged;
}
function playerBaseStats(teamId){
  const t=effectiveTeam(teamId);
  return {
    speed:clamp(t.speed+PLAYER_PERFORMANCE_BASE_OFFSET,45,PLAYER_PERFORMANCE_CAP),
    tyre:clamp(t.tyre+PLAYER_PERFORMANCE_BASE_OFFSET,45,PLAYER_PERFORMANCE_CAP),
    // Reliability describes the shared car package. The player and their AI
    // teammate must start from the same mechanical-failure baseline.
    reliability:clamp(t.reliability,45,PLAYER_PERFORMANCE_CAP),
    strategy:clamp(t.strategy+PLAYER_PERFORMANCE_BASE_OFFSET,45,PLAYER_PERFORMANCE_CAP)
  };
}
function normalizeStatsObject(stats){
  if(!stats)return stats;
  ["speed","tyre","reliability","strategy"].forEach(k=>stats[k]=clamp(Math.round(stats[k]||45),45,PLAYER_PERFORMANCE_CAP));
  stats.trust=clamp(Math.round(stats.trust??72),45,PLAYER_TRUST_CAP);
  stats.risk=clamp(Math.round(stats.risk||0),0,30);
  return stats;
}
function teamFormSummary(teamId){
  const form=state?.teamForm?.[teamId];
  if(!form)return "";
  const parts=TEAM_PERFORMANCE_KEYS.filter(k=>form[k]).map(k=>`${{base:"基础",speed:"速度",tyre:"轮胎",reliability:"可靠",strategy:"策略"}[k]} ${form[k]>0?"+":""}${form[k]}`);
  return parts.length?`${form.note||"年度技术状态变化"}：${parts.join(" · ")}`:(form.note||"");
}
function save(){if(state)localStorage.setItem(SAVE_KEY,JSON.stringify(state));updateContinue();}
function isClassicCareer(value=state){return value?.careerMode==="real";}
function updateContinue(){
  const raw=localStorage.getItem(SAVE_KEY),button=$("continueBtn");
  button.classList.toggle("hidden",!raw);
  if(!raw)return;
  try{const saved=JSON.parse(raw);button.textContent=saved.retired||saved.phase==="retired"?"查看退役名人堂":isClassicCareer(saved)?"继续经典生涯（兼容模式）":"继续上次进度";}
  catch{button.textContent="继续上次进度";}
}
function migrateState(saved){
  if(!saved)return null;
  if((saved.version||1)<3){
    // Legacy saves used ten races. Preserve their chronological position;
    // newly inserted rounds that already passed are skipped.
    const legacyNextRace=[0,1,2,4,6,9,10,13,16,17,22];
    if(saved.phase==="season")saved.raceIndex=legacyNextRace[clamp(saved.raceIndex||0,0,10)];
    saved.version=3;
  }
  if((saved.version||1)<4){
    const map=baseDriverTeams();
    if(saved.driverId&&saved.teamId)map[saved.driverId]=saved.teamId;
    if(saved.swapDriverId&&saved.originTeam)map[saved.swapDriverId]=saved.originTeam;
    saved.driverTeams=map;
    saved.marketOffers=null;
    saved.currentContract=null;
    saved.version=4;
  }
  if((saved.version||1)<5){
    saved.negotiations=null;
    saved.version=5;
  }
  if((saved.version||1)<6){
    saved.careerMode=saved.careerMode||"real";
    saved.customDriver=saved.customDriver||null;
    saved.version=6;
  }
  if((saved.version||1)<7){
    if(saved.careerMode==="custom"&&saved.customDriver&&(saved.career?.seasons||0)===0){
      ["rating","experience","consistency"].forEach(k=>saved.customDriver[k]=clamp(saved.customDriver[k]||0,0,82));
    }
    saved.version=7;
  }
  if((saved.version||1)<8){
    saved.teamForm=saved.teamForm||{};
    saved.version=8;
  }
  if((saved.version||1)<9){
    saved.seasonTrustGain=saved.seasonTrustGain||0;
    saved.pointsStreak=saved.pointsStreak||0;
    saved.version=9;
  }
  if((saved.version||1)<10){
    saved.legacyMode=saved.careerMode==="real";
    saved.version=10;
  }
  if((saved.version||1)<11){
    saved.career=saved.career||{seasons:0,titles:0,totalWins:0,totalPodiums:0,records:[]};
    saved.career.seasonArchives=saved.career.seasonArchives||[];
    if(saved.careerMode==="custom"){
      saved.seasonDriverStats=saved.seasonDriverStats||{};
      saved.seasonRaceHistory=saved.seasonRaceHistory||[];
      saved.seasonHistoryComplete=(saved.phase==="development"||saved.phase==="team"||(saved.phase==="season"&&(saved.raceIndex||0)===0))&&!(saved.career.records||[]).some(r=>r.year===saved.seasonYear);
    }
    saved.version=11;
  }
  if((saved.version||1)<12){
    if(saved.careerMode==="custom"){
      saved.driverProfiles=initialRealDriverProfiles();
      saved.lifecycleLog=saved.lifecycleLog||[];
      saved.retirementAnnounced=!!saved.retirementAnnounced;
      saved.retirementSeason=saved.retirementSeason||null;
      saved.retired=!!saved.retired;
      if(saved.customDriver&&!Number.isFinite(saved.customDriver.age)){
        saved.ageConfirmationRequired=true;
        const defaults={karting:18,f2:20,sim:22,sponsor:24,endurance:28};
        saved.suggestedAge=clamp((defaults[saved.customDriver.backgroundId]||20)+(saved.career?.seasons||0),18,44);
      }
    }
    saved.version=12;
  }
  if((saved.version||1)<13){
    if(saved.careerMode==="custom"){
      saved.aiDrivers=initialAIDrivers(saved.driverProfiles||initialRealDriverProfiles());
      saved.aiContracts=initialAIContracts(saved.seasonYear||2026,saved.aiDrivers);
      saved.freeAgentIds=Object.keys(saved.aiDrivers).filter(id=>!saved.driverTeams?.[id]);
      saved.rookiePool=[];
      saved.championRetirees=[];
      saved.offseasonReports=[];
      saved.pendingOffseasonReport=null;
      saved.offseasonResolvedYear=null;
      saved.hallArchivePending=!!saved.retired;
    }
    saved.version=13;
  }
  if((saved.version||1)<14){
    if(saved.careerMode==="custom"){
      saved.activeWeekend=null;
      saved.weekendPlanYear=null;
      saved.weekendPlans={};
    }
    saved.version=14;
  }
  saved.seasonYear=saved.seasonYear||2026;
  saved.career=saved.career||{seasons:0,titles:0,totalWins:0,totalPodiums:0,records:[]};
  saved.career.records=saved.career.records||[];
  saved.career.seasonArchives=saved.career.seasonArchives||[];
  saved.lastSeasonReview=saved.lastSeasonReview||null;
  saved.seasonCompletedYear=saved.seasonCompletedYear||null;
  saved.driverTeams=saved.driverTeams||baseDriverTeams();
  saved.marketOffers=saved.marketOffers||null;
  saved.currentContract=saved.currentContract||null;
  saved.negotiations=saved.negotiations||null;
  saved.teamForm=saved.teamForm||{};
  saved.careerMode=saved.careerMode||"real";
  saved.legacyMode=saved.careerMode==="real";
  saved.customDriver=saved.customDriver||null;
  saved.seasonTrustGain=clamp(Math.round(saved.seasonTrustGain||0),0,10);
  saved.pointsStreak=clamp(Math.round(saved.pointsStreak||0),0,2);
  if(saved.customDriver){
    saved.customDriver.growthPoints=saved.customDriver.growthPoints||0;
    saved.customDriver.growthLog=saved.customDriver.growthLog||[];
  }
  if(saved.careerMode==="custom"){
    saved.driverProfiles=saved.driverProfiles||initialRealDriverProfiles();
    const initialProfiles=initialRealDriverProfiles();
    drivers.forEach(d=>{saved.driverProfiles[d.id]={...initialProfiles[d.id],...(saved.driverProfiles[d.id]||{})};});
    saved.lifecycleLog=saved.lifecycleLog||[];
    saved.retirementAnnounced=!!saved.retirementAnnounced;
    saved.retirementSeason=saved.retirementSeason||null;
    saved.retired=!!saved.retired;
    if(saved.retired)saved.phase="retired";
    saved.aiDrivers=saved.aiDrivers||initialAIDrivers(saved.driverProfiles);
    saved.aiContracts=saved.aiContracts||initialAIContracts(saved.seasonYear,saved.aiDrivers);
    saved.freeAgentIds=saved.freeAgentIds||Object.keys(saved.aiDrivers).filter(id=>!saved.driverTeams?.[id]&&!saved.aiDrivers[id].retired);
    saved.rookiePool=saved.rookiePool||[];
    saved.championRetirees=saved.championRetirees||[];
    saved.offseasonReports=saved.offseasonReports||[];
    saved.pendingOffseasonReport=saved.pendingOffseasonReport||null;
    saved.offseasonResolvedYear=saved.offseasonResolvedYear||null;
    saved.activeWeekend=saved.activeWeekend||null;
    saved.weekendPlanYear=saved.weekendPlanYear||null;
    saved.weekendPlans=saved.weekendPlans||{};
    saved.hallArchivePending=!!saved.hallArchivePending;
    saved.hallArchiveId=saved.hallArchiveId||null;
    saved.hallArchiveError=saved.hallArchiveError||null;
    saved.hallArchiveNotice=saved.hallArchiveNotice||null;
    Object.values(saved.aiDrivers).forEach(d=>{d.driverType=d.driverType||"real";d.retired=!!d.retired;d.teamsDriven=d.teamsDriven||[d.team].filter(Boolean);d.careerWins=d.careerWins||0;d.careerTitles=d.careerTitles||0;});
  }
  if(saved.customDriver&&saved.driverTeams)saved.driverTeams[saved.customDriver.id]=saved.teamId||saved.customDriver.team||saved.driverTeams[saved.customDriver.id];
  saved.stats=normalizeStatsObject(saved.stats);
  saved.points=saved.points||{};
  if(saved.driverId&&!Object.prototype.hasOwnProperty.call(saved.points,saved.driverId))saved.points[saved.driverId]=0;
  if(saved.careerMode==="custom"){
    saved.seasonDriverStats=saved.seasonDriverStats||{};
    const roster=[...Object.values(saved.aiDrivers||initialAIDrivers(saved.driverProfiles)),...(saved.customDriver?[saved.customDriver]:[])];
    roster.forEach(d=>{if(!saved.seasonDriverStats[d.id])saved.seasonDriverStats[d.id]={id:d.id,teamId:saved.driverTeams?.[d.id]??d.team??null,starts:0,wins:0,podiums:0,dnfs:0,bestFinish:null};});
    const playerSeason=saved.seasonDriverStats[saved.driverId];
    if(playerSeason&&(saved.raceIndex||0)>0&&playerSeason.starts===0){playerSeason.starts=saved.raceIndex||0;playerSeason.wins=saved.wins||0;playerSeason.podiums=saved.podiums||0;playerSeason.dnfs=saved.dnfs||0;}
    saved.seasonRaceHistory=saved.seasonRaceHistory||[];
    if(typeof saved.seasonHistoryComplete!=="boolean")saved.seasonHistoryComplete=false;
  }
  return saved;
}
function load(){try{return migrateState(JSON.parse(localStorage.getItem(SAVE_KEY)));}catch{return null;}}
