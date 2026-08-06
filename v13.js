"use strict";

// 13. Dynamic AI market, generated rookies and cross-career Hall of Fame.
const AI_RETIREMENT_BASE={40:.10,41:.20,42:.35,43:.55,44:.75,45:1};
const ROOKIE_FIRST_NAMES={
  "英国":["Oliver","Harry","George","Theo"],"法国":["Louis","Hugo","Arthur","Jules"],"德国":["Felix","Lukas","Jonas","Nico"],
  "意大利":["Luca","Matteo","Andrea","Marco"],"西班牙":["Hugo","Mateo","Alex","Iker"],"荷兰":["Daan","Sem","Milan","Jesse"],
  "巴西":["Gabriel","Rafael","Lucas","Enzo"],"阿根廷":["Tomas","Franco","Nicolas","Santino"],"日本":["Ren","Haruto","Riku","Sora"],
  "中国":["Chen","Jun","Tao","Wei"],"澳大利亚":["Jack","Oscar","Liam","Noah"],"美国":["Logan","Ethan","Mason","Ryan"]
};
const ROOKIE_LAST_NAMES={
  "英国":["Bennett","Cooper","Hayes","Turner"],"法国":["Moreau","Lefevre","Garnier","Roux"],"德国":["Weber","Hartmann","Keller","Vogel"],
  "意大利":["Romano","Ferrari","Conti","Ricci"],"西班牙":["Navarro","Soler","Vega","Costa"],"荷兰":["De Vries","Smit","Vos","Mulder"],
  "巴西":["Silva","Costa","Rocha","Alves"],"阿根廷":["Rossi","Paz","Molina","Acosta"],"日本":["Sato","Kobayashi","Mori","Tanaka"],
  "中国":["Li","Wang","Zhao","Lin"],"澳大利亚":["Wilson","Fraser","Miller","Reed"],"美国":["Parker","Brooks","Walker","Young"]
};
const ROOKIE_BACKGROUNDS=["F2 前列车手","卡丁车学院新星","耐力赛转型车手","模拟器发展车手","地区方程式冠军"];
const ROOKIE_STYLES=["稳定型","进攻型","轮胎管理型","雨战型","排位赛型"];

