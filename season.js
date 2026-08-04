"use strict";

// 05. Pre-season development flow
// ============================================================

function renderDevelopment(){
  const s=development[state.devIndex];const carryText=state.devIndex===0&&state.lastSeasonReview?`${state.lastSeasonReview}\n\n车队已经根据上赛季结果调整基础赛车，现在需要确定新一年的研发方向。\n\n`:"";$("phaseChip").textContent=`${state.seasonYear} 季前研发`;$("roundLabel").textContent=`决策 ${state.devIndex+1} / ${development.length}`;$("raceCountry").textContent=`PRE-SEASON ${state.seasonYear}`;$("raceCode").textContent="R&D";$("storyKicker").textContent=s.kicker;$("storyTitle").textContent=state.devIndex===0&&state.lastSeasonReview?`${state.seasonYear}：在上一季基础上重新出发`:s.title;$("storyText").textContent=`${carryText}${s.text}`;$("circuitVisual").classList.remove("race-live");renderChoices(s.choices,i=>developmentChoice(i));
}
function renderChoices(items,handler){$("choices").innerHTML=items.map((c,i)=>`<button class="choice-btn" data-choice="${i}"><span class="choice-key">${String.fromCharCode(65+i)}</span><span><strong>${c.label}</strong><small>${c.desc}</small></span><span class="risk-tag">${c.tag||riskText(c.risk)}</span></button>`).join("");document.querySelectorAll("[data-choice]").forEach(b=>b.onclick=()=>handler(Number(b.dataset.choice)));}
function riskText(n=0){return n>=6?"极高风险":n>=3?"进取":n<0?"稳健":"标准";}
function developmentChoice(index){const s=development[state.devIndex],c=s.choices[index];applyEffects(c.effects);state.history.push({phase:"研发",title:s.title,choice:c.label});state.devIndex++;if(state.devIndex>=development.length){state.phase="season";state.raceIndex=0;}save();renderGame();}

// ============================================================
// 06. Race logic, AI strategy and race-result reports
// ============================================================

function championshipSituation(isFinalRound=false){
  const list=standings();
  const playerIndex=list.findIndex(d=>d.id===state.driverId);
  const me=list[playerIndex];
  const rival=playerIndex===0?list[1]:list[0];
  const gap=me.pts-rival.pts;
  const base={rank:playerIndex+1,points:me.pts,rival,gap,clinched:false,eliminated:false};

  if(!isFinalRound){
    if(me.pts===0&&rival.pts===0)return {...base,line:"赛前积分形势：新赛季从零开始，所有车手都还没有积分。"};
    if(playerIndex===0)return {...base,line:`赛前积分形势：你以 ${me.pts} 分领跑，领先 ${rival.name} ${gap} 分。`};
    return {...base,line:`赛前积分形势：你以 ${me.pts} 分排名 P${playerIndex+1}，落后榜首 ${rival.name} ${Math.abs(gap)} 分。`};
  }

  if(playerIndex===0&&gap>25){
    return {...base,clinched:true,title:"冠军已经锁定，最后一站为赛季收尾",line:`你以 ${me.pts} 分领跑，领先 ${rival.name} ${gap} 分。即使对手取胜，你也已提前锁定车手总冠军。`};
  }
  if(playerIndex===0){
    const needed=26-gap;
    let safePos=null;
    for(let i=POINTS.length-1;i>=0;i--){if(POINTS[i]>=needed){safePos=i+1;break;}}
    const safeText=safePos?`如果 ${rival.name} 获胜，你至少需要获得 P${safePos} 才能确保积分领先。`:`你必须尽量在 ${rival.name} 前方完赛。`;
    return {...base,title:`最后一站：你带着 ${gap} 分优势进入决战`,line:`你以 ${me.pts} 分排名 P1，${rival.name} 以 ${rival.pts} 分紧随其后。${safeText}`};
  }
  if(Math.abs(gap)>25){
    return {...base,eliminated:true,title:"冠军已无数学可能，最后一站争取最佳排名",line:`你以 ${me.pts} 分排名 P${playerIndex+1}，落后榜首 ${rival.name} ${Math.abs(gap)} 分。单站最多25分，冠军已经无法追回，但年度排名仍可能改变。`};
  }
  return {...base,title:`最后一站：落后 ${Math.abs(gap)} 分，冠军仍有机会`,line:`你以 ${me.pts} 分排名 P${playerIndex+1}，落后榜首 ${rival.name} ${Math.abs(gap)} 分。你必须比对手至少多拿 ${Math.abs(gap)+1} 分，才能反超夺冠。`};
}

