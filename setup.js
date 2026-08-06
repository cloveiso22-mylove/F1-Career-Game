"use strict";

// 03. Career setup and roster management
// New careers always use a custom driver. Reality-driver careers remain
// loadable only through legacy saves.
// ============================================================

function beginSetup(){beginCustomSetup();}
function beginCustomSetup(){
  state=null;customDraft={backgroundId:"f2",adds:{rating:0,experience:0,consistency:0}};
  $("teamGrid").classList.add("hidden");$("customCreator").classList.remove("hidden");
  $("setupTitle").textContent="创建你的车手";$("setupStep").textContent="01 / 03";$("setupIntro").textContent="选择背景模板，再分配 8 点自由加点。单项最高 82，之后再选择你的第一支 F1 车队。";
  $("customName").value=$("customName").value||"";
  $("customShort").value=$("customShort").value||"YOU";
  $("customNation").value=$("customNation").value||"中国";
  renderCustomCreator();showView("setup");
}
function customBackground(){return customBackgrounds.find(b=>b.id===customDraft.backgroundId)||customBackgrounds[1];}
function customValue(key){return clamp(customBackground()[key]+(customDraft.adds[key]||0),0,82);}
function customGrowthCap(){
  const seasons=state?.career?.seasons||0;
  const careerCap=seasons<2?88:seasons<4?92:99;
  return Math.min(careerCap,state?.customDriver?.age?ageGrowthCap():99);
}
function customGrowthLabel(key){return {rating:"速度",experience:"经验",consistency:"稳定"}[key]||key;}
function customPointsUsed(){return Object.values(customDraft.adds).reduce((a,b)=>a+b,0);}
function renderCustomCreator(){
  $("backgroundGrid").innerHTML=customBackgrounds.map(b=>`<button class="background-card ${b.id===customDraft.backgroundId?"selected":""}" data-background="${b.id}"><strong>${b.name}</strong><small>${b.desc}</small><span>速 ${b.rating} · 经 ${b.experience} · 稳 ${b.consistency}</span></button>`).join("");
  document.querySelectorAll("[data-background]").forEach(b=>b.onclick=()=>{customDraft.backgroundId=b.dataset.background;customDraft.adds={rating:0,experience:0,consistency:0};$("customAge").value=BACKGROUND_DEFAULT_AGES[customDraft.backgroundId];renderCustomCreator();});
  const age=clamp(Number($("customAge").value)||BACKGROUND_DEFAULT_AGES[customDraft.backgroundId],18,32),stage=lifecycleStage(age);
  $("customAgeHint").textContent=`${stage.label} · 年龄成长上限 ${stage.cap} · 默认 ${BACKGROUND_DEFAULT_AGES[customDraft.backgroundId]} 岁`;
  const labels={rating:"速度",experience:"经验",consistency:"稳定"};
  $("customPointsLeft").textContent=`剩余 ${8-customPointsUsed()}`;
  $("customPointsGuide").classList.toggle("done",customPointsUsed()>0);
  $("customPointRows").innerHTML=Object.entries(labels).map(([key,label])=>`<div class="point-row"><span>${label}</span><button data-point="${key}" data-dir="-1">-</button><strong>${customValue(key)}</strong><button data-point="${key}" data-dir="1">+</button><small>加点 +${customDraft.adds[key]||0}</small></div>`).join("");
  document.querySelectorAll("[data-point]").forEach(btn=>btn.onclick=()=>adjustCustomPoint(btn.dataset.point,Number(btn.dataset.dir)));
}
function adjustCustomPoint(key,dir){
  const current=customDraft.adds[key]||0,used=customPointsUsed(),base=customBackground()[key];
  if(dir>0&&(used>=8||current>=4||base+current>=82))return;
  if(dir<0&&current<=0)return;
  customDraft.adds[key]=current+dir;renderCustomCreator();
}
function sanitizeShort(value){return String(value||"YOU").toUpperCase().replace(/[^A-Z0-9]/g,"").slice(0,4)||"YOU";}
function createCustomDriver(){
  const name=String($("customName").value||"").trim();
  const short=sanitizeShort($("customShort").value);
  const num=clamp(Number($("customNumber").value)||24,2,99);
  const nation=String($("customNation").value||"中国").trim().slice(0,16)||"中国";
  const age=Number($("customAge").value);
  if(!name){$("customError").textContent="请输入车手姓名。";return;}
  if(!Number.isInteger(age)||age<18||age>32){$("customError").textContent="新建车手年龄必须为 18–32 岁的整数。";return;}
  if(realDrivers().some(d=>d.num===num)){$("customError").textContent="这个车号已被现实车手使用，请换一个。";return;}
  const bg=customBackground();
  const customDriver={id:"player_custom",name,short,num,nationality:nation,background:bg.name,backgroundId:bg.id,age,debutAge:age,ageConfirmed:true,team:null,rating:customValue("rating"),experience:customValue("experience"),consistency:customValue("consistency"),growthPoints:0,growthLog:[]};
  const driverProfiles=initialRealDriverProfiles(),aiDrivers=initialAIDrivers(driverProfiles),aiContracts=initialAIContracts(2026,aiDrivers);
  state={version:14,careerMode:"custom",legacyMode:false,customDriver,driverProfiles,aiDrivers,aiContracts,freeAgentIds:[],rookiePool:[],championRetirees:[],offseasonReports:[],pendingOffseasonReport:null,offseasonResolvedYear:null,activeWeekend:null,weekendPlanYear:null,weekendPlans:{},lifecycleLog:[],lifecycleAppliedYear:null,pendingLifecycle:null,retirementAnnounced:false,retirementSeason:null,retired:false,hallArchivePending:false,teamForm:{},seed:(Date.now()>>>0),driverId:customDriver.id,originTeam:null,teamId:null,swapDriverId:null,driverTeams:baseDriverTeams(),marketOffers:null,currentContract:null,negotiations:null,seasonYear:2026,seasonCompletedYear:null,lastSeasonReview:null,career:{seasons:0,titles:0,totalWins:0,totalPodiums:0,records:[],seasonArchives:[]},seasonDriverStats:{},seasonRaceHistory:[],seasonHistoryComplete:true,devIndex:0,raceIndex:0,phase:"team",stats:{speed:75,tyre:75,reliability:75,strategy:75,trust:72,risk:0},seasonTrustGain:0,pointsStreak:0,points:{},wins:0,podiums:0,dnfs:0,history:[]};
  state.customDriver.team=null;state.driverTeams[state.driverId]=null;initializeSeasonTracking(true);$("customCreator").classList.add("hidden");renderTeamGrid();
}
function renderTeamGrid(){
  $("customCreator").classList.add("hidden");$("teamGrid").classList.remove("hidden");$("setupTitle").textContent="决定新赛季去向";$("setupStep").textContent=state.careerMode==="custom"?"03 / 03":"经典生涯";$("setupIntro").textContent=`${driver(state.driverId).name} 收到了所有车队的项目说明。强队更接近冠军，后排车队则能提供更大的逆袭空间。`;
  $("teamGrid").innerHTML=Object.entries(teams).map(([id,t])=>`<button class="team-card" style="--card:${t.color}" data-team="${id}"><small>${id===state.originTeam?"当前车队 · ":"新合同 · "}${t.name}</small><strong>${t.zh}</strong><span>${t.desc}</span><div class="team-score">${[1,2,3,4,5].map(n=>`<i class="${t.base>=55+n*7?'on':''}"></i>`).join("")}</div></button>`).join("");
  document.querySelectorAll("[data-team]").forEach(b=>b.onclick=()=>chooseTeam(b.dataset.team));
}
function chooseTeam(teamId){
  movePlayerToTeam(teamId);
  const t=effectiveTeam(teamId),baseStats=playerBaseStats(teamId);state.stats.speed=baseStats.speed;state.stats.tyre=baseStats.tyre;state.stats.reliability=baseStats.reliability;state.stats.strategy=baseStats.strategy;state.phase="development";
  const targetCode=contractTargetCodeFor(teamId,false);
  state.currentContract={teamId,role:"新赛季合同",target:contractTargetText(targetCode),targetCode,pressure:72,trust:75,developmentRoom:clamp(100-t.base,8,38),baseDelta:0,teammateId:teammate()?.id||null,home:teamId===state.originTeam,terms:[],length:1,year:state.seasonYear};
  allDrivers().forEach(d=>state.points[d.id]=0);save();setTheme(teamId);showView("game");renderGame();
}