function marketNumber(...parts){return stableStateNumber("v13-market",state?.seed||0,...parts);}
function deterministicPick(list,...parts){return list[Math.floor(marketNumber(...parts)*list.length)%list.length];}
function lastSeasonStanding(id){return state.career?.seasonArchives?.at(-1)?.driverStandings?.find(x=>x.id===id)||null;}
function aiRetirementProbability(d,standing=lastSeasonStanding(d.id)){
  const base=AI_RETIREMENT_BASE[d.age]??(d.age>45?1:0);if(!base)return 0;
  if(d.age>=45)return 1;
  const rank=standing?.rank||22,ability=((d.rating||70)+(d.consistency||70))/2;
  const performance=rank<=5?-.03:rank>=18?.025:0;
  const abilityMod=ability>=88?-.02:ability<70?.02:0;
  const decline=Math.max(0,78-(d.rating||78))*.002;
  return clamp(base+performance+abilityMod+decline,.02,.95);
}
function shouldAIRetire(d,year=state.seasonYear){return d.age>=45||marketNumber("retire",year,d.id)<aiRetirementProbability(d);}
function scoutingGrade(potential){return potential>=92?"A":potential>=84?"B":potential>=76?"C":"D";}
function uniqueRookieShort(first,last,used){
  const raw=(last.replace(/[^A-Za-z]/g,"").slice(0,3)||first.slice(0,3)).toUpperCase();
  if(!used.has(raw))return raw;
  for(let i=2;i<100;i++){const value=(raw.slice(0,2)+i).slice(0,4);if(!used.has(value))return value;}
  return (`R${used.size.toString(36)}`).toUpperCase().slice(0,4);
}
function generatedRookie(index,year=state.seasonYear){
  const nations=Object.keys(ROOKIE_FIRST_NAMES),nationality=deterministicPick(nations,"nation",year,index);
  const first=deterministicPick(ROOKIE_FIRST_NAMES[nationality],"first",year,index),last=deterministicPick(ROOKIE_LAST_NAMES[nationality],"last",year,index);
  const talent=marketNumber("talent",year,index),potential=talent>.96?94+Math.floor(talent*5):talent>.78?84+Math.floor(talent*7):68+Math.floor(talent*17);
  const age=18+Math.floor(marketNumber("age",year,index)*5),rating=clamp(58+Math.floor(marketNumber("rating",year,index)*17)+(potential>=92?3:0),55,potential);
  const usedShort=new Set(allDrivers().map(d=>d.short));const short=uniqueRookieShort(first,last,usedShort);
  const usedNumbers=new Set(allDrivers().map(d=>Number(d.num)));let num=2+Math.floor(marketNumber("number",year,index)*98);
  while(usedNumbers.has(num))num=num>=99?2:num+1;
  return {id:`rookie_${year}_${index}_${Math.floor(marketNumber("id",year,index)*1e7).toString(36)}`,name:`${first} ${last}`,short,num,nationality,
    background:deterministicPick(ROOKIE_BACKGROUNDS,"background",year,index),style:deterministicPick(ROOKIE_STYLES,"style",year,index),age,
    rating,experience:clamp(rating-8+Math.floor(marketNumber("exp",year,index)*7),45,99),consistency:clamp(rating-5+Math.floor(marketNumber("con",year,index)*9),45,99),
    potentialCap:potential,scoutingGrade:scoutingGrade(potential),driverType:"rookie",generatedYear:year,poolCycles:0,retired:false,careerWins:0,careerTitles:0,teamsDriven:[]};
}
function generateRookieClass(count,year=state.seasonYear){
  const result=[],usedShort=new Set(allDrivers().map(d=>d.short)),usedNumbers=new Set(allDrivers().map(d=>Number(d.num)));
  for(let i=0;i<count;i++){
    let r=generatedRookie(i,year);while(state.aiDrivers[r.id]||result.some(x=>x.id===r.id))r={...r,id:r.id+"x"};
    r.short=uniqueRookieShort(r.name.split(" ")[0],r.name.split(" ").at(-1),usedShort);usedShort.add(r.short);
    while(usedNumbers.has(r.num))r.num=r.num>=99?2:r.num+1;usedNumbers.add(r.num);result.push(r);
  }return result;
}
function teamDriverScore(d,teamId,slot=0){
  const top=effectiveTeam(teamId)?.base>=80,current=(d.rating||60)*1.15+(d.consistency||60)*(top ? .55 : .35)+(d.experience||50)*(top ? .25 : .08);
  const future=(d.potentialCap||d.rating||60)-(d.age||25)*.35;
  return current+(top?future*.15:future*.65)+marketNumber("team-score",state.seasonYear,teamId,d.id,slot)*3;
}
function recordAISeasonStats(){
  const archive=state.career?.seasonArchives?.at(-1);if(!archive||archive.aiStatsApplied)return;
  for(const row of archive.driverStandings||[]){const d=state.aiDrivers[row.id];if(d){d.careerWins=(d.careerWins||0)+(row.wins||0);if(row.rank===1)d.careerTitles=(d.careerTitles||0)+1;}}
  archive.aiStatsApplied=true;
}
function resolveOffseasonMarket(){
  if(isClassicCareer()||state.offseasonResolvedYear===state.seasonYear)return state.pendingOffseasonReport;
  recordAISeasonStats();
  const year=state.seasonYear,oldRoster={...state.driverTeams},retirements=[],transfers=[],signings=[],released=[];
  const playerId=state.driverId,playerTeam=state.teamId;
  Object.values(state.aiDrivers).filter(d=>!d.retired).forEach(d=>{
    if(shouldAIRetire(d,year)){
      const lastTeam=state.driverTeams[d.id]||null;d.retired=true;d.retirementYear=year;d.lastTeam=lastTeam;state.driverTeams[d.id]=null;delete state.aiContracts[d.id];
      const item={id:d.id,name:d.name,age:d.age,lastTeam,careerTitles:d.careerTitles||0,careerWins:d.careerWins||0,teamsDriven:[...(d.teamsDriven||[])]};retirements.push(item);
      if(item.careerTitles>0&&!state.championRetirees.some(x=>x.id===d.id))state.championRetirees.push(item);
    }
  });
  const active=Object.values(state.aiDrivers).filter(d=>!d.retired);
  active.forEach(d=>{
    const teamId=state.driverTeams[d.id],contract=state.aiContracts[d.id],standing=lastSeasonStanding(d.id);
    const expired=!contract||contract.endYear<=year,slump=(standing?.rank||0)>=19&&marketNumber("slump",year,d.id)<.28;
    if(teamId&&(expired||slump)){state.driverTeams[d.id]=null;released.push({id:d.id,name:d.name,fromTeam:teamId,reason:expired?"合同到期":"连续低迷"});}
  });
  // Conservative proactive moves: release 2-4 contracted AI drivers, excluding the locked player seat.
  const desired=2+Math.floor(marketNumber("move-count",year)*3);
  active.filter(d=>state.driverTeams[d.id]&&state.driverTeams[d.id]!==playerTeam&&state.aiContracts[d.id]?.endYear>year)
    .sort((a,b)=>marketNumber("move",year,a.id)-marketNumber("move",year,b.id)).slice(0,desired).forEach(d=>{
      const fromTeam=state.driverTeams[d.id];state.driverTeams[d.id]=null;released.push({id:d.id,name:d.name,fromTeam,reason:"市场转会"});
    });
  // Repair overfilled legacy/player-transfer rosters before filling vacancies.
  for(const teamId of Object.keys(teams)){
    while(Object.entries(state.driverTeams).filter(([,team])=>team===teamId).length>2){
      const removable=active.filter(d=>d.id!==playerId&&state.driverTeams[d.id]===teamId).sort((a,b)=>teamDriverScore(a,teamId)-teamDriverScore(b,teamId))[0];if(!removable)break;
      state.driverTeams[removable.id]=null;released.push({id:removable.id,name:removable.name,fromTeam:teamId,reason:"阵容调整"});
    }
  }
  const vacancies=()=>Object.keys(teams).reduce((n,t)=>n+Math.max(0,2-Object.entries(state.driverTeams).filter(([id,team])=>team===t&&id!==playerId||team===t&&id===playerId).length),0);
  const rookies=generateRookieClass(Math.max(6,vacancies()*3),year);rookies.forEach(r=>{state.aiDrivers[r.id]=r;state.driverTeams[r.id]=null;});
  state.rookiePool=(state.rookiePool||[]).filter(id=>state.aiDrivers[id]&&!state.aiDrivers[id].retired);
  rookies.forEach(r=>state.rookiePool.push(r.id));
  const candidates=()=>Object.values(state.aiDrivers).filter(d=>!d.retired&&!state.driverTeams[d.id]);
  for(const teamId of Object.keys(teams)){
    while(Object.entries(state.driverTeams).filter(([,t])=>t===teamId).length<2){
      const score=d=>teamDriverScore(d,teamId)-(released.some(x=>x.id===d.id&&x.fromTeam===teamId&&x.reason==="市场转会")?40:0);
      const pool=candidates().sort((a,b)=>score(b)-score(a));const chosen=pool[0];if(!chosen)break;
      const prior=released.find(x=>x.id===chosen.id)?.fromTeam||oldRoster[chosen.id]||null;state.driverTeams[chosen.id]=teamId;chosen.team=teamId;chosen.teamsDriven=[...new Set([...(chosen.teamsDriven||[]),teamId])];
      state.aiContracts[chosen.id]={driverId:chosen.id,teamId,startYear:year,endYear:year+1+Math.floor(marketNumber("contract",year,chosen.id)*3)};
      const entry={id:chosen.id,name:chosen.name,fromTeam:prior,toTeam:teamId,rookie:chosen.driverType==="rookie"&&!prior};if(entry.rookie)signings.push(entry);else if(prior!==teamId)transfers.push(entry);
    }
  }
  state.freeAgentIds=candidates().map(d=>d.id);
  state.rookiePool=state.rookiePool.filter(id=>{
    const d=state.aiDrivers[id];if(!d||state.driverTeams[id])return false;d.poolCycles=(d.poolCycles||0)+1;
    if(d.poolCycles>=3){delete state.aiDrivers[id];delete state.driverTeams[id];delete state.aiContracts[id];state.freeAgentIds=state.freeAgentIds.filter(x=>x!==id);return false;}return true;
  });
  Object.values(state.aiDrivers).filter(d=>!d.retired&&state.driverTeams[d.id]).forEach(d=>{
    const teamId=state.driverTeams[d.id],contract=state.aiContracts[d.id];
    if(!contract||contract.teamId!==teamId)state.aiContracts[d.id]={driverId:d.id,teamId,startYear:year,endYear:year+1+Math.floor(marketNumber("contract-sync",year,d.id)*3)};
  });
  const report={year,oldRoster,retirements,released,transfers,rookieSignings:signings,freeAgents:state.freeAgentIds.map(id=>({id,name:state.aiDrivers[id]?.name})),newRoster:{...state.driverTeams}};
  state.offseasonReports.push(JSON.parse(JSON.stringify(report)));state.pendingOffseasonReport=report;state.offseasonResolvedYear=year;return report;
}
function offseasonRows(items,formatter){return items.length?items.map(x=>`<div class="offseason-row">${formatter(x)}</div>`).join(""):`<p class="archive-empty">无变化</p>`;}
function renderOffseasonReport(){
  const report=state.pendingOffseasonReport||resolveOffseasonMarket();
  $("phaseChip").textContent="车手市场";$("roundLabel").textContent=`${state.seasonYear} 赛季 · 阵容确认`;$("raceCountry").textContent="DRIVER MARKET";$("raceCode").textContent="GRID";
  $("storyKicker").textContent="换季报告";$("storyTitle").textContent="新赛季阵容已经确定";
  $("storyText").innerHTML=`<div class="offseason-report"><h3>AI 退役</h3>${offseasonRows(report.retirements,x=>`<strong>${escapeHtml(x.name)}</strong><span>${x.age} 岁 · ${escapeHtml(teams[x.lastTeam]?.zh||"自由车手")}</span>`)}<h3>AI 转会</h3>${offseasonRows(report.transfers,x=>`<strong>${escapeHtml(x.name)}</strong><span>${escapeHtml(teams[x.fromTeam]?.zh||"自由车手")} → ${escapeHtml(teams[x.toTeam]?.zh)}</span>`)}<h3>新秀签约</h3>${offseasonRows(report.rookieSignings,x=>`<strong>${escapeHtml(x.name)}</strong><span>${escapeHtml(teams[x.toTeam]?.zh)}</span>`)}</div>`;
  $("choices").innerHTML=`<button class="choice-btn" id="continueOffseasonBtn"><span class="choice-key">→</span><span><strong>进入季前研发</strong><small>阵容与报告已经锁定，不会因重复打开而改变。</small></span><em class="risk-tag">继续</em></button>`;
  $("continueOffseasonBtn").onclick=()=>{state.pendingOffseasonReport=null;state.phase="development";save();renderGame();};
}

