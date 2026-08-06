"use strict";

const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const root=path.resolve(__dirname,"..");
const read=file=>fs.readFileSync(path.join(root,file),"utf8");
const source=["data.js","state.js","setup.js","lifecycle.js","v13.js","season.js","v14.js"].map(read).join("\n");
const context={console,structuredClone,document:{getElementById(){return null;},querySelectorAll(){return [];},documentElement:{style:{setProperty(){}}}},window:{scrollTo(){}}};
vm.createContext(context);
vm.runInContext(`${source}\n;globalThis.api={drivers,teams,races,migrateState,ensureWeekendPlans,createDynamicSession,dynamicChoiceSet,dynamicChoiceMetrics,dynamicIncidentProbability,simulateDynamicPhase,applyDynamicControl,phaseKeys,setState(v){state=v;},getState(){return state;}};`,context);
const api=context.api;

const driverTeams=Object.fromEntries(api.drivers.map(d=>[d.id,d.team]));driverTeams.player_custom="cadillac";driverTeams.bottas=null;
let state=api.migrateState({version:13,careerMode:"custom",customDriver:{id:"player_custom",name:"Test",short:"TST",num:98,age:20,debutAge:20,rating:76,experience:60,consistency:72,growthPoints:0,growthLog:[]},driverId:"player_custom",teamId:"cadillac",driverTeams,seasonYear:2027,seed:24681357,career:{seasons:1,titles:0,totalWins:0,totalPodiums:0,records:[],seasonArchives:[]},stats:{speed:72,tyre:72,reliability:72,strategy:72,trust:75,risk:0},points:{player_custom:0},history:[],phase:"season",raceIndex:0});
api.setState(state);assert.equal(state.version,14);assert.equal(state.activeWeekend,null);assert.deepEqual(JSON.parse(JSON.stringify(state.weekendPlans)),{});

const plans=api.ensureWeekendPlans(),values=Object.values(plans),special=values.filter(x=>x.weatherChange||x.control);
assert.equal(values.filter(x=>x.weatherChange).length,5);assert.equal(values.filter(x=>x.control==="safety").length,3);assert.equal(values.filter(x=>x.control==="redflag").length,1);assert.equal(special.length,8);
assert.ok(values.every(x=>x.rainChance>=0&&x.rainChance<=100&&x.safetyChance>=0&&x.safetyChance<=100&&x.redFlagChance>=0&&x.redFlagChance<=100));

const ordinaryIndex=values.findIndex(x=>!x.weatherChange&&!x.control),specialIndex=values.findIndex(x=>x.weatherChange||x.control);
state.raceIndex=ordinaryIndex;let ordinary=api.createDynamicSession("race");assert.equal(ordinary.phaseCount,2);
state.raceIndex=specialIndex;let featured=api.createDynamicSession("race");assert.equal(featured.phaseCount,3);assert.equal(api.createDynamicSession("sprint").phaseCount,2);

const choices=api.dynamicChoiceSet(featured),metrics=api.dynamicChoiceMetrics(featured,choices[0]);assert.equal(metrics.risk,Number((api.dynamicIncidentProbability(featured,featured.drivers.player_custom,choices[0])*100).toFixed(1)));
const seedBefore=state.seed,phaseBefore=featured.phaseIndex;api.simulateDynamicPhase(featured,0,false);assert.equal(state.seed,seedBefore,"dynamic race must not consume global race RNG");assert.equal(featured.phaseIndex,phaseBefore,"simulation caller owns phase advancement");assert.equal(featured.phaseLogs.length,1);

const controlSession=api.createDynamicSession("race");controlSession.phaseIndex=1;controlSession.plan.control="redflag";const retired=Object.values(controlSession.drivers)[0];retired.retired=true;retired.tyre=12;api.applyDynamicControl(controlSession);assert.equal(retired.retired,true,"red flag must not revive retired drivers");assert.equal(retired.tyre,12,"red flag tyre reset only applies to active drivers");

console.log("v14 dynamic race tests passed");
