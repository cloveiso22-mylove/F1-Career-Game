"use strict";

const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const root=path.resolve(__dirname,"..");
const read=file=>fs.readFileSync(path.join(root,file),"utf8");
const source=["data.js","state.js","setup.js","lifecycle.js","season.js","v13.js"].map(read).join("\n");
const context={console,structuredClone,document:{getElementById(){return null;},querySelectorAll(){return [];},documentElement:{style:{setProperty(){}}}},window:{scrollTo(){}}};
vm.createContext(context);
vm.runInContext(`${source}\n;globalThis.api={drivers,teams,AI_RETIREMENT_BASE,aiRetirementProbability,shouldAIRetire,generateRookieClass,resolveOffseasonMarket,buildRetirementArchive,migrateState,setState(v){state=v;},getState(){return state;}};`,context);
const api=context.api;

assert.deepEqual(JSON.parse(JSON.stringify(api.AI_RETIREMENT_BASE)),{"40":.1,"41":.2,"42":.35,"43":.55,"44":.75,"45":1});
const baseSave={version:12,careerMode:"custom",customDriver:{id:"player_custom",name:"Test Driver",short:"YOU",num:1,age:25,debutAge:20,rating:80,experience:78,consistency:79,growthPoints:0,growthLog:[]},driverId:"player_custom",teamId:"ferrari",driverTeams:Object.fromEntries(api.drivers.map(d=>[d.id,d.team])),seasonYear:2027,seed:123456,career:{seasons:1,titles:0,totalWins:0,totalPodiums:0,records:[],seasonArchives:[{year:2026,driverStandings:api.drivers.map((d,i)=>({id:d.id,rank:i+1,wins:0}))}]},stats:{speed:80,tyre:80,reliability:80,strategy:80,trust:75,risk:0},points:{player_custom:0},history:[]};
baseSave.driverTeams.player_custom="ferrari";baseSave.driverTeams.hamilton=null;
let state=api.migrateState(structuredClone(baseSave));api.setState(state);
const rookies=api.generateRookieClass(24,2027);
assert.equal(new Set(rookies.map(x=>x.id)).size,24);assert.equal(new Set(rookies.map(x=>x.short)).size,24);assert.equal(new Set(rookies.map(x=>x.num)).size,24);
assert.ok(rookies.every(x=>x.age>=18&&x.age<=22&&/[A-D]/.test(x.scoutingGrade)));
const seedBefore=state.seed,report=api.resolveOffseasonMarket(),snapshot=JSON.stringify({drivers:state.aiDrivers,teams:state.driverTeams,report});
assert.equal(state.seed,seedBefore,"market must not consume race RNG");assert.equal(api.resolveOffseasonMarket(),report,"same-year market is idempotent");assert.equal(JSON.stringify({drivers:state.aiDrivers,teams:state.driverTeams,report}),snapshot);
for(const teamId of Object.keys(api.teams))assert.equal(Object.values(state.driverTeams).filter(x=>x===teamId).length,2,`${teamId} must have two drivers`);
const assigned=Object.entries(state.driverTeams).filter(([,team])=>team).map(([id])=>id);assert.equal(new Set(assigned).size,assigned.length);assert.ok(assigned.every(id=>id===state.driverId||!state.aiDrivers[id].retired));
const fortyFive=Object.values(state.aiDrivers)[0];fortyFive.age=45;assert.equal(api.aiRetirementProbability(fortyFive),1);assert.equal(api.shouldAIRetire(fortyFive,2030),true);
state.retired=true;state.retiredYear=2040;state.retiredAge=38;const archive=api.buildRetirementArchive();assert.match(archive.archiveId,/^career_/);assert.equal(archive.retirement.year,2040);assert.equal(archive.driver.name,"Test Driver");
console.log("v13 AI market and Hall of Fame tests passed");
