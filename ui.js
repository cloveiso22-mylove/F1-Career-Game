"use strict";

// 04. Main game rendering and season dashboard
// These functions write page state only; gameplay calculations should stay
// in the sections below.
// ============================================================

function renderGame(){
  const d=driver(state.driverId),t=teams[state.teamId];setTheme(state.teamId);document.querySelector(".brand-mini span").textContent=state.seasonYear;$("classicModeNotice").classList.toggle("hidden",!isClassicCareer());$("autoRaceBtn").classList.toggle("hidden",state.phase!=="season");$("progressFill").style.width=`${progress()}%`;$("driverName").textContent=d.name;$("teamName").textContent=`${t.zh} · ${state.seasonYear} 赛季`;$("driverNumber").textContent=d.num;$("winsStat").textContent=state.wins;$("podiumsStat").textContent=state.podiums;$("pointsStat").textContent=state.points[d.id]||0;renderDriverProfile();renderStats();renderStandings();renderContractOverview();renderAchievementOverview();
  if(state.phase==="lifecycle")renderLifecycleEvent();else if(state.phase==="offseason")renderOffseasonReport();else if(state.phase==="development")renderDevelopment();else if(state.phase==="season")renderRace();else if(state.phase==="final")renderFinal();
}
function adaptationStage(){
  const seasons=state.career?.seasons||0;
  if(state.careerMode!=="custom")return {label:"现实车手",note:"既有 F1 履历，系统不会套用新秀适应惩罚。"};
  if(seasons===0)return {label:"新秀适应",note:"首个 F1 赛季，系统代跑会优先完赛和稳定拿分。"};
  if(seasons===1)return {label:"成长期",note:"第二个赛季适应压力降低，可以在明确收益时提高风险。"};
  return {label:"成熟车手",note:"已完成 F1 适应期，策略选择主要看积分形势和赛车属性。"};
}
function renderDriverProfile(){
  const card=$("driverProfileCard");
  if(!card)return;
  const d=driver(state.driverId);
  if(state.careerMode!=="custom"){
    card.classList.add("hidden");
    return;
  }
  const stage=adaptationStage(),life=lifecycleStage(d.age);
  $("driverProfileStage").textContent=`${d.age} 岁 · ${life.label}`;
  $("driverProfileInfo").innerHTML=`<div class="driver-profile-grid"><div><strong>${d.rating}</strong><span>速度</span></div><div><strong>${d.experience}</strong><span>经验</span></div><div><strong>${d.consistency}</strong><span>稳定</span></div></div><div class="driver-profile-note"><b>${escapeHtml(d.background||"自建车手")}</b><span>${escapeHtml(stage.note)}</span><span>年龄成长上限 ${life.cap}${state.retirementAnnounced?` · 已宣布 ${state.retirementSeason} 赛季退役`:""}</span></div>`;
  card.classList.remove("hidden");
}
function currentContract(){
  const t=effectiveTeam(state.teamId),mate=teammate();
  const targetCode=contractTargetCodeFor(state.teamId,false);
  return state.currentContract||{teamId:state.teamId,role:"赛季基础合同",target:contractTargetText(targetCode),targetCode,pressure:state.stats.risk>=10?82:72,trust:state.stats.trust||75,developmentRoom:clamp(100-t.base,8,38),baseDelta:0,teammateId:mate?.id||null,terms:[],length:1,year:state.seasonYear};
}
function renderContractOverview(){
  const c=currentContract(),t=teams[c.teamId]||teams[state.teamId],mate=c.teammateId?driver(c.teammateId):teammate();
  $("contractYear").textContent=`${c.year||state.seasonYear}`;
  $("contractInfo").innerHTML=`<div class="contract-main"><strong>${escapeHtml(t.zh)}</strong><span>${escapeHtml(c.role||"车队车手")}</span></div><div class="contract-lines"><p>${escapeHtml(c.target||"完成赛季目标。")}</p><div><b>${c.length||1} 年</b><span>合同年限</span></div><div><b>${c.pressure??"-"}</b><span>压力</span></div><div><b>${state.stats.trust}</b><span>当前信任</span></div><div><b>${mate?escapeHtml(mate.short):"TBD"}</b><span>队友</span></div></div>${c.terms?.length?`<div class="contract-terms">${c.terms.map(termLabel).join(" · ")}</div>`:"<div class=\"contract-terms muted\">暂无特殊谈判条款</div>"}`;
}
function bestCareerRank(){
  const ranks=(state.career?.records||[]).map(r=>r.rank).filter(Boolean);
  return ranks.length?Math.min(...ranks):null;
}
function renderAchievementOverview(){
  const list=standings(),rank=list.findIndex(d=>d.id===state.driverId)+1,points=state.points[state.driverId]||0,best=bestCareerRank();
  const seasonCounted=state.seasonCompletedYear===state.seasonYear;
  const careerWins=(state.career?.totalWins||0)+(seasonCounted?0:state.wins);
  const careerPodiums=(state.career?.totalPodiums||0)+(seasonCounted?0:state.podiums);
  $("achievementInfo").innerHTML=`<div class="achievement-grid"><div><strong>P${rank}</strong><span>本季排名</span></div><div><strong>${points}</strong><span>本季积分</span></div><div><strong>${state.wins}</strong><span>本季胜场</span></div><div><strong>${state.podiums}</strong><span>本季领奖台</span></div><div><strong>${state.career?.titles||0}</strong><span>生涯冠军</span></div><div><strong>${careerWins}</strong><span>生涯胜场</span></div><div><strong>${careerPodiums}</strong><span>生涯领奖台</span></div><div><strong>${best?`P${best}`:"-"}</strong><span>最佳排名</span></div></div>`;
}
function careerSummaryData(){
  const list=standings(),rank=list.findIndex(d=>d.id===state.driverId)+1,points=state.points[state.driverId]||0,best=bestCareerRank();
  const seasonCounted=state.seasonCompletedYear===state.seasonYear;
  const careerWins=(state.career?.totalWins||0)+(seasonCounted?0:state.wins);
  const careerPodiums=(state.career?.totalPodiums||0)+(seasonCounted?0:state.podiums);
  return {rank,points,best,careerWins,careerPodiums};
}
function archiveStat(label,value){return `<div><strong>${escapeHtml(value)}</strong><span>${escapeHtml(label)}</span></div>`;}
function growthArchiveHtml(){
  if(state.careerMode!=="custom"||!state.customDriver)return "";
  const d=state.customDriver,cap=customGrowthCap(),points=d.growthPoints||0;
  const keys=[["rating","速度"],["experience","经验"],["consistency","稳定"]];
  const rows=keys.map(([key,label])=>`<div class="growth-row"><span>${label}</span><strong>${d[key]}</strong><button data-growth="${key}" ${points<=0||d[key]>=cap?"disabled":""}>+1</button></div>`).join("");
  const log=(d.growthLog||[]).slice(-3).reverse().map(x=>`<small>${x.year}：+${x.points} 点 · P${x.rank} · ${escapeHtml(x.teammate)}</small>`).join("")||"<small>赛季结束后根据排名、胜场、队友对比、退赛数和低能力追赶补偿获得成长点。</small>";
  return `<section class="archive-section"><h3>车手成长</h3><div class="growth-panel"><div class="growth-head"><strong>${points}</strong><span>可用成长点 · 当前上限 ${cap}</span></div>${rows}<div class="growth-log">${log}</div></div></section>`;
}
function lifecycleArchiveHtml(){
  if(state.careerMode!=="custom")return "";
  const log=(state.lifecycleLog||[]).slice().reverse();
  const rows=log.map(x=>`<div class="archive-transfer-row"><b>${x.year} · ${x.age} 岁 · ${escapeHtml(x.stage)}</b><span>${escapeHtml(lifecycleDeltaHtml(x.changes))} · 年龄上限 ${x.cap}</span></div>`).join("")||`<p class="archive-empty">完成首个换季后将记录年度年龄与能力变化。</p>`;
  return `<section class="archive-section"><h3>生命周期日志</h3><div class="archive-transfers">${rows}</div></section>`;
}
let careerArchiveTab="overview";
let careerArchiveYear=null;
function archiveDriverStandingsHtml(list=[]){return `<div class="history-table"><div class="history-table-head"><span>#</span><span>车手</span><span>车队</span><span>积分</span><span>胜</span><span>台</span><span>退赛</span></div>${list.map(d=>`<div class="history-table-row"><b>${d.rank}</b><span>${escapeHtml(d.short)} · ${escapeHtml(d.name)}</span><span>${escapeHtml(teams[d.teamId]?.zh||d.teamId||"-")}</span><strong>${d.points}</strong><span>${d.wins}</span><span>${d.podiums}</span><span>${d.dnfs}</span></div>`).join("")}</div>`;}
function archiveConstructorStandingsHtml(list=[]){return `<div class="history-table constructor-history"><div class="history-table-head"><span>#</span><span>车队</span><span>积分</span><span>胜</span><span>台</span></div>${list.map(t=>`<div class="history-table-row"><b>${t.rank}</b><span>${escapeHtml(t.name||teams[t.id]?.zh||t.id)}</span><strong>${t.points}</strong><span>${t.wins}</span><span>${t.podiums}</span></div>`).join("")}</div>`;}
function archiveRosterHtml(list=[]){return `<div class="history-rosters">${list.map(t=>`<div><strong>${escapeHtml(t.name||teams[t.id]?.zh||t.id)}</strong><span>${(t.roster||[]).map(d=>`${escapeHtml(d.short)} · ${escapeHtml(d.name)}`).join(" / ")||"无有效阵容"}</span></div>`).join("")}</div>`;}
function archiveRaceHistoryHtml(list=[]){if(!list.length)return `<p class="archive-empty">该赛季没有可用的分站历史。</p>`;return `<div class="history-races">${list.map(r=>{const player=r.player||{};return `<div><b>${escapeHtml(r.code||"")}</b><span>${escapeHtml(r.name||"")}</span><small>领奖台：${(r.podium||[]).map(d=>`P${d.pos} ${escapeHtml(d.short)}`).join(" · ")||"无记录"}</small><em>${player.retired?`玩家 DNF${player.reason?` · ${escapeHtml(player.reason)}`:""}`:`玩家 ${player.pos?`P${player.pos}`:"无记录"} · +${(player.racePoints||0)+(player.sprintPoints||0)} 分`}</em></div>`;}).join("")}</div>`;}
function archiveSeasonHistoryHtml(records,archives){
  const years=[...new Set([...records.map(r=>r.year),...archives.map(a=>a.year)])].sort((a,b)=>b-a);
  if(!years.length)return `<section class="archive-section"><p class="archive-empty">完成第一个赛季后，这里会出现年度积分榜、阵容和分站历史。</p></section>`;
  if(!years.includes(careerArchiveYear))careerArchiveYear=years[0];
  const archive=archives.find(a=>a.year===careerArchiveYear),record=records.find(r=>r.year===careerArchiveYear);
  const selector=`<div class="history-year-selector">${years.map(y=>`<button class="${y===careerArchiveYear?"active":""}" data-history-year="${y}">${y}</button>`).join("")}</div>`;
  if(!archive)return `${selector}<section class="archive-section history-partial"><h3>${careerArchiveYear} 赛季 · 历史数据不完整</h3><p>该赛季来自旧版存档，只保留当时真实保存的玩家摘要，不补算冠军、完整榜单或阵容。</p>${record?`<div class="archive-grid">${[archiveStat("年度排名",`P${record.rank}`),archiveStat("积分",record.points),archiveStat("胜场",record.wins),archiveStat("领奖台",record.podiums),archiveStat("退赛",record.dnfs),archiveStat("车队",teams[record.teamId]?.zh||record.teamId||"-")].join("")}</div>`:""}</section>`;
  const warning=archive.complete?"":`<div class="history-warning">该赛季在旧存档中途升级，最终积分榜有效，但早期分站和部分 AI 成绩不完整。</div>`;
  return `${selector}${warning}<section class="archive-section"><h3>${archive.year} 车手积分榜</h3>${archiveDriverStandingsHtml(archive.driverStandings)}</section><section class="archive-section"><h3>${archive.year} 车队积分榜</h3>${archiveConstructorStandingsHtml(archive.constructorStandings)}</section><section class="archive-section"><h3>年度阵容</h3>${archiveRosterHtml(archive.constructorStandings)}</section><section class="archive-section"><h3>分站领奖台与玩家赛果</h3>${archiveRaceHistoryHtml(archive.races)}</section>`;
}
function archiveChampionsHtml(archives){
  if(!archives.length)return `<section class="archive-section"><p class="archive-empty">尚无完整年度冠军记录。旧版部分历史不会推算冠军。</p></section>`;
  return `<section class="archive-section"><h3>历届冠军</h3><div class="champion-history">${[...archives].sort((a,b)=>b.year-a.year).map(a=>`<div><b>${a.year}</b><span><small>车手冠军</small><strong>${escapeHtml(a.driverChampion?.short||"-")} · ${escapeHtml(a.driverChampion?.name||"无记录")}</strong><em>${escapeHtml(teams[a.driverChampion?.teamId]?.zh||a.driverChampion?.teamId||"-")} · ${a.driverChampion?.points??0} 分</em></span><span><small>车队冠军</small><strong>${escapeHtml(a.constructorChampion?.name||"无记录")}</strong><em>${a.constructorChampion?.points??0} 分</em></span>${a.complete?"":`<i>部分数据</i>`}</div>`).join("")}</div></section>`;
}
function archivePersonalRecordsHtml(records){
  if(!records.length)return `<section class="archive-section"><p class="archive-empty">完成赛季后将生成个人纪录。</p></section>`;
  const best=(key,compare=(a,b)=>b[key]-a[key])=>[...records].sort(compare)[0];
  const bestRank=best("rank",(a,b)=>a.rank-b.rank),points=best("points"),wins=best("wins"),podiums=best("podiums"),gap=[...records].filter(r=>r.teammate&&Number.isFinite(r.teammate.pointsGap)).sort((a,b)=>b.teammate.pointsGap-a.teammate.pointsGap)[0];
  const teamCount=new Set(records.map(r=>r.teamId).filter(Boolean)).size;
  const peak=[...(state.career?.seasonArchives||[])].map(a=>a.player?.attributes).filter(Boolean).concat((state.lifecycleLog||[]).map(x=>x.attributes)).sort((a,b)=>(b.rating+b.experience+b.consistency)-(a.rating+a.experience+a.consistency))[0];
  const cards=[archiveStat("世界冠军",state.career?.titles||0),archiveStat("最佳年度排名",`P${bestRank.rank} · ${bestRank.year}`),archiveStat("最高单季积分",`${points.points} · ${points.year}`),archiveStat("最多单季胜场",`${wins.wins} · ${wins.year}`),archiveStat("最多单季领奖台",`${podiums.podiums} · ${podiums.year}`),archiveStat("生涯总胜场",state.career?.totalWins||0),archiveStat("生涯总领奖台",state.career?.totalPodiums||0),archiveStat("最佳队友分差",gap?`${gap.teammate.pointsGap>=0?"+":""}${gap.teammate.pointsGap} · ${gap.year}`:"无记录"),archiveStat("效力车队",teamCount),archiveStat("首秀年龄",state.customDriver?.debutAge??"-"),archiveStat("退役年龄",state.retiredAge??"-"),archiveStat("生涯长度",`${state.career?.seasons||0} 赛季`),archiveStat("巅峰能力",peak?`${peak.rating}/${peak.experience}/${peak.consistency}`:"-")];
  return `<section class="archive-section"><h3>个人纪录</h3><div class="archive-grid personal-record-grid">${cards.join("")}</div></section>`;
}
function renderCareerArchiveTabs(parts){
  const records=[...(state.career?.records||[])].sort((a,b)=>b.year-a.year),archives=[...(state.career?.seasonArchives||[])];
  const tabs=[["overview","生涯总览"],["seasons","年度历史"],["champions","冠军名录"],["records","个人纪录"]];
  const nav=`<div class="archive-tabs">${tabs.map(([id,label])=>`<button class="${careerArchiveTab===id?"active":""}" data-archive-tab="${id}">${label}</button>`).join("")}</div>`;
  const content=careerArchiveTab==="seasons"?archiveSeasonHistoryHtml(records,archives):careerArchiveTab==="champions"?archiveChampionsHtml(archives):careerArchiveTab==="records"?archivePersonalRecordsHtml(records):`${parts.careerHtml}${growthArchiveHtml()}${lifecycleArchiveHtml()}${parts.contractHtml}${parts.currentSeasonHtml}<section class="archive-section"><h3>历史赛季摘要</h3><div class="archive-records">${parts.recordRows}</div></section><section class="archive-section"><h3>转会 / 换季记录</h3><div class="archive-transfers">${parts.transferRows}</div></section>`;
  return `${nav}<div class="archive-tab-content">${content}</div>`;
}
function renderCareerArchive(){
  const d=driver(state.driverId),c=currentContract(),contractTeam=teams[c.teamId]||teams[state.teamId],mate=c.teammateId?driver(c.teammateId):teammate();
  const summary=careerSummaryData(),records=[...(state.career?.records||[])].sort((a,b)=>b.year-a.year);
  const currentTeammate=teammateComparisonFromStandings();
  const targetRecord={teamId:state.teamId,rank:summary.rank,points:summary.points,wins:state.wins,podiums:state.podiums,dnfs:state.dnfs,teammate:currentTeammate};
  const targetDone=contractTargetMet(targetRecord,c);
  const currentSeasonHtml=`<section class="archive-section"><h3>当前赛季</h3><div class="archive-grid">${[
    archiveStat("赛季",state.seasonYear),
    archiveStat("当前排名",`P${summary.rank}`),
    archiveStat("积分",summary.points),
    archiveStat("胜场",state.wins),
    archiveStat("领奖台",state.podiums),
    archiveStat("退赛",state.dnfs),
    archiveStat("队友对比",currentTeammate?currentTeammate.label:"暂无"),
    archiveStat("队友分差",currentTeammate?`${currentTeammate.pointsGap>=0?"+":""}${currentTeammate.pointsGap}`:"-"),
    archiveStat("比赛信任",`+${state.seasonTrustGain||0} / +10`),
    archiveStat("连续积分",`${state.pointsStreak||0} / 3`),
    archiveStat("合同目标",targetDone?"当前达成":"尚未达成")
  ].join("")}</div></section>`;
  const contractHtml=`<section class="archive-section"><h3>当前合同</h3><div class="archive-contract"><div><small>TEAM</small><strong>${escapeHtml(contractTeam.zh)}</strong><span>${escapeHtml(c.role||"车队车手")}</span></div><p>${escapeHtml(c.target||"完成赛季目标。")}</p><div class="archive-grid">${[
    archiveStat("合同年限",`${c.length||1} 年`),
    archiveStat("压力",c.pressure??"-"),
    archiveStat("当前信任",state.stats.trust),
    archiveStat("队友",mate?mate.short:"TBD")
  ].join("")}</div>${c.terms?.length?`<div class="contract-terms">${c.terms.map(termLabel).join(" · ")}</div>`:"<div class=\"contract-terms muted\">暂无特殊谈判条款</div>"}</div></section>`;
  const careerHtml=`<section class="archive-section"><h3>生涯总览</h3><div class="archive-grid">${[
    archiveStat("模式",state.careerMode==="custom"?"自建车手":"经典生涯（兼容模式）"),
    archiveStat("车手",`${d.short} · ${d.name}`),
    archiveStat("完成赛季",state.career?.seasons||0),
    archiveStat("世界冠军",state.career?.titles||0),
    archiveStat("生涯胜场",summary.careerWins),
    archiveStat("生涯领奖台",summary.careerPodiums),
    archiveStat("最佳排名",summary.best?`P${summary.best}`:"-"),
    archiveStat("当前车队",teams[state.teamId]?.zh||"-")
  ].join("")}</div></section>`;
  const recordRows=records.length?records.map(r=>`<div class="archive-record-row"><b>${r.year}</b><span>${escapeHtml(teams[r.teamId]?.zh||r.teamId||"-")}</span><span>P${r.rank}</span><span>${r.points} 分</span><span>${r.wins} 胜</span><span>${r.podiums} 台</span><small>${r.teammate?`${escapeHtml(r.teammate.label)} · ${r.teammate.pointsGap>=0?"+":""}${r.teammate.pointsGap} 分`:"无队友记录"}</small></div>`).join(""):`<p class="archive-empty">还没有完整赛季记录。</p>`;
  const transferRows=(state.history||[]).filter(h=>h.phase==="新赛季").slice().reverse().map(h=>`<div class="archive-transfer-row"><b>${escapeHtml(h.title||"新赛季")}</b><span>${escapeHtml(h.choice||"")}</span></div>`).join("")||`<p class="archive-empty">还没有转会或换季记录。</p>`;
  $("careerArchiveFull").innerHTML=renderCareerArchiveTabs({careerHtml,contractHtml,currentSeasonHtml,recordRows,transferRows});
  document.querySelectorAll("[data-archive-tab]").forEach(btn=>btn.onclick=()=>{careerArchiveTab=btn.dataset.archiveTab;renderCareerArchive();});
  document.querySelectorAll("[data-history-year]").forEach(btn=>btn.onclick=()=>{careerArchiveYear=Number(btn.dataset.historyYear);renderCareerArchive();});
  document.querySelectorAll("[data-growth]").forEach(btn=>btn.onclick=()=>applyCustomGrowth(btn.dataset.growth));
}
function openCareerArchive(){
  renderCareerArchive();
  $("careerArchiveModal").classList.add("open");
}
function applyCustomGrowth(key){
  if(state.careerMode!=="custom"||!state.customDriver)return;
  const cap=customGrowthCap();
  if((state.customDriver.growthPoints||0)<=0||state.customDriver[key]>=cap)return;
  state.customDriver[key]++;
  state.customDriver.growthPoints--;
  state.customDriver.growthLog=state.customDriver.growthLog||[];
  state.customDriver.growthLog.push({year:state.seasonYear,points:-1,rank:"训练",teammate:`加点：${customGrowthLabel(key)}`});
  save();
  renderDriverProfile();
  renderCareerArchive();
}
function renderStats(){
  const labels={speed:"速度",tyre:"轮胎",reliability:"可靠",strategy:"策略",trust:"信任*"};
  $("statBars").innerHTML=Object.entries(labels).map(([k,v])=>`<div class="stat-row" ${k==="trust"?'title="辅助合同谈判与车队话语权，不直接影响赛车性能或退赛"':""}><span>${v}</span><div class="stat-track"><i style="width:${state.stats[k]}%"></i></div><b>${state.stats[k]}</b></div>`).join("");
  $("formLabel").textContent=state.stats.risk>=12?"高风险":state.stats.risk>=6?"进取":"稳定";
}
function standings(){return racingDrivers().map(d=>({...d,pts:state.points[d.id]||0,activeTeam:rosterTeam(d.id)})).sort((a,b)=>b.pts-a.pts||b.rating-a.rating);}
function standingRow(d,i,full=false){return `<div class="standing-row ${d.id===state.driverId?'player':''}"><span>${i+1}</span><span>${escapeHtml(d.short)} · ${escapeHtml(d.name)}</span>${full?`<span>${escapeHtml(teams[d.activeTeam].zh)}</span>`:""}<b>${d.pts}</b></div>`;}
function renderStandings(){const list=standings();$("standingsMini").innerHTML=list.slice(0,5).map((d,i)=>standingRow(d,i)).join("");$("standingsFull").innerHTML=list.map((d,i)=>standingRow(d,i,true)).join("");}
function escapeHtml(value){return String(value??"").replace(/[&<>"']/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[m]));}
function rankMap(list){return Object.fromEntries(list.map((d,i)=>[d.id,i+1]));}
function rankDeltaText(beforeRank,afterRank){if(!beforeRank||!afterRank||beforeRank===afterRank)return "—";const diff=beforeRank-afterRank;return diff>0?`↑${diff}`:`↓${Math.abs(diff)}`;}

// ============================================================
// 08. Final screens and app event binding
// ============================================================

function finalDescriptor(rank){
  if(rank===1&&state.wins>=4)return ["统治级世界冠军","你把速度、研发和比赛判断连成了一条完整的冠军路线。这不是运气，而是一整个赛季的控制力。"];
  if(rank===1)return [state.seasonYear+" 世界冠军","你并非每站都最快，但在决定赛季的节点上几乎没有犯错。稳定最终变成了冠军。"];
  if(rank===2)return ["年度亚军","冠军直到最后一站才分出归属。你已经证明速度足够，缺少的只是一个更完整的周末。"];
  if(rank===3)return ["年度季军","这个赛季拥有胜利和高光，但几次关键损失让争冠主动权离开了手中。"];
  if(state.teamId==="cadillac"&&rank<=8)return ["新军奇迹","你把一支全新车队带进前列。积分榜没有完全说明这个赛季的价值。"];
  if(rank<=6)return ["分站冠军级赛季","你能够挑战任何对手，但赛车、执行与风险控制还没有在每个周末同时到位。"];
  if(rank<=12)return ["重建中的赛季","方向已经出现，只是项目仍需要时间。每一次选择都在为下一个赛季积累答案。"];
  return ["艰难赛季","速度没有稳定转化为结果。重新选择车队与研发路线，故事仍有另一种可能。"];
}
function renderFinal(){
  const record=completeSeason();
  const list=standings(),rank=list.findIndex(d=>d.id===state.driverId)+1,[title,summary]=finalDescriptor(rank);
  const me=list[rank-1],reference=rank===1?list[1]:list[0],gap=me.pts-reference.pts;
  const pointsSummary=rank===1?`最终以 ${me.pts} 分夺冠，领先 ${reference.name} ${gap} 分。`:`最终以 ${me.pts} 分排名 P${rank}，距离冠军 ${reference.name} 相差 ${Math.abs(gap)} 分。`;
  const teammateLine=teammateSeasonLine(record.teammate);
  setTheme(state.teamId);
  $("finalSeasonLabel").textContent=`${state.seasonYear} SEASON COMPLETE · CAREER ${state.career.seasons}`;
  const finalRetirement=state.retirementAnnounced&&state.retirementSeason===state.seasonYear;
  $("nextSeasonBtn").textContent=finalRetirement?"完成退役仪式":`查看 ${state.seasonYear+1} 车手市场`;
  $("finalRank").textContent=`P${rank}`;
  $("finalTitle").textContent=title;
  $("finalSummary").textContent=`${pointsSummary}${summary}${teammateLine?`\n\n${teammateLine}`:""}`;
  $("finalStats").innerHTML=`<div><strong>${state.points[state.driverId]}</strong><span>本季积分</span></div><div><strong>${state.wins}</strong><span>本季胜场</span></div><div><strong>${state.career.titles}</strong><span>生涯冠军</span></div><div><strong>${state.career.seasons}</strong><span>完成赛季</span></div>`;
  save();showView("final");
}
function resume(){state=load();if(!state)return beginSetup();if(state.ageConfirmationRequired){showView("landing");showAgeConfirmation();return;}setTheme(state.teamId||state.originTeam);if(state.phase==="team"){showView("setup");renderTeamGrid();}else if(state.phase==="final")renderFinal();else if(state.phase==="market")renderMarket();else if(state.phase==="retired"){renderRetiredHallOfFame();if(state.hallArchivePending)retryHallArchive();}else{showView("game");renderGame();}}

// DOM event binding lives at the bottom so future file splitting can move
// pure logic out first and leave startup wiring in game.js.

$("newGameBtn").onclick=beginCustomSetup;$("createCustomBtn").onclick=createCustomDriver;$("continueBtn").onclick=resume;$("setupBack").onclick=()=>{if(!$("customCreator").classList.contains("hidden")){customDraft=null;state=null;showView("landing");}else if(state&&state.phase==="team"&&!$("teamGrid").classList.contains("hidden")){state=null;beginCustomSetup();}else showView("landing");};
$("saveExitBtn").onclick=()=>{save();showView("landing");updateContinue();};
$("autoRaceBtn").onclick=autoRace;
$("resultContinue").onclick=()=>{$("resultModal").classList.remove("open");if(pendingAction){const fn=pendingAction;pendingAction=null;fn();}};
$("expandStandings").onclick=()=>$("standingsModal").classList.add("open");$("reviewBtn").onclick=()=>{$("standingsModal").classList.add("open");renderStandings();};$("closeStandings").onclick=()=>$("standingsModal").classList.remove("open");
$("standingsModal").onclick=e=>{if(e.target===$("standingsModal"))$("standingsModal").classList.remove("open");};
$("careerArchiveBtn").onclick=openCareerArchive;$("finalCareerArchiveBtn").onclick=openCareerArchive;$("closeCareerArchive").onclick=()=>$("careerArchiveModal").classList.remove("open");
$("careerArchiveModal").onclick=e=>{if(e.target===$("careerArchiveModal"))$("careerArchiveModal").classList.remove("open");};
$("restartBtn").onclick=()=>{localStorage.removeItem(SAVE_KEY);beginSetup();};
$("confirmAgeBtn").onclick=confirmMigratedAge;
$("retiredArchiveBtn").onclick=openCareerArchive;
$("retiredNewCareerBtn").onclick=()=>{if(state.hallArchivePending){state.hallArchiveError="名人堂尚未保存成功，请重试后再开启新档案。";save();renderRetiredHallOfFame();return;}localStorage.removeItem(SAVE_KEY);beginSetup();};
$("hallOfFameBtn").onclick=openHallOfFame;$("hallBackBtn").onclick=()=>{showView("landing");updateContinue();};
$("nextSeasonBtn").onclick=()=>state.retirementAnnounced&&state.retirementSeason===state.seasonYear?finalizeRetirement():openMarket();
$("marketBackBtn").onclick=()=>{state.phase="final";save();renderFinal();};
document.addEventListener("keydown",e=>{if(e.key==="Escape"){document.querySelectorAll(".modal.open").forEach(m=>m.classList.remove("open"));}});

updateContinue();
