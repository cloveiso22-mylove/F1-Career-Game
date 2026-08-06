"use strict";

const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");

const root=path.resolve(__dirname,"..");
const read=file=>fs.readFileSync(path.join(root,file),"utf8");
const uiSource=read("ui.js").split("// DOM event binding lives")[0];
const source=[read("data.js"),read("state.js"),read("setup.js"),read("lifecycle.js"),read("season.js"),uiSource].join("\n");
const context={console,structuredClone,document:{getElementById(){return null;},querySelectorAll(){return [];},documentElement:{style:{setProperty(){}}}},window:{scrollTo(){}}};
vm.createContext(context);
vm.runInContext(`${source}\n;globalThis.historyApi={drivers,migrateState,seasonResultComparator,buildSeasonArchive,trackSeasonRace,completeSeason,archiveRaceHistoryHtml,archiveSeasonHistoryHtml,archiveChampionsHtml,archivePersonalRecordsHtml,setState(value){state=value;},getState(){return state;}};`,context);
const api=context.historyApi;

const oldRecord={year:2026,rank:4,points:155,wins:1,podiums:4,dnfs:2,teamId:"ferrari",teammate:{pointsGap:12}};
const migrated=api.migrateState({version:10,careerMode:"custom",customDriver:{id:"player_custom",name:"Test <Driver>",short:"YOU",team:"ferrari",rating:80,experience:75,consistency:78,growthPoints:5,growthLog:[]},driverId:"player_custom",teamId:"ferrari",driverTeams:{player_custom:"ferrari"},phase:"season",raceIndex:5,seasonYear:2027,wins:1,podiums:2,dnfs:1,stats:{speed:80,tyre:80,reliability:80,strategy:80,trust:75,risk:0},points:{player_custom:40},career:{seasons:1,titles:0,totalWins:1,totalPodiums:4,records:[oldRecord]},history:[{phase:"new",title:"kept"}],currentContract:{teamId:"ferrari"}});
assert.equal(migrated.version,14);
assert.equal(migrated.ageConfirmationRequired,true);
assert.equal(migrated.seasonHistoryComplete,false);
assert.equal(migrated.career.records[0].points,155);
assert.equal(migrated.customDriver.growthPoints,5);
assert.equal(migrated.currentContract.teamId,"ferrari");
assert.equal(migrated.history.length,1);
assert.equal(migrated.career.seasonArchives.length,0);
assert.equal(migrated.seasonDriverStats.player_custom.wins,1);

const ordered=[
  {id:"b",points:100,wins:2,podiums:5,bestFinish:1},
  {id:"a",points:100,wins:2,podiums:5,bestFinish:1},
  {id:"c",points:100,wins:1,podiums:8,bestFinish:1},
  {id:"d",points:90,wins:9,podiums:9,bestFinish:1}
].sort(api.seasonResultComparator);
assert.deepEqual(ordered.map(x=>x.id),["a","b","c","d"]);

const custom={id:"player_custom",name:'<img src=x onerror="boom">',short:"YOU",team:"ferrari",rating:80,experience:75,consistency:78};
const driverTeams=Object.fromEntries(api.drivers.map(d=>[d.id,d.team]));driverTeams[custom.id]="ferrari";driverTeams.hamilton=null;
const points=Object.fromEntries(api.drivers.map(d=>[d.id,0]));points[custom.id]=25;points.leclerc=18;points.verstappen=15;
const state={version:11,careerMode:"custom",customDriver:custom,driverId:custom.id,teamId:"ferrari",driverTeams,seasonYear:2026,seasonCompletedYear:null,seasonHistoryComplete:true,seasonDriverStats:{},seasonRaceHistory:[],points,career:{seasons:0,titles:0,totalWins:0,totalPodiums:0,records:[],seasonArchives:[]},stats:{speed:80,tyre:80,reliability:80,strategy:80,trust:75,risk:0},wins:1,podiums:1,dnfs:0};
api.setState(state);
const results=[
  {id:custom.id,pos:1,racePoints:25,sprintPoints:0,incident:null},
  {id:"leclerc",pos:2,racePoints:18,sprintPoints:0,incident:null},
  {id:"verstappen",pos:3,racePoints:15,sprintPoints:0,incident:null},
  {id:"norris",pos:4,racePoints:12,sprintPoints:0,incident:{retired:true,reason:'Engine <fire>'}}
];
api.trackSeasonRace({code:"AUS",name:"Australian GP"},results,[]);
assert.equal(state.seasonDriverStats.player_custom.wins,1);
assert.equal(state.seasonDriverStats.leclerc.podiums,1);
assert.equal(state.seasonDriverStats.norris.dnfs,1);
assert.equal(state.seasonRaceHistory[0].podium.length,3);
assert.equal(state.seasonRaceHistory[0].player.pos,1);

const record={year:2026,rank:1,points:25,wins:1,podiums:1,dnfs:0,teamId:"ferrari",teammate:{pointsGap:7}};
const archive=api.buildSeasonArchive(record);
assert.equal(archive.complete,true);
assert.equal(archive.driverChampion.id,custom.id);
assert.equal(archive.races[0].podium.length,3);
for(const team of archive.constructorStandings){
  const expected=archive.driverStandings.filter(d=>d.teamId===team.id).reduce((sum,d)=>sum+d.points,0);
  assert.equal(team.points,expected);
}
assert.equal(archive.constructorStandings[0].points,43);
assert.ok(archive.constructorStandings.find(t=>t.id==="ferrari").roster.some(d=>d.id===custom.id));

state.career={seasons:0,titles:0,totalWins:0,totalPodiums:0,records:[],seasonArchives:[]};state.seasonCompletedYear=null;state.currentContract={targetCode:"rebuild"};state.customDriver.growthPoints=0;state.customDriver.growthLog=[];
const completed=api.completeSeason();
const completedAgain=api.completeSeason();
assert.equal(completedAgain,completed);
assert.equal(state.career.records.length,1);
assert.equal(state.career.seasonArchives.length,1);

const raceHtml=api.archiveRaceHistoryHtml([{code:"X",name:"Unsafe <b>",podium:[{pos:1,short:"<X>"}],player:{retired:true,reason:'Bad <script>'}}]);
assert.doesNotMatch(raceHtml,/<script>|<b>Unsafe|<X>/);
assert.match(raceHtml,/&lt;script&gt;|&lt;X&gt;/);
const partialHtml=api.archiveSeasonHistoryHtml([oldRecord],[]);
assert.match(partialHtml,/历史数据不完整/);
assert.match(api.archiveChampionsHtml([archive]),/车手冠军/);

state.career.records=[oldRecord,record];state.career.totalWins=2;state.career.totalPodiums=5;state.career.titles=1;
assert.match(api.archivePersonalRecordsHtml(state.career.records),/最高单季积分/);

const classic=api.migrateState({version:10,careerMode:"real",driverId:"leclerc",teamId:"ferrari",phase:"season",raceIndex:3,stats:{speed:80,tyre:80,reliability:80,strategy:80,trust:75,risk:0},points:{leclerc:20},career:{seasons:1,records:[oldRecord]}});
assert.equal(classic.version,14);
assert.equal(classic.legacyMode,true);
assert.equal(classic.seasonDriverStats,undefined);

const thirtyYears=Array.from({length:30},(_,i)=>({...archive,year:2026+i,races:Array.from({length:22},()=>archive.races[0])}));
assert.ok(Buffer.byteLength(JSON.stringify(thirtyYears),"utf8")<2_000_000,"30 seasons should remain comfortably below common localStorage limits");

console.log("career history tests passed");