function renderRace(){
  const r=races[state.raceIndex];
  const scenario=raceScenario(r,state.raceIndex);
  const isFinalRound=state.raceIndex===races.length-1;
  const situation=championshipSituation(isFinalRound);
  let title=isFinalRound?situation.title:scenario.title;
  let text=scenario.text;
  let choices=scenario.choices;
  if(isFinalRound){
    text=text.replace("积分榜已经没有退路。","");
    choices=scenario.choices.map((choice,index)=>({...choice}));
    choices[0].desc=situation.clinched?"以世界冠军身份争取收官胜利。":situation.eliminated?"用一场胜利结束这个赛季。":"不计算保底，主动争取最高分。";
    choices[1].desc=situation.clinched?"控制风险，完整跑完冠军赛季。":situation.rank===1?`围绕对 ${situation.rival.name} 的 ${situation.gap} 分优势管理比赛。`:`紧盯 ${situation.rival.name}，等待直接反击机会。`;
    choices[2].desc=situation.clinched?"在没有积分压力时尝试不同路线。":situation.eliminated?"用轮胎差异冲击领奖台。":`制造策略差异，争取净追回 ${Math.abs(situation.gap)+1} 分。`;
  }
  $("phaseChip").textContent="正式赛季";$("roundLabel").textContent=`第 ${state.raceIndex+1} / ${races.length} 站`;$("raceCountry").textContent=r.country;$("raceCode").textContent=r.code;$("storyKicker").textContent=`${r.name} · 当前 P${situation.rank}`;$("storyTitle").textContent=title;$("storyText").textContent=`${situation.line}\n\n${text.trim()}`;$("circuitVisual").classList.add("race-live");renderChoices(choices,i=>raceChoice(i));
}
function modeTrackFit(mode,type){
  const table={
    balanced:{balanced:2.4,speed:.8,tyre:.8,strategy:.8,reliability:1.1},
    attack:{balanced:.9,speed:2.8,tyre:-1.4,strategy:.5,reliability:-2.2},
    tyre:{balanced:.5,speed:-.8,tyre:3.1,strategy:.7,reliability:.9},
    strategy:{balanced:1.1,speed:.4,tyre:.9,strategy:3.2,reliability:.6},
    reliability:{balanced:.2,speed:-1.2,tyre:.8,strategy:-.3,reliability:3.4}
  };
  return (table[mode]&&table[mode][type])||0;
}
function modeCapability(mode,car){
  if(mode==="attack")return (car.speed-75)*.11;
  if(mode==="tyre")return (car.tyre-75)*.12;
  if(mode==="strategy")return (car.strategy-75)*.12;
  if(mode==="reliability")return (car.reliability-75)*.11;
  return ((car.speed+car.tyre+car.strategy+car.reliability)/4-75)*.07;
}
function strategicRaceEffect(r,c,car){
  let effect=(c.bonus||0)+modeTrackFit(c.mode,r.type)+modeCapability(c.mode,car);
  if(c.mode==="attack"&&car.reliability<76)effect-=Math.max(0,(76-car.reliability)*.08);
  if(c.mode==="reliability"&&r.type!=="reliability")effect-=1.2;
  if(c.mode==="strategy"&&r.sprint)effect+=.6;
  if(r.type==="balanced"&&c.mode==="balanced")effect+=.8;
  return effect;
}
function teamAggression(teamId){
  return ({redbull:.9,ferrari:.55,mclaren:.35,rb:.35,williams:.25,cadillac:.2,mercedes:-.2,aston:-.15,alpine:.05,haas:.1,audi:-.05}[teamId]||0);
}
function driverRaceContext(d){
  const list=standings();
  const rank=list.findIndex(x=>x.id===d.id)+1;
  const leader=list[0];
  const pts=state.points[d.id]||0;
  const gap=pts-(leader?.pts||0);
  return {rank,gap,leader};
}
function aiChoiceIndex(d,r,scenario=raceScenario(r,state.raceIndex)){
  const teamId=rosterTeam(d.id),t=effectiveTeam(teamId),ctx=driverRaceContext(d);
  const urgency=ctx.rank===1?0:clamp(Math.abs(ctx.gap)/35,0,2.4);
  let bestIndex=0,bestScore=-Infinity;
  scenario.choices.forEach((choice,index)=>{
    let score=strategicRaceEffect(r,choice,t);
    score+=teamAggression(teamId);
    score+=(d.experience-80)*.015+(d.consistency-82)*.012;
    score-=Math.max(0,choice.risk||0)*((100-t.reliability)/70+Math.max(0,1.1-urgency)*.35);
    if(choice.mode==="attack")score+=urgency*1.4+teamAggression(teamId);
    if(choice.mode==="strategy")score+=(t.strategy-75)*.04+urgency*.45;
    if(choice.mode==="tyre")score+=(t.tyre-75)*.04;
    if(choice.mode==="reliability")score+=(t.reliability-75)*.04-urgency*.55;
    if(ctx.rank===1&&choice.risk<2)score+=1.4;
    score+=(random()-.5)*1.2;
    if(score>bestScore){bestScore=score;bestIndex=index;}
  });
  return bestIndex;
}
function teamRaceStats(teamId){
  const t=effectiveTeam(teamId);
  if(teamId===state.teamId&&state.stats)return {...t,reliability:state.stats.reliability,strategy:state.stats.strategy,tyre:state.stats.tyre,speed:state.stats.speed};
  return t;
}
function weightedIncident(items){
  const total=items.reduce((sum,x)=>sum+x.weight,0);
  let roll=random()*total;
  for(const item of items){roll-=item.weight;if(roll<=0)return item;}
  return items[items.length-1];
}
function setbackPenalty({driver:d,team:t,choice,eventType}){
  const pace=((d.rating||80)+(t.base||75)+(t.speed||75))/3;
  const execution=((t.strategy||75)+(d.experience||75))/2;
  const recovery=clamp((pace-78)*.11+(execution-78)*.07,0,3.4);
  const riskCost=Math.max(0,choice.risk||0)*.45;
  const base=eventType==="pit"?5.8:eventType==="mistake"?6.8:7.4;
  const variance=random()*2.6;
  return clamp(base+riskCost+variance-recovery,3.2,12.5);
}
function raceIncidentChances({driver:d,team:t,choice,race:r,accumulatedRisk=0}){
  const risk=(choice.risk||0)+accumulatedRisk;
  const reliability=t.reliability||75,consistency=d.consistency||80,experience=d.experience||75,tyre=t.tyre||75;
  const isReliabilityRace=r.type==="reliability",isTyreRace=r.type==="tyre";
  const load=choice.mode==="attack"?1.18:choice.mode==="reliability"?.68:1;
  return {
    mechanical:clamp((.005+Math.max(0,86-reliability)*.00115-Math.max(0,reliability-86)*.00045+risk*.0009+(isReliabilityRace?.004:0))*load,.001,.07),
    driver:clamp(.004+Math.max(0,82-consistency)*.00135-Math.max(0,consistency-82)*.00025+Math.max(0,78-experience)*.0008-Math.max(0,experience-84)*.00008+risk*.0012+(choice.mode==="attack"?.006:0),.0008,.075),
    tyre:clamp(.003+Math.max(0,82-tyre)*.00075-Math.max(0,tyre-84)*.00012+risk*.00065+(isTyreRace?.004:0)+(choice.mode==="tyre"?-.002:0),.001,.035)
  };
}
function resolveRaceIncident({driver:d,team:t,choice,race:r,isPlayer=false,auto=false}){
  // Persistent risk is a consequence of the player's own aggressive calls.
  // System control receives the same per-race risk treatment as an AI driver.
  const accumulatedRisk=isPlayer&&!auto?Math.min(state.stats.risk||0,12)*.18:0;
  const risk=(choice.risk||0)+accumulatedRisk;
  const reliability=t.reliability||75,consistency=d.consistency||80,experience=d.experience||75,tyre=t.tyre||75;
  const eliteReliability=reliability>=88;
  const solidDriver=consistency>=80&&experience>=78;
  // Each terminal event has one clear owner: car reliability, driver
  // consistency/experience, or tyre performance. High ratings continue to
  // reduce risk instead of hitting a relatively high probability floor.
  const chances=raceIncidentChances({driver:d,team:t,choice,race:r,accumulatedRisk});
  const mechanicalChance=chances.mechanical,driverChance=chances.driver,tyreChance=chances.tyre;
  const dnfEvents=[
    {type:"mechanical",chance:mechanicalChance,weight:mechanicalChance},
    {type:"driver",chance:driverChance,weight:driverChance},
    {type:"tyre",chance:tyreChance,weight:tyreChance}
  ];
  const protectedAutoRun=isPlayer&&auto&&consistency>=90&&reliability>=88;
  const priorDnfs=isPlayer?(state.dnfs||0):0;
  const repeatProtection=protectedAutoRun&&priorDnfs===1?.18:1;
  const dnfCap=eliteReliability&&solidDriver?.04:.12;
  const terminalChance=clamp(dnfEvents.reduce((sum,x)=>sum+x.chance,0),.002,dnfCap)*repeatProtection;
  if(random()<terminalChance){
    const event=weightedIncident(dnfEvents);
    // A top, conservatively system-controlled package may still suffer a bad
    // race, but a third terminal event is converted into a severe setback.
    if(protectedAutoRun&&priorDnfs>=2){
      const protectedReasons={mechanical:"赛车出现故障，但车队及时切换保护模式坚持完赛",driver:"发生接触后仍带伤坚持完赛",tyre:"轮胎受损后紧急进站并坚持完赛"};
      return {type:"setback",subtype:event.type,retired:false,reason:protectedReasons[event.type],scorePenalty:16+random()*8,severity:"major"};
    }
    const mechanical=["动力单元故障退赛","变速箱故障退赛","液压系统故障退赛","电气故障退赛","冷却问题退赛","悬挂故障退赛"];
    const driverErrors=["碰撞受损退赛","打滑撞墙退赛","冲出赛道陷车退赛","攻防中接触退赛"];
    const tyres=["爆胎退赛","轮胎损伤退赛"];
    if(event.type==="mechanical")return {type:"mechanical",retired:true,reason:mechanical[Math.floor(random()*mechanical.length)],scorePenalty:70+random()*18,severity:"terminal"};
    if(event.type==="driver")return {type:"driver",retired:true,reason:driverErrors[Math.floor(random()*driverErrors.length)],scorePenalty:64+random()*18,severity:"terminal"};
    return {type:"tyre",retired:true,reason:tyres[Math.floor(random()*tyres.length)],scorePenalty:58+random()*16,severity:"terminal"};
  }
  const setbackEvents=[
    {type:"pit",chance:clamp(.024+risk*.0035+(choice.mode==="strategy"?-.006:0),.012,.075),weight:1.2},
    {type:"mistake",chance:clamp(.014+Math.max(0,84-consistency)*.001+risk*.0025,.008,.06),weight:1},
    {type:"strategy",chance:clamp(.014+Math.max(0,84-(t.strategy||75))*.0012+risk*.002+(choice.mode==="strategy"?-.005:0),.006,.055),weight:.9}
  ];
  const setbackChance=clamp(setbackEvents.reduce((sum,x)=>sum+x.chance,0),.018,.13);
  if(random()>=setbackChance)return null;
  const event=weightedIncident(setbackEvents);
  const reasons={pit:"一次慢进站损失时间",mistake:"比赛中的小失误导致名次下滑",strategy:"策略窗口判断失误导致名次下滑"};
  const scorePenalty=setbackPenalty({driver:d,team:t,choice,eventType:event.type});
  const severity=scorePenalty<5.8?"minor":"medium";
  return {type:"setback",subtype:event.type,retired:false,reason:reasons[event.type],scorePenalty,severity};
}
function playerPerformance(r,c,auto=false){
  const d=driver(state.driverId),t=effectiveTeam(state.teamId);let score=d.rating*.42+t.base*.18+state.stats.speed*.14+state.stats.tyre*.08+state.stats.strategy*.08+state.stats.reliability*.05+strategicRaceEffect(r,c,state.stats);
  if(r.type==="speed")score+=(state.stats.speed-75)*.12;
  if(r.type==="tyre")score+=(state.stats.tyre-75)*.14;
  if(r.type==="strategy")score+=(state.stats.strategy-75)*.14;
  if(r.type==="reliability")score+=(state.stats.reliability-75)*.14;
  score-=customAdaptationPenalty(d,t);
  const incident=resolveRaceIncident({driver:d,team:teamRaceStats(state.teamId),choice:c,race:r,isPlayer:true,auto});
  if(incident)score-=incident.scorePenalty;
  score+=(random()-.5)*10;return {score,incident};
}
function customAdaptationPenalty(d,t){
  if(state.careerMode!=="custom"||d.id!==state.driverId)return 0;
  const seasons=state.career?.seasons||0;
  const seasonPenalty=seasons===0?2.8:seasons===1?1.2:0;
  const experiencePenalty=Math.max(0,78-d.experience)*.03;
  const consistencyPenalty=Math.max(0,78-d.consistency)*.02;
  const eliteSeatPenalty=t.base>=84?(t.base-82)*.45:0;
  return seasonPenalty+experiencePenalty+consistencyPenalty+eliteSeatPenalty;
}
function aiPerformanceDetail(d,r,scenario=raceScenario(r,state.raceIndex)){
  const teamId=rosterTeam(d.id),t=teamRaceStats(teamId),choice=scenario.choices[aiChoiceIndex(d,r,scenario)];
  let s=d.rating*.52+t.base*.28+t.reliability*.08+t.strategy*.07+strategicRaceEffect(r,choice,t)*.65+(random()-.5)*10;
  if(r.type==="speed")s+=(t.speed-75)*.06;
  if(r.type==="tyre")s+=(t.tyre-75)*.07;
  if(r.type==="strategy")s+=(t.strategy-75)*.07;
  if(r.type==="reliability")s+=(t.reliability-75)*.07;
  const incident=resolveRaceIncident({driver:d,team:t,choice,race:r,isPlayer:false});
  if(incident)s-=incident.scorePenalty;
  return {score:s,choice,incident};
}
function aiPerformance(d,r){
  return aiPerformanceDetail(d,r).score;
}
function playerRaceRole(situation){
  const rank=situation.rank||22;
  const seasons=state.career?.seasons||0;
  if(state.careerMode==="custom"&&seasons===0)return {name:"rookie",riskBias:1.35,attackBonus:-.9,reliabilityBonus:.9};
  if(state.careerMode==="custom"&&seasons===1)return {name:"developing",riskBias:1.16,attackBonus:-.35,reliabilityBonus:.45};
  if(rank<=3&&Math.abs(situation.gap||0)<=45)return {name:"title",riskBias:1.28,attackBonus:-.35,reliabilityBonus:.85};
  if(rank<=6)return {name:"podium",riskBias:1.02,attackBonus:.45,reliabilityBonus:.1};
  if(rank<=12)return {name:"points",riskBias:1.22,attackBonus:-.35,reliabilityBonus:.65};
  return {name:"rebuild",riskBias:1.38,attackBonus:-.75,reliabilityBonus:1.1};
}
function automaticChoiceIndex(r,scenario=raceScenario(r,state.raceIndex)){
  const isFinal=state.raceIndex===races.length-1;
  const situation=championshipSituation(isFinal);
  if(isFinal&&situation.clinched)return 1;
  if(isFinal&&situation.eliminated)return 0;
  if(isFinal&&situation.rank===1)return 1;
  const role=playerRaceRole(situation);
  const reliabilityFactor=(100-state.stats.reliability)/22;
  const rawUrgency=situation.rank===1?0:Math.min(2.2,Math.abs(situation.gap)/15);
  const urgency=role.name==="rookie"?Math.min(rawUrgency,.75):role.name==="developing"?Math.min(rawUrgency,1.15):rawUrgency;
  const titleManagement=role.name==="title"||situation.rank===1;
  const dnfCaution=Math.min(state.dnfs||0,3)*.55;
  let bestIndex=0,bestScore=-Infinity;
  scenario.choices.forEach((choice,index)=>{
    let score=choice.bonus*2-Math.max(0,choice.risk||0)*(reliabilityFactor+Math.max(0,1-urgency))*role.riskBias;
    if(choice.mode==="strategy")score+=(state.stats.strategy-70)*.12;
    if(choice.mode==="tyre")score+=(state.stats.tyre-70)*.12;
    if(choice.mode==="reliability")score+=(state.stats.reliability-70)*.1+role.reliabilityBonus;
    if(choice.mode==="attack")score+=urgency*2+role.attackBonus;
    if(titleManagement&&choice.risk>1)score-=choice.risk*.75;
    if(titleManagement&&choice.risk<=0)score+=1.4;
    if(dnfCaution&&choice.risk>1)score-=dnfCaution*choice.risk;
    if(dnfCaution&&choice.risk<=0)score+=dnfCaution;
    if(state.stats.trust<62&&choice.risk>2)score-=1.4;
    if(state.stats.risk>=10&&choice.risk>1)score-=1.6;
    if(situation.rank===1&&choice.risk<2)score+=2;
    if(score>bestScore){bestScore=score;bestIndex=index;}
  });
  return bestIndex;
}
function autoRace(){
  if(!state||state.phase!=="season"||$("resultModal").classList.contains("open"))return;
  const r=races[state.raceIndex];
  const scenario=raceScenario(r,state.raceIndex);
  raceChoice(automaticChoiceIndex(r,scenario),true);
}
function trackSeasonRace(r,results,sprint){
  if(state.careerMode!=="custom")return;
  ensureSeasonTracking();
  results.forEach(entry=>{
    const d=driver(entry.id),stat=state.seasonDriverStats[entry.id]||emptySeasonDriverStat(d);
    stat.teamId=rosterTeam(entry.id);stat.starts++;
    if(entry.incident?.retired)stat.dnfs++;
    else{
      if(entry.pos===1)stat.wins++;
      if(entry.pos<=3)stat.podiums++;
      stat.bestFinish=stat.bestFinish===null?entry.pos:Math.min(stat.bestFinish,entry.pos);
    }
    state.seasonDriverStats[entry.id]=stat;
  });
  const identity=entry=>{const d=driver(entry.id);return {pos:entry.pos,id:d.id,name:d.name,short:d.short,teamId:rosterTeam(entry.id)};};
  const player=results.find(x=>x.id===state.driverId),sprintEntry=(sprint||[]).find(x=>x.id===state.driverId);
  state.seasonRaceHistory.push({code:r.code,name:r.name,podium:results.filter(x=>!x.incident?.retired).slice(0,3).map(identity),player:{pos:player?.incident?.retired?null:player?.pos||null,racePoints:player?.racePoints||0,sprintPoints:sprintEntry?.sprintPoints||0,retired:!!player?.incident?.retired,reason:player?.incident?.reason||null}});
}
function raceChoice(index,auto=false){
  const r=races[state.raceIndex],scenario=raceScenario(r,state.raceIndex),c=scenario.choices[index],p=playerPerformance(r,c,auto),beforeRanks=rankMap(standings());const results=racingDrivers().map(d=>{if(d.id===state.driverId)return {id:d.id,score:p.score,choice:c,incident:p.incident,player:true,racePoints:0,sprintPoints:0};const ai=aiPerformanceDetail(d,r,scenario);return {id:d.id,score:ai.score,choice:ai.choice,incident:ai.incident,player:false,racePoints:0,sprintPoints:0};}).sort((a,b)=>b.score-a.score);
  results.sort((a,b)=>(a.incident?.retired?1:0)-(b.incident?.retired?1:0)||b.score-a.score);
  const pos=results.findIndex(x=>x.id===state.driverId)+1;
  results.forEach((x,i)=>x.pos=i+1);
  results.filter(x=>!x.incident?.retired).slice(0,10).forEach((x,i)=>{x.racePoints=POINTS[i];state.points[x.id]+=POINTS[i];});
  let sprintGain=0;
  let sprint=[];
  if(r.sprint){sprint=results.slice().sort((a,b)=>(b.score+(random()-.5)*8)-(a.score+(random()-.5)*8));sprint.forEach((x,i)=>x.sprintPos=i+1);sprint.slice(0,8).forEach((x,i)=>{const pts=SPRINT_POINTS[i];x.sprintPoints=pts;state.points[x.id]+=pts;if(x.id===state.driverId)sprintGain=pts;});}
  if(!p.incident?.retired&&pos===1)state.wins++;if(!p.incident?.retired&&pos<=3)state.podiums++;if(p.incident?.retired)state.dnfs++;trackSeasonRace(r,results,sprint);
  const trustResult=settleRaceTrust({pos,incident:p.incident,choice:c,auto});
  state.stats.risk=auto?clamp(state.stats.risk-1,0,30):clamp(state.stats.risk+Math.max(-1,Math.round((c.risk||0)/3)),0,30);state.history.push({phase:"比赛",title:r.name,choice:c.label,pos,incident:p.incident,auto});
  const afterRanks=rankMap(standings());
  const report={results:results.map(x=>({...x,beforeRank:beforeRanks[x.id],afterRank:afterRanks[x.id]})),sprint:sprint.map(x=>({id:x.id,pos:x.sprintPos,points:x.sprintPoints||0})),teammateId:teammate()?.id||null,rivalId:championshipSituation(false).rival?.id||null};
  save();showRaceResult(r,c,pos,p.incident,sprintGain,auto,trustResult);renderRaceReport(report);
}
function settleRaceTrust({pos,incident,choice,auto}){
  const reasons=[];
  let positive=0,negative=0;
  const pointsFinish=!incident?.retired&&pos<=10;
  if(pointsFinish){
    state.pointsStreak=(state.pointsStreak||0)+1;
    if(pos===1){positive+=2;reasons.push("分站胜利 +2");}
    else if(pos<=3){positive++;reasons.push("领奖台 +1");}
    if(state.pointsStreak>=3){positive++;state.pointsStreak=0;reasons.push("连续三站积分 +1");}
  }else state.pointsStreak=0;
  if(!auto&&incident?.retired&&(choice.risk||0)>1){negative=1;reasons.push("手动高风险策略退赛 -1");}
  const room=Math.max(0,10-(state.seasonTrustGain||0));
  const awarded=Math.min(positive,room);
  if(positive>awarded)reasons.push("比赛信任已达赛季上限");
  state.seasonTrustGain=(state.seasonTrustGain||0)+awarded;
  const delta=awarded-negative;
  state.stats.trust=clamp(state.stats.trust+delta,45,PLAYER_TRUST_CAP);
  return {delta,reasons,awarded};
}
function showRaceResult(r,c,pos,incident,sprintGain,auto=false,trustResult={delta:0,reasons:[]}){
  const afterRace=championshipSituation(false);
  const retired=!!incident?.retired,gain=retired?0:(pos<=10?POINTS[pos-1]:0);
  $("resultEyebrow").textContent=`ROUND ${state.raceIndex+1} · ${r.code}${auto?" · SYSTEM CONTROL":""}`;$("resultPosition").textContent=retired?"DNF":`P${pos}`;$("resultTitle").textContent=retired?"遗憾退赛":pos===1?"分站胜利":pos<=3?"登上领奖台":pos<=10?"带回积分":"艰难周末";$("resultText").textContent=`${auto?`系统根据当前积分、赛车属性和风险，选择了“${c.label}”。\n\n`:""}${c.story}${incident?` 然而，${incident.reason}。`:""}\n\n${afterRace.line.replace("赛前积分形势：","本站结束后：")}`;
  const trustText=trustResult.reasons.length?`<span title="${escapeHtml(trustResult.reasons.join("；"))}">信任 ${trustResult.delta>=0?"+":""}${trustResult.delta}</span>`:"";
  $("resultGain").innerHTML=`<span>正赛 +${gain} 分</span>${sprintGain?`<span>冲刺 +${sprintGain} 分</span>`:""}<span>赛季积分 ${state.points[state.driverId]}</span>${trustText}`;$("resultModal").classList.add("open");pendingAction=()=>{state.raceIndex++;if(state.raceIndex>=races.length){completeSeason();state.phase="final";}save();renderGame();};
}
function resultMiniRow(entry){const d=driver(entry.id),total=(entry.racePoints||0)+(entry.sprintPoints||0),pos=entry.incident?.retired?"DNF":`P${entry.pos}`;return `<div class="race-report-row ${entry.id===state.driverId?"player":""}"><span>${pos}</span><strong>${escapeHtml(d.short)}</strong><small>${escapeHtml(teams[rosterTeam(entry.id)].zh)}</small><b>+${total}</b></div>`;}
function focusDriverCard(title,entry){if(!entry)return `<div class="race-report-focus"><h4>${escapeHtml(title)}</h4><p>暂无直接对比对象。</p></div>`;const d=driver(entry.id),pts=(entry.racePoints||0)+(entry.sprintPoints||0),change=rankDeltaText(entry.beforeRank,entry.afterRank),incident=entry.incident?` · ${entry.incident.reason}`:"",pos=entry.incident?.retired?"DNF":`P${entry.pos}`;return `<div class="race-report-focus"><h4>${escapeHtml(title)}</h4><p><strong>${escapeHtml(d.short)}</strong> ${pos}，本站 +${pts} 分，积分榜 ${change}${escapeHtml(incident)}</p></div>`;}
function renderRaceReport(report){
  const target=$("raceReport");if(!target||!report)return;
  const top10=report.results.slice(0,10).map(resultMiniRow).join("");
  const teammateEntry=report.results.find(x=>x.id===report.teammateId),rivalEntry=report.results.find(x=>x.id===report.rivalId);
  const incidents=report.results.filter(x=>x.incident).slice(0,4).map(x=>`${driver(x.id).short}：${x.incident.reason}`);
  const sprintText=report.sprint&&report.sprint.length?`<div class="race-report-sprint"><strong>冲刺赛前八</strong><span>${report.sprint.slice(0,8).map(x=>`${driver(x.id).short} P${x.pos} +${x.points}`).join(" · ")}</span></div>`:"";
  target.innerHTML=`<div class="race-report-grid"><section><h3>本站前十</h3>${top10}</section><section>${focusDriverCard("队友表现",teammateEntry)}${focusDriverCard("争冠对手",rivalEntry)}<div class="race-report-focus"><h4>关键事件</h4><p>${escapeHtml(incidents.length?incidents.join("；"):"本场没有重大事故，名次主要由速度和策略决定。")}</p></div>${sprintText}</section></div>`;
}