function movePlayerToTeam(teamId){
  state.driverTeams=state.driverTeams||baseDriverTeams();
  const previousTeam=state.teamId||state.originTeam||driver(state.driverId)?.team||null;
  const displaced=teamId===previousTeam?null:(realDrivers().filter(d=>d.id!==state.driverId&&rosterTeam(d.id)===teamId).sort((a,b)=>a.rating-b.rating)[0]||null);
  state.teamId=teamId;
  if(state.customDriver)state.customDriver.team=teamId;
  state.driverTeams[state.driverId]=teamId;
  state.swapDriverId=displaced?.id||null;
  if(displaced&&previousTeam)state.driverTeams[displaced.id]=previousTeam;
  if(displaced&&!previousTeam)state.driverTeams[displaced.id]=null;
  state.originTeam=previousTeam||teamId;
  return displaced;
}
function rosterTeam(driverId){
  if(state.driverTeams&&Object.prototype.hasOwnProperty.call(state.driverTeams,driverId))return state.driverTeams[driverId];
  if(driverId===state.driverId)return state.teamId;
  if(state.swapDriverId&&driverId===state.swapDriverId)return state.originTeam;
  return driver(driverId)?.team||null;
}
function teammate(){return allDrivers().filter(d=>d.id!==state.driverId&&rosterTeam(d.id)===state.teamId).sort((a,b)=>b.rating-a.rating)[0]||driver(state.swapDriverId);}
function applyEffects(e){
  Object.entries(e||{}).forEach(([k,v])=>state.stats[k]=clamp((state.stats[k]||0)+v,k==="risk"?0:45,k==="risk"?30:k==="trust"?PLAYER_TRUST_CAP:PLAYER_PERFORMANCE_CAP));
}
function progress(){return state.phase==="development"?(state.devIndex/4)*20:20+(state.raceIndex/races.length)*80;}