const HALL_DB_NAME="f1-career-hall-of-fame",HALL_DB_VERSION=1,HALL_STORE="archives",HALL_LIMIT=10;
function openHallDB(){return new Promise((resolve,reject)=>{if(!globalThis.indexedDB){reject(new Error("IndexedDB unavailable"));return;}const req=indexedDB.open(HALL_DB_NAME,HALL_DB_VERSION);req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains(HALL_STORE))req.result.createObjectStore(HALL_STORE,{keyPath:"archiveId"});};req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error||new Error("IndexedDB open failed"));});}
function retirementArchiveId(value=state){return `career_${value.customDriver?.id||"unknown"}_${value.customDriver?.debutAge||0}_${value.retiredYear||value.seasonYear}_${value.seed||0}`;}
function buildRetirementArchive(value=state){return {archiveId:retirementArchiveId(value),archivedAt:Date.now(),driver:structuredClone(value.customDriver),career:structuredClone(value.career),lifecycleLog:structuredClone(value.lifecycleLog||[]),offseasonReports:structuredClone(value.offseasonReports||[]),teamsDriven:[...new Set((value.career?.records||[]).map(x=>x.teamId).filter(Boolean))],retirement:{year:value.retiredYear||value.seasonYear,age:value.retiredAge||value.customDriver?.age,lastTeam:value.teamId},finalState:{titles:value.career?.titles||0,wins:value.career?.totalWins||0,podiums:value.career?.totalPodiums||0}};}
async function listHallArchives(){const db=await openHallDB();return new Promise((resolve,reject)=>{const req=db.transaction(HALL_STORE,"readonly").objectStore(HALL_STORE).getAll();req.onsuccess=()=>{db.close();resolve((req.result||[]).sort((a,b)=>b.archivedAt-a.archivedAt));};req.onerror=()=>{db.close();reject(req.error);};});}
async function saveHallArchive(archive=buildRetirementArchive()){
  const db=await openHallDB();await new Promise((resolve,reject)=>{const req=db.transaction(HALL_STORE,"readwrite").objectStore(HALL_STORE).put(archive);req.onsuccess=resolve;req.onerror=()=>reject(req.error);});db.close();
  const all=await listHallArchives(),evicted=[];for(const old of all.slice(HALL_LIMIT)){await deleteHallArchive(old.archiveId);evicted.push(old);}return {archive,evicted};
}
async function deleteHallArchive(id){const db=await openHallDB();return new Promise((resolve,reject)=>{const tx=db.transaction(HALL_STORE,"readwrite");tx.objectStore(HALL_STORE).delete(id);tx.oncomplete=()=>{db.close();resolve();};tx.onerror=()=>{db.close();reject(tx.error);};});}
async function archiveRetiredCareer(){const result=await saveHallArchive();state.hallArchivePending=false;state.hallArchiveId=result.archive.archiveId;save();return result;}
async function finalizeRetirement(){
  if(!state.retirementAnnounced||state.retirementSeason!==state.seasonYear)return;
  state.retired=true;state.retiredAge=state.customDriver.age;state.retiredYear=state.seasonYear;state.phase="retired";state.hallArchivePending=true;save();
  try{const result=await archiveRetiredCareer();state.hallArchiveNotice=result.evicted.length?`已保存档案，并自动淘汰最早档案：${result.evicted[0].driver?.name||"未知车手"}`:"退役档案已安全保存到历代名人堂。";save();}
  catch(error){state.hallArchiveError=String(error?.message||error);state.hallArchivePending=true;save();}
  renderRetiredHallOfFame();
}
async function retryHallArchive(){try{await archiveRetiredCareer();state.hallArchiveError=null;state.hallArchiveNotice="退役档案已安全保存。";save();renderRetiredHallOfFame();}catch(error){state.hallArchiveError=String(error?.message||error);save();renderRetiredHallOfFame();}}
async function renderHallArchiveList(){const target=$("hallArchiveList");if(!target)return;try{const archives=await listHallArchives();target.innerHTML=archives.length?archives.map(a=>`<article class="hall-entry"><div><strong>${escapeHtml(a.driver?.name||"未知车手")}</strong><span>${a.retirement?.year} · ${a.finalState?.titles||0} 冠 · ${a.finalState?.wins||0} 胜</span></div><div class="hall-actions"><button data-hall-view="${escapeHtml(a.archiveId)}">详情</button><button data-hall-delete="${escapeHtml(a.archiveId)}">删除</button></div><section class="hall-detail hidden" data-hall-detail="${escapeHtml(a.archiveId)}"><p>${a.driver?.debutAge||"-"} 岁首秀，${a.retirement?.age||"-"} 岁退役，效力 ${escapeHtml((a.teamsDriven||[]).map(id=>teams[id]?.zh||id).join("、")||"未知车队")}。</p><p>完整赛季 ${a.career?.seasons||0} · 冠军 ${a.finalState?.titles||0} · 胜场 ${a.finalState?.wins||0} · 领奖台 ${a.finalState?.podiums||0}</p><p>年度历史 ${(a.career?.seasonArchives||[]).length} 份 · 生命周期记录 ${(a.lifecycleLog||[]).length} 条</p></section></article>`).join(""):`<p class="archive-empty">还没有退役车手档案。</p>`;target.querySelectorAll("[data-hall-view]").forEach(btn=>btn.onclick=()=>[...target.querySelectorAll("[data-hall-detail]")].find(x=>x.dataset.hallDetail===btn.dataset.hallView)?.classList.toggle("hidden"));target.querySelectorAll("[data-hall-delete]").forEach(btn=>btn.onclick=async()=>{if(confirm("确认永久删除这位车手的名人堂档案？")){await deleteHallArchive(btn.dataset.hallDelete);renderHallArchiveList();}});}catch(error){target.textContent=`名人堂读取失败：${error.message||error}`;}}
function openHallOfFame(){showView("hall");renderHallArchiveList();}