// Season completion is part of the contract/market flow because it creates
// the record used by offers, negotiation chance and next-season adjustments.
function completeSeason(){
  if(state.seasonCompletedYear===state.seasonYear)return state.career.records[state.career.records.length-1];
  const list=state.careerMode==="custom"?historicalDriverStandings().map(d=>({...driver(d.id),pts:d.points,activeTeam:d.teamId})):standings();
  const rank=list.findIndex(d=>d.id===state.driverId)+1;
  const me=list[rank-1];
  const teammateReview=teammateComparisonFromStandings(list);
  const record={year:state.seasonYear,rank,points:me.pts,wins:state.wins,podiums:state.podiums,dnfs:state.dnfs,teamId:state.teamId,teammate:teammateReview};
  record.trustSettlement=settleSeasonTrust(record,state.currentContract);
  state.career.seasons++;
  if(rank===1)state.career.titles++;
  state.career.totalWins+=state.wins;
  state.career.totalPodiums+=state.podiums;
  state.career.records.push(record);
  if(state.careerMode==="custom")state.career.seasonArchives.push(buildSeasonArchive(record));
  state.seasonCompletedYear=state.seasonYear;
  const growthLine=awardCustomGrowth(record);
  const teammateLine=teammateSeasonLine(teammateReview);
  state.lastSeasonReview=`${state.seasonYear} 赛季：你以 ${me.pts} 分排名 P${rank}，取得 ${state.wins} 场胜利和 ${state.podiums} 次领奖台。${teammateLine?` ${teammateLine}`:""} 信任结算：${record.trustSettlement.summary}。${growthLine?` ${growthLine}`:""}`;
  return record;
}
function seasonResultComparator(a,b){
  return b.points-a.points||b.wins-a.wins||b.podiums-a.podiums||(a.bestFinish??99)-(b.bestFinish??99)||String(a.id).localeCompare(String(b.id));
}
function historicalDriverStandings(){
  ensureSeasonTracking();
  return racingDrivers().map(d=>{const s=state.seasonDriverStats[d.id]||emptySeasonDriverStat(d);return {id:d.id,name:d.name,short:d.short,teamId:rosterTeam(d.id),age:d.age??null,rating:d.rating,experience:d.experience,consistency:d.consistency,points:state.points[d.id]||0,wins:s.wins||0,podiums:s.podiums||0,bestFinish:s.bestFinish??null,dnfs:s.dnfs||0};}).sort(seasonResultComparator).map((d,i)=>({...d,rank:i+1}));
}
function buildSeasonArchive(record){
  ensureSeasonTracking();
  const driverStandings=historicalDriverStandings();
  const constructorStandings=Object.keys(teams).map(teamId=>{
    const members=driverStandings.filter(d=>d.teamId===teamId),best=members.map(d=>d.bestFinish).filter(x=>x!==null);
    return {id:teamId,name:teams[teamId].zh,points:members.reduce((n,d)=>n+d.points,0),wins:members.reduce((n,d)=>n+d.wins,0),podiums:members.reduce((n,d)=>n+d.podiums,0),bestFinish:best.length?Math.min(...best):null,roster:members.map(d=>({id:d.id,name:d.name,short:d.short}))};
  }).sort(seasonResultComparator).map((t,i)=>({...t,rank:i+1}));
  const champion=driverStandings[0],constructorChampion=constructorStandings[0];
  const player={...record,age:state.customDriver?.age??null,attributes:state.customDriver?{rating:state.customDriver.rating,experience:state.customDriver.experience,consistency:state.customDriver.consistency}:null,lifecycleStage:state.customDriver?.age?lifecycleStage(state.customDriver.age).label:null};
  return {year:state.seasonYear,complete:!!state.seasonHistoryComplete,partialReason:state.seasonHistoryComplete?null:"upgraded_mid_season",driverChampion:champion?{id:champion.id,name:champion.name,short:champion.short,teamId:champion.teamId,points:champion.points}:null,constructorChampion:constructorChampion?{teamId:constructorChampion.id,name:constructorChampion.name,points:constructorChampion.points}:null,driverStandings,constructorStandings,races:(state.seasonRaceHistory||[]).map(x=>JSON.parse(JSON.stringify(x))),player:JSON.parse(JSON.stringify(player))};
}
function contractTargetCodeFor(teamId,proof=false){
  const base=effectiveTeam(teamId).base;
  if(proof)return "proof";
  if(base>=86)return "titleCore";
  if(base>=78)return "podium";
  if(base>=70)return "midfield";
  return "rebuild";
}
function contractTargetText(code){
  return {titleCore:"年度前三并取得至少 3 场胜利。",proof:"年度前十，并将与队友的分差控制在 15 分以内。",podium:"至少取得 1 场胜利。",midfield:"年度排名进入前十。",rebuild:"取得至少 1 个积分。"}[code]||"完成本赛季目标。";
}
function contractTargetMet(record,contract){
  const code=contract?.targetCode||contractTargetCodeFor(record.teamId,!!contract?.proof);
  if(code==="titleCore")return record.rank<=3&&record.wins>=3;
  if(code==="proof")return record.rank<=10&&(record.teammate?.pointsGap??-Infinity)>=-15;
  if(code==="podium")return record.wins>=1;
  if(code==="midfield")return record.rank<=10;
  return record.points>0;
}
function settleSeasonTrust(record,contract){
  const teammateDelta=record.teammate?.beatTeammate?3:record.teammate?.level==="poor"?-2:0;
  const targetMet=contractTargetMet(record,contract),targetDelta=targetMet?4:-2;
  const delta=teammateDelta+targetDelta;
  state.stats.trust=clamp(state.stats.trust+delta,45,PLAYER_TRUST_CAP);
  return {delta,teammateDelta,targetDelta,targetMet,summary:`${record.teammate?.beatTeammate?"击败队友 +3":record.teammate?.level==="poor"?"明显落后队友 -2":"队友对比不变"}，${targetMet?"完成合同目标 +4":"未完成合同目标 -2"}`};
}
function awardCustomGrowth(record){
  if(state.careerMode!=="custom"||!state.customDriver)return "";
  let points=4;
  if(record.rank<=10)points++;
  if(record.rank<=6)points++;
  if(record.rank<=3)points++;
  if(record.rank===1)points++;
  if(record.wins>=2)points++;
  if(record.podiums>=4)points++;
  if(record.teammate?.beatTeammate)points++;
  if(record.teammate?.level==="dominant")points++;
  if(record.dnfs>=3)points--;
  const avg=(state.customDriver.rating+state.customDriver.experience+state.customDriver.consistency)/3;
  if(avg<82)points+=2;
  else if(avg<86)points++;
  points=clamp(points,3,12);
  state.customDriver.growthPoints=(state.customDriver.growthPoints||0)+points;
  state.customDriver.growthLog=state.customDriver.growthLog||[];
  state.customDriver.growthLog.push({year:record.year,points,rank:record.rank,teammate:record.teammate?.label||"无队友记录"});
  return `自建成长：获得 ${points} 点成长点。`;
}
function teammateComparisonFromStandings(list=standings()){
  const mate=teammate();
  if(!mate)return null;
  const playerIndex=list.findIndex(d=>d.id===state.driverId);
  const teammateIndex=list.findIndex(d=>d.id===mate.id);
  const me=list[playerIndex],tm=list[teammateIndex];
  if(playerIndex<0||teammateIndex<0||!me||!tm)return null;
  const pointsGap=(me.pts||0)-(tm.pts||0);
  const rankGap=(teammateIndex+1)-(playerIndex+1);
  const beatTeammate=pointsGap>0||(pointsGap===0&&playerIndex<teammateIndex);
  let level,label,marketBonus;
  if(pointsGap>=30||rankGap>=3){level="dominant";label="压制队友";marketBonus=12;}
  else if(pointsGap>0){level="ahead";label="击败队友";marketBonus=8;}
  else if(pointsGap===0||pointsGap>=-15){level="close";label="接近队友";marketBonus=2;}
  else if(pointsGap>=-40){level="behind";label="落后队友";marketBonus=-6;}
  else{level="poor";label="明显落后";marketBonus=-12;}
  return {
    teammateId:mate.id,
    teammateName:mate.name,
    teammateShort:mate.short,
    teammateRank:teammateIndex+1,
    teammatePoints:tm.pts||0,
    pointsGap,
    rankGap,
    beatTeammate,
    level,
    label,
    marketBonus
  };
}
function teammateSeasonLine(review){
  if(!review)return "";
  const absGap=Math.abs(review.pointsGap);
  const gapText=review.pointsGap>=0?`领先 ${absGap} 分`:`落后 ${absGap} 分`;
  return `队友对比：${review.label}，对 ${review.teammateShort} ${gapText}，队友排名 P${review.teammateRank}。`;
}

