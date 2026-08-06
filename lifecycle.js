"use strict";

// 04. Driver lifecycle, ageing and retirement
// Uses a separate deterministic hash so ageing never consumes the race RNG.

const BACKGROUND_DEFAULT_AGES={karting:18,f2:20,sim:22,sponsor:24,endurance:28};
const LIFECYCLE_STAGES=[
  {min:18,max:22,id:"rookie",label:"新秀期",cap:92},
  {min:23,max:27,id:"growth",label:"成长期",cap:96},
  {min:28,max:32,id:"peak",label:"巅峰期",cap:99},
  {min:33,max:36,id:"veteran",label:"老将阶段",cap:96},
  {min:37,max:40,id:"decline",label:"衰退期",cap:92},
  {min:41,max:99,id:"late",label:"生涯末期",cap:88}
];

function lifecycleStage(age){return LIFECYCLE_STAGES.find(x=>age>=x.min&&age<=x.max)||LIFECYCLE_STAGES[0];}
function backgroundDefaultAge(value){
  const id=value?.backgroundId||value?.customDriver?.backgroundId;
  if(id&&BACKGROUND_DEFAULT_AGES[id])return BACKGROUND_DEFAULT_AGES[id];
  const name=value?.background||value?.customDriver?.background;
  const found=customBackgrounds.find(x=>x.name===name);
  return BACKGROUND_DEFAULT_AGES[found?.id]||20;
}
function lifecycleSuggestedAge(saved){return clamp(backgroundDefaultAge(saved)+(saved?.career?.seasons||0),18,44);}
function ageGrowthCap(){return lifecycleStage(state?.customDriver?.age||20).cap;}
function signed(n){return `${n>0?"+":""}${n}`;}
function stableLifecycleNumber(...parts){
  let h=2166136261;
  for(const ch of parts.join("|")){h^=ch.charCodeAt(0);h=Math.imul(h,16777619);}
  return (h>>>0)/4294967296;
}
function clampDriverAttribute(value){return clamp(Math.round(value),45,99);}
function applyAttributeChanges(target,changes){
  ["rating","experience","consistency"].forEach(k=>{target[k]=clampDriverAttribute((target[k]||45)+(changes[k]||0));});
}
function applyAIAttributeChanges(target,changes){
  const cap=Math.min(lifecycleStage(target.age||20).cap,target.potentialCap||99);
  ["rating","experience","consistency"].forEach(k=>{
    const current=target[k]||45,delta=changes[k]||0;
    target[k]=clampDriverAttribute(delta>0?Math.min(current+delta,Math.max(current,cap)):current+delta);
  });
}
function playerLifecycleChanges(age){
  const stage=lifecycleStage(age);
  if(stage.id==="rookie")return {rating:0,experience:2,consistency:1};
  if(stage.id==="growth")return {rating:0,experience:1,consistency:stableLifecycleNumber(state.seed,state.seasonYear,"player-consistency")>.45?1:0};
  if(stage.id==="peak")return {rating:0,experience:state.customDriver.experience<99?1:0,consistency:0};
  if(stage.id==="veteran")return {rating:stableLifecycleNumber(state.seed,state.seasonYear,"player-veteran")>.82?-1:0,experience:0,consistency:0};
  if(stage.id==="decline")return {rating:-1,experience:0,consistency:stableLifecycleNumber(state.seed,state.seasonYear,"player-decline")>.55?-1:0};
  return {rating:-2,experience:0,consistency:-1};
}
function aiLifecycleChanges(d,age){
  const stage=lifecycleStage(age),r=stableLifecycleNumber(state.seed,state.seasonYear,d.id),strongYoung=(state.career?.seasonArchives||[]).at(-1)?.driverStandings?.find(x=>x.id===d.id)?.rank<=6;
  if(stage.id==="rookie")return {rating:1+(r>.62||strongYoung?1:0),experience:2,consistency:1};
  if(stage.id==="growth")return {rating:r>.42||strongYoung?1:0,experience:1,consistency:r>.58?1:0};
  if(stage.id==="peak")return {rating:0,experience:r>.65?1:0,consistency:r>.72?1:0};
  if(stage.id==="veteran")return {rating:r>.78?-1:0,experience:0,consistency:0};
  if(stage.id==="decline")return {rating:-1,experience:0,consistency:r>.5?-1:0};
  return {rating:r>.55?-2:-1,experience:0,consistency:-1};
}
function prepareLifecycleEvent(){
  if(isClassicCareer()||state.lifecycleAppliedYear===state.seasonYear)return state.pendingLifecycle;
  const d=state.customDriver,previousStage=lifecycleStage(d.age),age=d.age+1,newStage=lifecycleStage(age),changes=playerLifecycleChanges(age);
  d.age=age;applyAttributeChanges(d,changes);
  const aiChanges=[];
  realDrivers().forEach(base=>{
    const profile=state.aiDrivers[base.id],nextAge=(profile.age||REAL_DRIVER_AGES_2026[base.id]||20)+1,delta=aiLifecycleChanges(base,nextAge);
    profile.age=nextAge;applyAIAttributeChanges(profile,delta);profile.retirementPending=nextAge>=40;
    if(profile.driverType==="real"&&state.driverProfiles?.[base.id])Object.assign(state.driverProfiles[base.id],{age:profile.age,rating:profile.rating,experience:profile.experience,consistency:profile.consistency,retirementPending:profile.retirementPending});
    if(delta.rating||delta.experience||delta.consistency)aiChanges.push({id:base.id,name:base.name,age:nextAge,stage:lifecycleStage(nextAge).label,...delta});
  });
  if(age>=45&&!state.retirementAnnounced){state.retirementAnnounced=true;state.retirementSeason=state.seasonYear;state.retirementAutomatic=true;}
  const entry={year:state.seasonYear,age,fromStage:previousStage.label,stage:newStage.label,cap:newStage.cap,changes:{...changes},attributes:{rating:d.rating,experience:d.experience,consistency:d.consistency},aiChanges};
  state.lifecycleLog.push(entry);state.pendingLifecycle=entry;state.lifecycleAppliedYear=state.seasonYear;
  return entry;
}
function announceRetirement(){
  if(state.customDriver.age<35||state.retirementAnnounced)return;
  state.retirementAnnounced=true;state.retirementSeason=state.seasonYear;state.pendingLifecycle.retirementAnnounced=true;save();renderLifecycleEvent();
}
function continueFromLifecycle(){state.pendingLifecycle=null;resolveOffseasonMarket();state.phase="offseason";save();renderGame();}
function lifecycleDeltaHtml(changes){return [["速度",changes.rating],["经验",changes.experience],["稳定性",changes.consistency]].map(([k,v])=>`${k} ${signed(v)}`).join(" · ");}
function renderLifecycleEvent(){
  const event=state.pendingLifecycle||prepareLifecycleEvent(),d=state.customDriver,stage=lifecycleStage(d.age);
  $("phaseChip").textContent="生命周期";$("roundLabel").textContent=`${state.seasonYear} 赛季 · ${d.age} 岁`;
  $("raceCountry").textContent="CAREER MILESTONE";$("raceCode").textContent="AGE";
  $("storyKicker").textContent=event.fromStage===event.stage?"年度能力评估":`${event.fromStage} → ${event.stage}`;
  $("storyTitle").textContent=`${d.age} 岁 · ${stage.label}`;
  const notable=[...event.aiChanges].sort((a,b)=>Math.abs(b.rating)+Math.abs(b.consistency)-Math.abs(a.rating)-Math.abs(a.consistency)).slice(0,5);
  $("storyText").textContent=`新赛季开始前，你的年龄增加一岁。\n${lifecycleDeltaHtml(event.changes)}；当前年龄成长上限 ${stage.cap}。\n\nAI 动态：${notable.map(x=>`${x.name}（${x.age}）${lifecycleDeltaHtml(x)}`).join("；")||"本年度没有显著变化"}`;
  const choices=[];
  if(d.age>=35&&!state.retirementAnnounced)choices.push(`<button class="choice-btn" id="announceRetirementBtn"><span class="choice-key">旗</span><span><strong>宣布这是最后一个赛季</strong><small>决定不可撤销；你仍会完成 ${state.seasonYear} 完整赛季。</small></span><em class="risk-tag">不可撤销</em></button>`);
  if(state.retirementAnnounced)choices.push(`<div class="lifecycle-retirement-note">${state.retirementAutomatic?"达到 45 岁，系统已自动宣布":"你已宣布"}：${state.retirementSeason} 是最后一个赛季。</div>`);
  choices.push(`<button class="choice-btn" id="continueLifecycleBtn"><span class="choice-key">→</span><span><strong>进入季前研发</strong><small>确认年度变化并开始新赛季准备。</small></span><em class="risk-tag">继续</em></button>`);
  $("choices").innerHTML=choices.join("");
  if($("announceRetirementBtn"))$("announceRetirementBtn").onclick=announceRetirement;
  $("continueLifecycleBtn").onclick=continueFromLifecycle;
}
function confirmMigratedAge(){
  const seasons=state.career?.seasons||0,min=18+seasons,max=44,value=Number($("ageConfirmInput").value);
  if(!Number.isInteger(value)||value<min||value>max){$("ageConfirmError").textContent=`请输入 ${min}–${max} 岁之间的整数，确保首秀年龄不低于 18 岁。`;return;}
  state.customDriver.age=value;state.customDriver.debutAge=value-seasons;state.customDriver.ageConfirmed=true;
  state.ageConfirmationRequired=false;state.suggestedAge=null;save();$("ageConfirmModal").classList.remove("open");resume();
}
function showAgeConfirmation(){
  const seasons=state.career?.seasons||0,min=18+seasons,max=44,suggested=clamp(state.suggestedAge||lifecycleSuggestedAge(state),min,max);
  $("ageConfirmText").textContent=`旧存档已完成 ${seasons} 个赛季。建议当前年龄为 ${suggested} 岁；确认后将永久锁定。`;
  $("ageConfirmInput").min=min;$("ageConfirmInput").max=max;$("ageConfirmInput").value=suggested;$("ageConfirmError").textContent="";$("ageConfirmModal").classList.add("open");
}
function finalizeRetirement(){
  if(!state.retirementAnnounced||state.retirementSeason!==state.seasonYear)return;
  state.retired=true;state.retiredAge=state.customDriver.age;state.retiredYear=state.seasonYear;state.phase="retired";save();renderRetiredHallOfFame();
}
function renderRetiredHallOfFame(){
  const d=state.customDriver,records=state.career?.records||[],best=[...records].sort((a,b)=>a.rank-b.rank||b.points-a.points)[0];
  setTheme(state.teamId);$("retiredTitle").textContent=`${d.name} 的名人堂`;
  $("retiredSummary").textContent=`${d.debutAge||"-"} 岁首秀，${state.retiredAge||d.age} 岁退役，共完成 ${state.career.seasons} 个赛季。${best?`最佳赛季：${best.year} 年 P${best.rank}。`:""}`;
  $("retiredStats").innerHTML=`<div><strong>${state.career.titles||0}</strong><span>世界冠军</span></div><div><strong>${state.career.totalWins||0}</strong><span>生涯胜场</span></div><div><strong>${state.career.totalPodiums||0}</strong><span>生涯领奖台</span></div><div><strong>${state.career.seasons||0}</strong><span>完整赛季</span></div>${state.hallArchiveError?`<p class="archive-error">名人堂保存失败：${escapeHtml(state.hallArchiveError)}。当前存档已保留。</p><button class="primary-btn" id="retryHallArchiveBtn">重试保存</button>`:state.hallArchiveNotice?`<p class="archive-success">${escapeHtml(state.hallArchiveNotice)}</p>`:""}`;
  if($("retryHallArchiveBtn"))$("retryHallArchiveBtn").onclick=retryHallArchive;
  showView("retired");
}
