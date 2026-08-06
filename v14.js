"use strict";

// 14. Persisted multi-stage race weekends for custom-driver careers.
const legacyRenderRaceV13=renderRace,legacyRaceChoiceV13=raceChoice,legacyAutoRaceV13=autoRace;
const WEATHER_LABELS={dry:"干地",mixed:"混合",wet:"湿地"};
const PHASE_LABELS={start:"起步阶段",middle:"中段事件",finish:"收官阶段"};

function weekendHash(...parts){return stableStateNumber("v14-weekend",state?.seed||0,state?.seasonYear||2026,...parts);}
function weekendRandom(session){session.rngState=(Math.imul(session.rngState,1664525)+1013904223)>>>0;return session.rngState/4294967296;}
function rankedWeekendIndices(tag,count,excluded=new Set()){
  return races.map((_,i)=>i).filter(i=>!excluded.has(i)).sort((a,b)=>weekendHash(tag,a)-weekendHash(tag,b)).slice(0,count);
}
function ensureWeekendPlans(){
  if(state.weekendPlanYear===state.seasonYear&&state.weekendPlans&&Object.keys(state.weekendPlans).length)return state.weekendPlans;
  const weather=rankedWeekendIndices("weather",5),weatherSet=new Set(weather);
  const safetyOverlap=[...weather].sort((a,b)=>weekendHash("safety-overlap",a)-weekendHash("safety-overlap",b))[0];
  const safety=[safetyOverlap,...rankedWeekendIndices("safety",2,weatherSet)],safetySet=new Set(safety);
  const redPool=rankedWeekendIndices("red",races.length,new Set([...safetySet]));
  const red=redPool.find(i=>!weatherSet.has(i))??redPool[0];
  const plans={};
  races.forEach((race,index)=>{
    const hasWeather=weatherSet.has(index),control=red===index?"redflag":safetySet.has(index)?"safety":null;
    const startWet=hasWeather&&weekendHash("start-wet",index)>.78;
    const target=hasWeather?(startWet?"mixed":weekendHash("wet-target",index)>.45?"wet":"mixed"):"dry";
    plans[index]={raceIndex:index,weatherChange:hasWeather,startWeather:startWet?"wet":"dry",targetWeather:target,control,
      rainChance:hasWeather?Math.round(48+weekendHash("rain",index)*43):Math.round(4+weekendHash("rain",index)*22),
      safetyChance:control==="safety"?Math.round(52+weekendHash("sc",index)*34):Math.round(8+weekendHash("sc",index)*22),
      redFlagChance:control==="redflag"?Math.round(38+weekendHash("rf",index)*31):Math.round(1+weekendHash("rf",index)*8)};
  });
  state.weekendPlanYear=state.seasonYear;state.weekendPlans=plans;return plans;
}
function phaseKeys(kind,plan){return kind==="sprint"?["start","finish"]:(plan.weatherChange||plan.control)?["start","middle","finish"]:["start","finish"];}
function weatherTrajectory(plan,phases){
  if(!plan.weatherChange)return phases.map(()=>plan.startWeather||"dry");
  return phases.map((_,i)=>i===0?plan.startWeather:(plan.targetWeather||"mixed"));
}
function baseDynamicDriverState(d,session,sprintCarry){
  const teamId=rosterTeam(d.id),t=teamRaceStats(teamId),carry=sprintCarry?.drivers?.[d.id];
  const base=d.rating*.52+t.base*.28+t.speed*.08+t.strategy*.04+(weekendRandom(session)-.5)*5+(carry?.gridModifier||0);
  return {id:d.id,score:base,position:null,tyre:100,car:carry?.car??100,retired:false,incident:null,phaseLogs:[]};
}
function createDynamicSession(kind="race",sprintCarry=null){
  const race=races[state.raceIndex],plan=ensureWeekendPlans()[state.raceIndex],phases=phaseKeys(kind,plan);
  const session={schema:1,key:`${state.seasonYear}:${state.raceIndex}:${kind}`,year:state.seasonYear,raceIndex:state.raceIndex,raceCode:race.code,kind,phaseIndex:0,phases,
    phaseCount:phases.length,seed:Math.floor(weekendHash("seed",state.seasonYear,state.raceIndex,kind)*4294967295)>>>0,rngState:0,plan:JSON.parse(JSON.stringify(plan)),
    weather:weatherTrajectory(plan,phases),drivers:{},playerChoices:[],phaseLogs:[],sprintCarry:sprintCarry||null,resolved:false,autoAll:false};
  session.rngState=session.seed||1;racingDrivers().forEach(d=>session.drivers[d.id]=baseDynamicDriverState(d,session,sprintCarry));updateDynamicPositions(session);return session;
}
function ensureActiveWeekend(){
  if(state.careerMode!=="custom")return null;
  const current=state.activeWeekend;
  if(current&&current.year===state.seasonYear&&current.raceIndex===state.raceIndex)return current;
  const kind=races[state.raceIndex]?.sprint?"sprint":"race";state.activeWeekend=createDynamicSession(kind);save();return state.activeWeekend;
}
function updateDynamicPositions(session){
  Object.values(session.drivers).sort((a,b)=>(a.retired?1:0)-(b.retired?1:0)||b.score-a.score||a.id.localeCompare(b.id)).forEach((d,i)=>d.position=i+1);
}
function currentDynamicWeather(session){return session.weather[Math.min(session.phaseIndex,session.weather.length-1)]||"dry";}
function controlAtPhase(session){return session.phaseIndex===1?session.plan.control:null;}
function dynamicChoiceSet(session){
  const race=races[session.raceIndex],base=raceScenario(race,session.raceIndex).choices,phase=session.phases[session.phaseIndex],weather=currentDynamicWeather(session),control=controlAtPhase(session);
  return base.map((choice,index)=>{
    let label=choice.label,desc=choice.desc;
    if(weather==="wet"&&index===1){label="切换湿地节奏";desc="优先抓地力和完赛，等待赛道状态稳定。";}
    if(weather==="mixed"&&index===2){label="赌赛道继续变化";desc="利用轮胎窗口制造策略差异。";}
    if(control==="safety"&&index===1){label="安全车下立即进站";desc="牺牲赛道位置，换取收官阶段轮胎优势。";}
    if(control==="redflag"&&index===1){label="红旗后采用新胎";desc="利用免费换胎重置收官策略。";}
    return {...choice,label,desc,phase};
  });
}
function dynamicTyreUse(choice,weather){
  let use=choice.mode==="attack"?24:choice.mode==="tyre"?11:choice.mode==="reliability"?10:choice.mode==="strategy"?17:15;
  if(weather==="wet"&&choice.mode==="attack")use+=7;if(weather==="mixed"&&choice.mode==="strategy")use-=4;return clamp(use,7,34);
}
function dynamicIncidentProbability(session,d,choice){
  if(d.retired)return 0;const driverData=driver(d.id),team=teamRaceStats(rosterTeam(d.id)),weather=currentDynamicWeather(session);
  const base=raceIncidentChances({driver:driverData,team,choice,race:races[session.raceIndex],accumulatedRisk:d.id===state.driverId?Math.min(state.stats.risk||0,12)*.12:0});
  let chance=(base.mechanical+base.driver+base.tyre)*.62+(100-d.car)*.00075+(100-d.tyre)*.00022;
  if(weather==="wet")chance+=choice.mode==="attack"?.018:.005;if(session.kind==="sprint")chance*=.72;return clamp(chance,.002,.16);
}
function dynamicChoiceMetrics(session,choice){
  const d=session.drivers[state.driverId],weather=currentDynamicWeather(session),risk=dynamicIncidentProbability(session,d,choice);
  const gain=(choice.bonus||0)>=7?"高":(choice.bonus||0)>=4?"中":"低",wear=dynamicTyreUse(choice,weather)>=22?"高":dynamicTyreUse(choice,weather)>=14?"中":"低";
  const fit=(weather==="wet"&&(choice.mode==="tyre"||choice.mode==="reliability"))||(weather==="mixed"&&choice.mode==="strategy")?"优秀":choice.mode==="attack"&&weather!=="dry"?"较差":"正常";
  return {gain,wear,fit,risk:Number((risk*100).toFixed(1))};
}
function dynamicPhaseEffect(session,d,choice){
  const weather=currentDynamicWeather(session),control=controlAtPhase(session),team=teamRaceStats(rosterTeam(d.id));let effect=strategicRaceEffect(races[session.raceIndex],choice,team)*1.35;
  if(weather==="wet")effect+=(choice.mode==="tyre"?4:choice.mode==="reliability"?2.5:choice.mode==="attack"?-4:0);
  if(weather==="mixed")effect+=(choice.mode==="strategy"?4:choice.mode==="attack"?-1.5:0);
  if(control==="safety")effect+=(choice.mode==="strategy"?3:choice.mode==="tyre"?1.5:0);
  if(control==="redflag")effect+=(choice.mode==="attack"?2:choice.mode==="strategy"?2.5:0);
  effect-=(100-d.tyre)*.035+(100-d.car)*.045;return effect;
}
function dynamicAIChoice(session,d,choices){
  const weather=currentDynamicWeather(session),control=controlAtPhase(session),driverData=driver(d.id);let best=0,bestScore=-Infinity;
  choices.forEach((choice,index)=>{let score=dynamicPhaseEffect(session,d,choice)-dynamicIncidentProbability(session,d,choice)*55;
    if(weather!=="dry"&&choice.mode==="strategy")score+=(driverData.experience||70)*.025;if(control&&choice.mode==="strategy")score+=(driverData.consistency||70)*.02;
    score+=(weekendRandom(session)-.5)*1.1;if(score>bestScore){best=index;bestScore=score;}});return best;
}
function applyDynamicControl(session){
  const control=controlAtPhase(session);if(!control)return;
  updateDynamicPositions(session);const active=Object.values(session.drivers).filter(d=>!d.retired).sort((a,b)=>a.position-b.position),leader=active[0]?.score||0;
  active.forEach((d,i)=>{d.score=leader-i*(control==="redflag"?.45:.7);if(control==="redflag")d.tyre=100;});
}
function simulateDynamicDriver(session,d,choice,auto){
  if(d.retired)return;const before=d.position,weather=currentDynamicWeather(session),prob=dynamicIncidentProbability(session,d,choice),roll=weekendRandom(session);let incident=null;
  d.score+=dynamicPhaseEffect(session,d,choice)+(weekendRandom(session)-.5)*6;d.tyre=clamp(d.tyre-dynamicTyreUse(choice,weather),0,100);
  d.car=clamp(d.car-(choice.mode==="attack"?4:choice.mode==="reliability"?1:2),45,100);
  if(roll<prob){d.retired=true;d.score=-9999;incident={retired:true,type:roll<prob*.45?"mechanical":"driver",reason:roll<prob*.45?"阶段中赛车故障退赛":"湿滑或攻防中发生事故退赛"};d.incident=incident;}
  else if(roll<prob+.055){const loss=5+weekendRandom(session)*8;d.score-=loss;incident={retired:false,type:"setback",reason:"阶段中出现失误或慢进站",scorePenalty:loss};}
  d.phaseLogs.push({phase:session.phases[session.phaseIndex],weather,choice:choice.label,before,tyre:d.tyre,car:d.car,incident,auto:!!auto});
}
function simulateDynamicPhase(session,playerChoiceIndex,auto=false){
  const choices=dynamicChoiceSet(session),phase=session.phases[session.phaseIndex],weather=currentDynamicWeather(session),control=controlAtPhase(session),before=Object.fromEntries(Object.values(session.drivers).map(d=>[d.id,d.position]));
  applyDynamicControl(session);
  Object.values(session.drivers).forEach(d=>{const choiceIndex=d.id===state.driverId?playerChoiceIndex:dynamicAIChoice(session,d,choices);simulateDynamicDriver(session,d,choices[choiceIndex],d.id===state.driverId?auto:true);});
  updateDynamicPositions(session);const player=session.drivers[state.driverId],choice=choices[playerChoiceIndex];
  const log={index:session.phaseIndex,phase,weather,control,choice:choice.label,auto:!!auto,before:before[state.driverId],after:player.position,tyre:player.tyre,car:player.car,incident:player.phaseLogs.at(-1)?.incident||null};
  session.playerChoices.push({phase,choice:choice.label,mode:choice.mode,risk:choice.risk||0,auto:!!auto});session.phaseLogs.push(log);return log;
}
function dynamicPhaseBriefHtml(log){return `<div class="phase-brief"><div class="phase-brief-row"><b>暂定位置</b><span>P${log.before} → P${log.after}</span></div><div class="phase-brief-row"><b>天气</b><span>${WEATHER_LABELS[log.weather]}</span></div><div class="phase-brief-row"><b>轮胎 / 赛车</b><span>${Math.round(log.tyre)} / ${Math.round(log.car)}</span></div><div class="phase-brief-row"><b>关键事件</b><span>${escapeHtml(log.incident?.reason||({safety:"安全车压缩差距",redflag:"红旗重置策略窗口"}[log.control]||"阶段顺利完成"))}</span></div></div>`;}
function showDynamicPhaseBrief(session,log){
  $("resultEyebrow").textContent=`${session.kind==="sprint"?"SPRINT":"RACE"} · ${PHASE_LABELS[log.phase]}`;$("resultPosition").textContent=`P${log.after}`;$("resultTitle").textContent=log.incident?.retired?"阶段退赛":"阶段简报";$("resultText").textContent=`${log.choice} · ${WEATHER_LABELS[log.weather]}`;$("resultGain").innerHTML="";$("raceReport").innerHTML=dynamicPhaseBriefHtml(log);$("resultContinue").textContent="进入下一阶段";$("resultModal").classList.add("open");pendingAction=()=>renderGame();
}
function dynamicResults(session){return Object.values(session.drivers).sort((a,b)=>a.position-b.position).map(d=>({id:d.id,pos:d.position,score:d.score,incident:d.incident,player:d.id===state.driverId,racePoints:0,sprintPoints:0}));}
function finalizeDynamicSprint(session){
  const results=dynamicResults(session),carry={drivers:{},results:[],playerPoints:0};results.slice(0,8).forEach((x,i)=>{x.sprintPoints=SPRINT_POINTS[i];state.points[x.id]=(state.points[x.id]||0)+x.sprintPoints;if(x.id===state.driverId)carry.playerPoints=x.sprintPoints;});
  results.forEach(x=>{const d=session.drivers[x.id];carry.drivers[x.id]={gridModifier:(12-x.pos)*.34,car:x.incident?.retired?72:d.car};carry.results.push({id:x.id,pos:x.pos,points:x.sprintPoints||0,incident:x.incident});});
  state.activeWeekend={schema:1,kind:"between",year:state.seasonYear,raceIndex:state.raceIndex,raceCode:session.raceCode,sprintSummary:carry,sprintSession:session,resolved:true};save();showSprintTransition(state.activeWeekend);
}
function showSprintTransition(transition){
  const me=transition.sprintSummary.results.find(x=>x.id===state.driverId);$("resultEyebrow").textContent=`SPRINT · ${transition.raceCode}`;$("resultPosition").textContent=me?.incident?.retired?"DNF":`P${me?.pos||"-"}`;$("resultTitle").textContent="冲刺赛完成";$("resultText").textContent=`冲刺选择将以起步修正和赛车状态影响正赛。赛车状态：${Math.round(transition.sprintSummary.drivers[state.driverId]?.car||100)}。`;$("resultGain").innerHTML=`<span>冲刺 +${transition.sprintSummary.playerPoints||0} 分</span>`;$("raceReport").innerHTML=`<div class="timeline-row">正赛起步修正：${(transition.sprintSummary.drivers[state.driverId]?.gridModifier||0).toFixed(1)}</div>`;$("resultContinue").textContent="进入正赛";$("resultModal").classList.add("open");pendingAction=()=>{state.activeWeekend=createDynamicSession("race",transition.sprintSummary);save();renderGame();};
}
function finalizeDynamicRace(session){
  const r=races[session.raceIndex],results=dynamicResults(session),player=results.find(x=>x.id===state.driverId),pos=player.pos;
  const beforeRanks=rankMap(standings());
  results.filter(x=>!x.incident?.retired).slice(0,10).forEach((x,i)=>{x.racePoints=POINTS[i];state.points[x.id]=(state.points[x.id]||0)+x.racePoints;});
  if(!player.incident?.retired&&pos===1)state.wins++;if(!player.incident?.retired&&pos<=3)state.podiums++;if(player.incident?.retired)state.dnfs++;
  const sprint=(session.sprintCarry?.results||[]).map(x=>({id:x.id,sprintPos:x.pos,sprintPoints:x.points||0}));trackSeasonRace(r,results,sprint);
  const historyEntry=state.seasonRaceHistory.at(-1);if(historyEntry)Object.assign(historyEntry,{weather:[...session.weather],controlEvents:session.phaseLogs.filter(x=>x.control).map(x=>({phase:x.phase,type:x.control})),phases:JSON.parse(JSON.stringify(session.phaseLogs)),sprint:session.sprintCarry?JSON.parse(JSON.stringify(session.sprintCarry)):null});
  const finalChoice=session.playerChoices.at(-1)||{choice:"系统完成",risk:0},choiceObject={label:finalChoice.choice,risk:finalChoice.risk||0,story:`你通过 ${session.phaseCount} 个阶段完成了比赛。`};
  const trustResult=settleRaceTrust({pos,incident:player.incident,choice:choiceObject,auto:session.autoAll});state.stats.risk=session.autoAll?clamp(state.stats.risk-1,0,30):clamp(state.stats.risk+Math.max(-1,Math.round((choiceObject.risk||0)/3)),0,30);
  state.history.push({phase:"比赛",title:r.name,choice:session.playerChoices.map(x=>x.choice).join(" → "),pos,incident:player.incident,auto:session.autoAll});
  const afterRanks=rankMap(standings()),report={results:results.map(x=>({...x,beforeRank:beforeRanks[x.id],afterRank:afterRanks[x.id]})),sprint:(session.sprintCarry?.results||[]),teammateId:teammate()?.id||null,rivalId:championshipSituation(false).rival?.id||null,phaseLogs:session.phaseLogs};
  session.resolved=true;session.finalSummary={pos,incident:player.incident,sprintGain:session.sprintCarry?.playerPoints||0,trustResult,choice:choiceObject,report};save();showResolvedDynamicRace(session);
}
function dynamicTimelineHtml(logs=[]){return `<section><h3>比赛阶段</h3>${logs.map(x=>`<div class="timeline-row"><b>${PHASE_LABELS[x.phase]}</b> · ${WEATHER_LABELS[x.weather]}${x.control?` · ${{safety:"安全车",redflag:"红旗"}[x.control]}`:""}<br><span>${escapeHtml(x.choice)} · P${x.before}→P${x.after} · 轮胎 ${Math.round(x.tyre)} · 赛车 ${Math.round(x.car)}</span></div>`).join("")}</section>`;}
function showResolvedDynamicRace(session){
  const s=session.finalSummary,r=races[session.raceIndex];showRaceResult(r,s.choice,s.pos,s.incident,s.sprintGain,session.autoAll,s.trustResult);renderRaceReport(s.report);$("raceReport").insertAdjacentHTML("beforeend",dynamicTimelineHtml(s.report.phaseLogs));$("resultContinue").textContent="继续";const original=pendingAction;pendingAction=()=>{state.activeWeekend=null;original();};
}
function advanceDynamicPhase(choiceIndex,auto=false,silent=false){
  const session=ensureActiveWeekend();if(!session||session.kind==="between"||session.resolved)return;const log=simulateDynamicPhase(session,choiceIndex,auto);session.autoAll=session.autoAll||auto;session.phaseIndex++;
  const player=session.drivers[state.driverId];
  if(session.phaseIndex<session.phaseCount&&!player.retired){save();if(!silent)showDynamicPhaseBrief(session,log);return;}
  while(session.phaseIndex<session.phaseCount){simulateDynamicPhase(session,0,true);session.phaseIndex++;}
  session.kind==="sprint"?finalizeDynamicSprint(session):finalizeDynamicRace(session);
}
function renderDynamicRace(){
  const session=ensureActiveWeekend();if(session.kind==="between"){showSprintTransition(session);return;}if(session.resolved){showResolvedDynamicRace(session);return;}
  const r=races[session.raceIndex],phase=session.phases[session.phaseIndex],weather=currentDynamicWeather(session),control=controlAtPhase(session),player=session.drivers[state.driverId],choices=dynamicChoiceSet(session);
  $("phaseChip").textContent=session.kind==="sprint"?"冲刺赛":"正式赛季";$("roundLabel").textContent=`${session.kind==="sprint"?"冲刺":"正赛"} ${session.phaseIndex+1} / ${session.phaseCount}`;$("raceCountry").textContent=r.country;$("raceCode").textContent=r.code;
  $("storyKicker").textContent=`${r.name} · ${PHASE_LABELS[phase]}`;$("storyTitle").textContent=control==="safety"?"安全车正在压缩全场差距":control==="redflag"?"红旗中断，策略窗口重置":weather==="wet"?"雨势改变了比赛节奏":weather==="mixed"?"赛道处于干湿交替窗口":raceScenario(r,session.raceIndex).title;
  $("storyText").innerHTML=`<p>${raceScenario(r,session.raceIndex).text}</p><div class="phase-progress">${session.phases.map((_,i)=>`<i class="${i<session.phaseIndex?"done":i===session.phaseIndex?"active":""}"></i>`).join("")}</div><div class="weekend-status"><div><b>P${player.position}</b><span>暂定位置</span></div><div><b>${WEATHER_LABELS[weather]}</b><span>降雨 ${session.plan.rainChance}%</span></div><div><b>${session.plan.safetyChance}%</b><span>安全车概率</span></div><div><b>${session.plan.redFlagChance}%</b><span>红旗概率</span></div><div><b>${Math.round(player.tyre)}</b><span>轮胎状态</span></div><div><b>${Math.round(player.car)}</b><span>赛车状态</span></div></div>`;
  $("choices").innerHTML=choices.map((c,i)=>{const m=dynamicChoiceMetrics(session,c);return `<button class="choice-btn" data-dynamic-choice="${i}"><span class="choice-key">${String.fromCharCode(65+i)}</span><span><strong>${escapeHtml(c.label)}</strong><small>${escapeHtml(c.desc)}</small><span class="choice-metrics"><em>位置收益 ${m.gain}</em><em>轮胎消耗 ${m.wear}</em><em>天气适配 ${m.fit}</em><em>退赛风险 ${m.risk}%</em></span></span><span class="risk-tag">${riskText(c.risk)}</span></button>`;}).join("");
  document.querySelectorAll("[data-dynamic-choice]").forEach(btn=>btn.onclick=()=>advanceDynamicPhase(Number(btn.dataset.dynamicChoice),false,false));$("circuitVisual").classList.add("race-live");
}
function autoDynamicRace(){
  const session=ensureActiveWeekend();if(!session||session.kind==="between"||session.resolved)return;const originalKind=session.kind;session.autoAll=true;
  while(state.activeWeekend===session&&session.kind===originalKind&&!session.resolved&&session.phaseIndex<session.phaseCount){const choices=dynamicChoiceSet(session),index=dynamicAIChoice(session,session.drivers[state.driverId],choices);advanceDynamicPhase(index,true,true);}
}

renderRace=function(){return state?.careerMode==="custom"?renderDynamicRace():legacyRenderRaceV13();};
raceChoice=function(index,auto=false){return state?.careerMode==="custom"?advanceDynamicPhase(index,auto,false):legacyRaceChoiceV13(index,auto);};
autoRace=function(){return state?.careerMode==="custom"?autoDynamicRace():legacyAutoRaceV13();};