// ============================================================
// 07. Season completion, contracts, market and negotiation
// ============================================================

const negotiationTerms=[
  {id:"numberOne",label:"一号车手地位",desc:"信任提高、压力下降，但强队更难接受。",difficulty:18},
  {id:"priorityResources",label:"更多研发资源",desc:"下赛季速度和策略收益更高，年度期待同步上升。",difficulty:15},
  {id:"lowerTarget",label:"降低年度目标",desc:"压力下降、容错更高，但争冠队通常抗拒。",difficulty:12},
  {id:"longContract",label:"更长合同",desc:"合同稳定性提高，续约叙事更强。",difficulty:10},
  {id:"aggressiveTech",label:"激进技术路线",desc:"赛车上限提高，但可靠性和累计风险更吃紧。",difficulty:13}
];
function ensureNegotiations(){
  if(!state.negotiations||state.negotiations.year!==state.seasonYear)state.negotiations={year:state.seasonYear,teams:{}};
  return state.negotiations;
}
function negotiationInfo(teamId){
  const n=ensureNegotiations();
  n.teams[teamId]=n.teams[teamId]||{attempts:0,withdrawn:false,acceptedTerms:[],lastResult:""};
  return n.teams[teamId];
}
function teamNegotiationProfile(teamId,record){
  const t=effectiveTeam(teamId),home=teamId===state.teamId;
  return {
    patience:clamp(Math.round(2+(home?1:0)+(t.base<78?1:0)-(t.base>=88&&record.rank>3?1:0)),1,3),
    budget:clamp(Math.round(100-t.base+(record.rank<=3?10:0)+(home?5:0)),8,42),
    ambition:clamp(Math.round(t.base+(record.rank<=3?10:record.rank<=8?4:0)),55,98),
    statusFlex:clamp(Math.round(95-t.base+(home?12:0)+(record.rank<=3?10:0)),10,80),
    riskAppetite:clamp(Math.round(70-t.reliability+teamAggression(teamId)*20+(record.rank>6?8:0)),8,78)
  };
}
function termDifficulty(termId,offer,record){
  const profile=offer.profile||teamNegotiationProfile(offer.teamId,record),t=effectiveTeam(offer.teamId);
  if(termId==="numberOne")return 20+Math.max(0,t.base-76)*.45-profile.statusFlex*.16;
  if(termId==="priorityResources")return 18-profile.budget*.28+(t.base>=88?7:0);
  if(termId==="lowerTarget")return 10+Math.max(0,profile.ambition-76)*.28;
  if(termId==="longContract")return 12+(t.base>=86?8:0)-(offer.home?4:0);
  if(termId==="aggressiveTech")return 12-profile.riskAppetite*.18+(t.reliability<74?-4:3);
  return 12;
}
function trustLevel(value){return value>=90?"核心":value>=80?"高":value>=60?"正常":"低";}
function negotiationTrustValue(offer){return offer.home?(state.stats.trust||70):(offer.trust||70);}
function trustNegotiationModifier(offer,selected=[]){
  const trust=negotiationTrustValue(offer);
  let modifier=clamp(Math.round((trust-70)/4),-6,6);
  if(selected.some(id=>id==="numberOne"||id==="priorityResources"))modifier+=trust>=90?2:trust>=80?1:trust<60?-2:0;
  return clamp(modifier,-6,6);
}
function negotiationChanceBreakdown(offer,selected,record,info){
  let base=48+(record.rank===1?22:record.rank<=3?15:record.rank<=6?9:record.rank<=10?3:-6)+record.wins*2+record.podiums-record.dnfs*5+(offer.home?10:0);
  selected.forEach(termId=>base-=termDifficulty(termId,offer,record));
  base-=info.attempts*18;
  const trust=trustNegotiationModifier(offer,selected);
  return {base:clamp(Math.round(base),8,88),trust,final:clamp(Math.round(base+trust),8,88),value:negotiationTrustValue(offer)};
}
function negotiationChance(offer,selected,record,info){
  return negotiationChanceBreakdown(offer,selected,record,info).final;
}
function chanceLabel(chance){return chance>=64?"高":chance>=38?"中":"低";}
function applyOfferTerms(offer,terms){
  const applied=new Set([...(offer.terms||[]),...terms]);
  const next={...offer,terms:[...applied]};
  if(applied.has("numberOne")){next.role=next.role.includes("一号车手")?next.role:`一号车手 · ${next.role.replace("续约 · ","")}`;next.trust=clamp(next.trust+8,45,99);next.pressure=clamp(next.pressure-5,45,99);}
  if(applied.has("priorityResources")){next.developmentRoom=clamp(next.developmentRoom+8,6,45);next.baseDelta=clamp(next.baseDelta+1,-3,7);next.pressure=clamp(next.pressure+4,45,99);}
  if(applied.has("lowerTarget"))next.pressure=clamp(next.pressure-10,45,99);
  if(applied.has("longContract"))next.length=2;
  if(applied.has("aggressiveTech")){next.baseDelta=clamp(next.baseDelta+2,-3,8);next.techRisk=2;}
  return next;
}
function isProofOffer(teamId,rank){
  return effectiveTeam(teamId).base>=84&&rank>6&&rank<=10;
}
function offerRole(teamId,rank){
  const base=effectiveTeam(teamId).base;
  if(isProofOffer(teamId,rank))return "证明合同";
  if(base>=86&&rank<=3)return "争冠核心";
  if(base>=82)return "领奖台领袖";
  if(base>=72)return "项目核心";
  return "重建领袖";
}
function offerTarget(teamId,rank){
  const base=effectiveTeam(teamId).base;
  if(isProofOffer(teamId,rank))return "用稳定积分证明席位价值，至少压缩与队友的差距。";
  if(base>=86)return rank<=3?"延续争冠，至少拿到 3 场胜利。":"重返争冠集团，年度前五。";
  if(base>=78)return "稳定领奖台竞争，冲击至少 1 场胜利。";
  if(base>=70)return "稳定拿分，推动赛车进入中游前列。";
  return "完成长期重建，争取首个稳定积分赛季。";
}
function projectedTeammate(teamId){
  return racingDrivers().filter(d=>d.id!==state.driverId&&rosterTeam(d.id)===teamId).sort((a,b)=>b.rating-a.rating)[0]||realDrivers().filter(d=>d.id!==state.driverId&&d.team===teamId).sort((a,b)=>b.rating-a.rating)[0];
}
function buildOffer(teamId,record,index){
  const t=effectiveTeam(teamId),rank=record.rank,home=teamId===state.teamId;
  const proof=isProofOffer(teamId,rank);
  const teammateBonus=record.teammate?.marketBonus||0;
  const teammatePressure=teammateBonus>=8?-2:teammateBonus<=-6?3:0;
  const pressure=clamp(Math.round(t.base+(proof?9:rank<=3?8:rank<=8?3:-2)+(home?-4:2)+teammatePressure),55,96);
  const room=clamp(Math.round(100-t.base+(rank>10?8:rank>3?4:0)),6,38);
  const baseDelta=clamp(Math.round((82-t.base)/8+(record.rank<=3?1:0)+(proof?-1:0)), -2, 5);
  const mate=projectedTeammate(teamId);
  const profile=teamNegotiationProfile(teamId,record);
  const targetCode=contractTargetCodeFor(teamId,proof);
  return {teamId,role:home?"续约 · "+offerRole(teamId,rank):offerRole(teamId,rank),target:contractTargetText(targetCode),targetCode,pressure,trust:clamp(86-pressure+record.podiums*2+(home?10:0)+(proof?-6:0)+Math.round(teammateBonus*.35),42,90),developmentRoom:room,baseDelta,teammateId:mate?.id||null,home,index,terms:[],length:1,techRisk:0,profile,proof};
}
function marketInterest(teamId,record){
  const t=effectiveTeam(teamId),rank=record.rank;
  const teammateBonus=record.teammate?.marketBonus||0;
  let interest=t.base*.45+record.points*.035+record.wins*3+record.podiums*1.4-record.dnfs*2+teammateBonus;
  if(teamId===state.teamId)interest+=18;
  if(teamId===state.teamId&&record.teammate?.beatTeammate)interest+=4;
  if(t.base>=86&&teammateBonus<0)interest+=teammateBonus*.5;
  if(rank===1)interest+=22;
  else if(rank<=3)interest+=t.base>=82?16:9;
  else if(rank<=6)interest+=t.base>=72&&t.base<90?12:-8;
  else if(rank<=10)interest+=t.base<82?12:-18;
  else interest+=t.base<74?14:-30;
  return interest;
}
function generateMarketOffers(){
  const record=completeSeason();
  if(state.marketOffers&&state.marketOffers.year===state.seasonYear)return state.marketOffers.offers;
  let candidates=Object.keys(teams).filter(teamId=>{
    if(teamId===state.teamId)return true;
    const base=effectiveTeam(teamId).base,rank=record.rank;
    if(rank===1)return true;
    if(rank<=3)return base>=78;
    if(rank<=6)return base>=70&&base<=92;
    if(rank<=10)return base<=82;
    return base<=74;
  }).map(teamId=>({teamId,score:marketInterest(teamId,record)})).sort((a,b)=>b.score-a.score);
  const current=candidates.find(x=>x.teamId===state.teamId)||{teamId:state.teamId,score:marketInterest(state.teamId,record)};
  candidates=[current,...candidates.filter(x=>x.teamId!==state.teamId)];
  const offers=candidates.slice(0,5).map((x,i)=>buildOffer(x.teamId,record,i));
  state.marketOffers={year:state.seasonYear,offers};
  save();
  return offers;
}
function marketSummaryHtml(record){
  const review=record.teammate;
  const teammateClass=review?.marketBonus>=8?"positive":review?.marketBonus<0?"negative":"neutral";
  const teammateMain=review?review.label:"暂无队友对比";
  const teammateDetail=review?`${review.pointsGap>=0?"领先":"落后"} ${Math.abs(review.pointsGap)} 分 · 队友 ${escapeHtml(review.teammateShort)} P${review.teammateRank}`:"本赛季没有稳定队友数据";
  return `<div class="market-summary">
    <div class="market-summary-card">
      <small>LAST SEASON</small>
      <strong>P${record.rank} · ${record.points} 分</strong>
      <span>${record.wins} 胜 · ${record.podiums} 次领奖台</span>
    </div>
    <div class="market-summary-card highlight ${teammateClass}">
      <small>TEAMMATE CHECK</small>
      <strong>${escapeHtml(teammateMain)}</strong>
      <span>${teammateDetail}</span>
    </div>
    <div class="market-summary-card">
      <small>NEXT MOVE</small>
      <strong>${state.seasonYear+1} 赛季合同</strong>
      <span>选择一份合同，决定新赛季车队和队友</span>
    </div>
  </div>`;
}
function renderMarket(){
  const record=completeSeason(),offers=generateMarketOffers();
  $("marketSeasonLabel").textContent=`${state.seasonYear} DRIVER MARKET`;
  $("marketIntro").innerHTML=marketSummaryHtml(record);
  $("negotiationPanel").classList.add("hidden");
  $("offerGrid").innerHTML=offers.map((o,i)=>marketOfferCard(o,i,record)).join("");
  document.querySelectorAll("[data-offer]").forEach(b=>b.onclick=()=>acceptMarketOffer(Number(b.dataset.offer)));
  document.querySelectorAll("[data-negotiate]").forEach(b=>b.onclick=()=>openNegotiation(Number(b.dataset.negotiate)));
  showView("market");
}
function openMarket(){
  if(state.retired||state.retirementAnnounced&&state.retirementSeason===state.seasonYear)return;
  state.phase="market";
  save();
  renderMarket();
}
function acceptMarketOffer(index){
  if(state.retired)return;
  const offer=generateMarketOffers()[index];
  if(!offer)return;
  const previous=teams[state.teamId].zh,displaced=movePlayerToTeam(offer.teamId);
  state.currentContract={...offer,fromTeam:previous,displacedDriverId:displaced?.id||null,year:state.seasonYear+1};
  startNextSeason(state.currentContract);
}
function marketOfferCard(o,i,record){
  const t=teams[o.teamId],mate=o.teammateId?driver(o.teammateId):null,info=negotiationInfo(o.teamId);
  const withdrawn=info.withdrawn;
  const terms=o.terms?.length?`<div class="offer-terms">已谈成：${o.terms.map(termLabel).join(" · ")}</div>`:"";
  const patienceLeft=Math.max(0,(o.profile?.patience||2)-info.attempts);
  const activeOffers=generateMarketOffers().filter(offer=>!negotiationInfo(offer.teamId).withdrawn).length;
  const safetyNote=!withdrawn&&activeOffers<=1?`<div class="offer-result">最后一份有效报价会保留原合同，但车队仍可能拒绝额外条件。</div>`:"";
  const proofNote=o.proof?`<div class="offer-terms">证明合同：强队愿意续约，但信任低、压力高，需要用稳定拿分证明席位。</div>`:"";
  const canNegotiate=!withdrawn&&patienceLeft>0;
  const patienceNote=!withdrawn&&patienceLeft<=0?`<div class="offer-result">谈判空间已耗尽，原合同仍可接受。</div>`:"";
  return `<article class="offer-card ${withdrawn?"withdrawn":""}" style="--card:${t.color}"><small>${o.home?"CURRENT TEAM":"NEW CONTRACT"}</small><h2>${t.zh}</h2><div class="offer-role">${o.role}</div><p class="offer-target">${o.target}</p><div class="offer-meta"><div><strong>${o.pressure}</strong><span>压力</span></div><div><strong>${o.trust}</strong><span>初始信任</span></div><div><strong>${o.developmentRoom}</strong><span>研发空间</span></div><div><strong>${o.baseDelta>=0?"+":""}${o.baseDelta}</strong><span>赛车修正</span></div></div><div class="offer-teammate">预计队友：${mate?mate.name:"待定"}</div><div class="offer-teammate">谈判耐心：${withdrawn?"报价已撤回":`${patienceLeft} / ${o.profile?.patience||2}`}</div>${proofNote}${terms}${info.lastResult?`<div class="offer-result">${escapeHtml(info.lastResult)}</div>`:""}${safetyNote}${patienceNote}<div class="offer-actions"><button class="offer-action" data-offer="${i}" ${withdrawn?"disabled":""}>接受合同</button><button class="offer-action ghost" data-negotiate="${i}" ${canNegotiate?"":"disabled"}>${canNegotiate?"谈判":"无谈判空间"}</button></div></article>`;
}
function termLabel(id){return negotiationTerms.find(t=>t.id===id)?.label||id;}
function openNegotiation(index){
  const record=completeSeason(),offer=generateMarketOffers()[index];if(!offer)return;
  const info=negotiationInfo(offer.teamId);if(info.withdrawn)return;
  const breakdown=negotiationChanceBreakdown(offer,["priorityResources"],record,info),chance=breakdown.final,left=Math.max(0,(offer.profile?.patience||2)-info.attempts);
  if(left<=0)return;
  const activeOffers=generateMarketOffers().filter(o=>!negotiationInfo(o.teamId).withdrawn).length;
  const safetyText=activeOffers<=1?"这是最后一份有效报价，原合同不会撤回，但额外条件可能被拒绝。":"强队更难让出地位和目标，中下游车队更愿意给资源与长期合同。";
  $("negotiationPanel").classList.remove("hidden");
  $("negotiationPanel").innerHTML=`<div class="negotiation-head"><div><p class="eyebrow">CONTRACT TALK</p><h2>${teams[offer.teamId].zh} 合同谈判</h2><p>最多选择 2 个条件。本队剩余谈判耐心：${left}。<span id="negotiationChancePreview">资源要求参考：基础 ${breakdown.base}% · 信任 ${breakdown.trust>=0?"+":""}${breakdown.trust}% · 最终 ${chance}%（${trustLevel(breakdown.value)}信任）。</span></p></div><button class="close-btn" id="closeNegotiation">×</button></div><div class="negotiation-options">${negotiationTerms.map(term=>{const already=offer.terms?.includes(term.id);return `<label class="term-option ${already?"done":""}"><input type="checkbox" value="${term.id}" ${already?"checked disabled":""}><span><strong>${term.label}</strong><small>${term.desc}</small></span></label>`;}).join("")}</div><div class="negotiation-actions"><button class="primary-btn" id="submitNegotiation" data-submit-negotiation="${index}">提交谈判</button><button class="ghost-btn" id="cancelNegotiation">取消</button></div><p class="negotiation-note" id="negotiationNote">提示：${safetyText}</p>`;
  $("closeNegotiation").onclick=closeNegotiation;$("cancelNegotiation").onclick=closeNegotiation;$("submitNegotiation").onclick=()=>submitNegotiation(index);
  $("negotiationPanel").querySelectorAll("input[type='checkbox']:not(:disabled)").forEach(input=>input.onchange=()=>updateNegotiationChancePreview(offer,record,info));
  $("negotiationPanel").scrollIntoView({behavior:"smooth",block:"start"});
}
function closeNegotiation(){$("negotiationPanel").classList.add("hidden");$("negotiationPanel").innerHTML="";}
function submitNegotiation(index){
  const record=completeSeason(),offers=generateMarketOffers(),offer=offers[index];if(!offer)return;
  const info=negotiationInfo(offer.teamId);
  if(Math.max(0,(offer.profile?.patience||2)-info.attempts)<=0){$("negotiationNote").textContent="谈判空间已耗尽，原合同仍可接受。";return;}
  const selected=[...$("negotiationPanel").querySelectorAll("input[type='checkbox']:checked:not(:disabled)")].map(x=>x.value);
  if(selected.length===0){$("negotiationNote").textContent="至少选择一个新条件，或者直接接受原合同。";return;}
  if(selected.length>2){$("negotiationNote").textContent="第一版谈判每次最多选择 2 个条件。";return;}
  const chance=negotiationChance(offer,selected,record,info),roll=random()*100;
  info.attempts++;
  let accepted=[];
  if(roll<=chance)accepted=selected;
  else if(roll<=chance+22&&selected.length>1)accepted=[selected[0]];
  if(accepted.length){
    offers[index]=applyOfferTerms(offer,accepted);
    info.acceptedTerms=[...new Set([...(info.acceptedTerms||[]),...accepted])];
    info.lastResult=accepted.length===selected.length?`车队接受了 ${accepted.map(termLabel).join("、")}。`:`车队只接受了 ${accepted.map(termLabel).join("、")}，其余条件暂缓。`;
  }else{
    const patience=offer.profile?.patience||2;
    const mustKeep=offers.filter(o=>!negotiationInfo(o.teamId).withdrawn).length<=1;
    if(info.attempts>=patience&&!mustKeep){info.withdrawn=true;info.lastResult="谈判破裂，车队撤回了这份报价。";}
    else info.lastResult="车队拒绝让步，但报价暂时保留。";
  }
  state.marketOffers.offers=offers;
  save();
  renderMarket();
}
function randInt(min,max){return Math.floor(random()*(max-min+1))+min;}
function generateTeamForm(record,contract=null){
  const form={};
  Object.keys(teams).forEach(teamId=>{
    const t=teams[teamId],isPlayerTeam=teamId===state.teamId;
    const catchup=t.base>=86?-1:t.base>=78?0:t.base>=70?1:2;
    const contractBoost=contract?.teamId===teamId&&contract.terms?.includes("priorityResources")?1:0;
    const championTax=isPlayerTeam&&record.rank===1?-1:0;
    const rebuildBoost=isPlayerTeam&&record.rank>10?1:0;
    const deltas={
      base:clamp(randInt(-2,2)+catchup+contractBoost+championTax+rebuildBoost,-3,3),
      speed:clamp(randInt(-3,3)+contractBoost+rebuildBoost+championTax,-4,4),
      tyre:clamp(randInt(-2,2)+(t.tyre<72?1:0),-3,3),
      reliability:clamp(randInt(-3,3)+(t.reliability<70?1:0),-4,4),
      strategy:clamp(randInt(-2,2)+(t.strategy<72?1:0),-3,3)
    };
    const total=TEAM_PERFORMANCE_KEYS.reduce((sum,k)=>sum+Math.abs(deltas[k]),0);
    const note=total>=10?"年度技术路线变化明显":deltas.base>=2?"规则窗口利用出色":deltas.base<=-2?"规则平衡带来压力":catchup>0?"重建项目获得追赶空间":"年度技术状态小幅波动";
    if(total>0)form[teamId]={...deltas,note};
  });
  return form;
}
function startNextSeason(contract=null){
  if(state.retired||state.retirementAnnounced&&state.retirementSeason===state.seasonYear)return;
  const record=completeSeason();
  state.teamForm=generateTeamForm(record,contract);
  const t=playerBaseStats(state.teamId);
  ["speed","tyre","reliability","strategy"].forEach(key=>{state.stats[key]=Math.round(state.stats[key]*.7+t[key]*.3);});
  let impact="";
  if(record.rank===1){
    state.stats.speed-=3;state.stats.reliability-=2;state.stats.trust+=6;state.stats.risk+=2;
    impact="卫冕冠军受到规则平衡和更高期待影响，赛车速度被压缩，但车队信任显著提高。";
  }else if(record.rank<=3){
    state.stats.speed+=2;state.stats.strategy+=3;state.stats.trust+=4;
    impact="争冠表现换来了更多研发资源，车队在速度和策略部门继续加码。";
  }else if(record.rank<=10){
    state.stats.speed+=4;state.stats.tyre+=2;state.stats.reliability+=2;state.stats.trust+=1;
    impact="车队批准了追赶计划，新赛车获得额外开发空间。";
  }else{
    state.stats.speed+=6;state.stats.tyre+=4;state.stats.reliability+=4;state.stats.trust-=2;
    impact="糟糕排名触发全面重建，基础赛车得到补强，但管理层耐心正在减少。";
  }
  if(contract){
    state.stats.speed+=contract.baseDelta;
    state.stats.strategy+=Math.round(contract.developmentRoom/14);
    state.stats.trust=Math.round((state.stats.trust+contract.trust)/2);
    if(contract.terms?.includes("numberOne"))state.stats.trust+=5;
    if(contract.terms?.includes("priorityResources")){state.stats.speed+=2;state.stats.strategy+=2;}
    if(contract.terms?.includes("lowerTarget"))state.stats.trust+=2;
    if(contract.terms?.includes("longContract"))state.stats.trust+=3;
    if(contract.terms?.includes("aggressiveTech")){state.stats.speed+=3;state.stats.reliability-=3;state.stats.risk+=contract.techRisk||2;}
    const mate=contract.teammateId?driver(contract.teammateId):teammate();
    impact+=`\n合同选择：${contract.fromTeam&&contract.fromTeam!==teams[contract.teamId].zh?`离开 ${contract.fromTeam}，加盟 `:"续约 "}${teams[contract.teamId].zh}，定位为${contract.role.replace("续约 · ","")}。${mate?`新队友是 ${mate.name}。`:""}`;
    if(contract.terms?.length)impact+=`谈判条款：${contract.terms.map(termLabel).join("、")}。`;
  }
  const formText=teamFormSummary(state.teamId);
  if(formText)impact+=`\n年度技术变化：${formText}。`;
  state.stats.risk=clamp(Math.round(state.stats.risk*.45),0,30);
  normalizeStatsObject(state.stats);
  state.lastSeasonReview=`${state.lastSeasonReview}\n${impact}`;
  state.seasonYear++;
  state.marketOffers=null;
  state.negotiations=null;
  state.seasonCompletedYear=null;
  state.devIndex=0;state.raceIndex=0;state.wins=0;state.podiums=0;state.dnfs=0;state.phase=state.careerMode==="custom"?"lifecycle":"development";
  state.seasonTrustGain=0;state.pointsStreak=0;
  allDrivers().forEach(d=>state.points[d.id]=0);
  initializeSeasonTracking(true);
  if(state.phase==="lifecycle")prepareLifecycleEvent();
  state.history.push({phase:"新赛季",title:`进入 ${state.seasonYear} 赛季`,choice:impact});
  save();showView("game");renderGame();
}
function updateNegotiationChancePreview(offer,record,info){
  const selected=[...$("negotiationPanel").querySelectorAll("input[type='checkbox']:checked:not(:disabled)")].map(x=>x.value);
  const preview=$("negotiationChancePreview");if(!preview)return;
  if(!selected.length){preview.textContent=`请选择条件查看成功率（${trustLevel(negotiationTrustValue(offer))}信任）。`;return;}
  const result=negotiationChanceBreakdown(offer,selected,record,info);
  preview.textContent=`基础 ${result.base}% · 信任 ${result.trust>=0?"+":""}${result.trust}% · 最终 ${result.final}%（${trustLevel(result.value)}信任）。`;
}
