"use strict";

const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");

const root=path.resolve(__dirname,"..");
const source=["data.js","state.js","setup.js","lifecycle.js","season.js"].map(file=>fs.readFileSync(path.join(root,file),"utf8")).join("\n");
const context={console,document:{getElementById(){return null;},querySelectorAll(){return [];},documentElement:{style:{setProperty(){}}}},window:{scrollTo(){}}};
vm.createContext(context);
vm.runInContext(`${source}\n;globalThis.api={lifecycleStage,lifecycleSuggestedAge,prepareLifecycleEvent,customGrowthCap,migrateState,openMarket,startNextSeason,setState(value){state=value;},getState(){return state;}};`,context);
const api=context.api;

assert.deepEqual([18,22,23,27,28,32,33,36,37,40,41,45].map(x=>api.lifecycleStage(x).cap),[92,92,96,96,99,99,96,96,92,92,88,88]);

const migrated=api.migrateState({version:11,careerMode:"custom",customDriver:{id:"player_custom",backgroundId:"f2",rating:90,experience:80,consistency:82},career:{seasons:3,records:[],seasonArchives:[]},stats:{speed:80,tyre:80,reliability:80,strategy:80,trust:75,risk:0},driverId:"player_custom",teamId:"ferrari",points:{player_custom:0}});
assert.equal(migrated.version,14);
assert.equal(migrated.suggestedAge,23);
assert.equal(migrated.ageConfirmationRequired,true);

const classic=api.migrateState({version:11,careerMode:"real",driverId:"norris",career:{seasons:2,records:[],seasonArchives:[]},stats:{speed:80,tyre:80,reliability:80,strategy:80,trust:75,risk:0},points:{norris:0}});
assert.equal(classic.ageConfirmationRequired,undefined);
assert.equal(classic.driverProfiles,undefined);

function lifecycleState(age=36){
  const base=api.migrateState({version:12,careerMode:"custom",customDriver:{id:"player_custom",backgroundId:"f2",age,debutAge:20,rating:97,experience:90,consistency:91,growthPoints:4,growthLog:[]},career:{seasons:4,records:[],seasonArchives:[]},stats:{speed:80,tyre:80,reliability:80,strategy:80,trust:75,risk:0},driverId:"player_custom",teamId:"ferrari",seasonYear:2030,seed:123456,points:{player_custom:0},lifecycleLog:[],driverTeams:{player_custom:"ferrari"}});
  base.seed=123456;base.lifecycleAppliedYear=null;base.pendingLifecycle=null;return base;
}

let state=lifecycleState();api.setState(state);
const seedBefore=state.seed,first=api.prepareLifecycleEvent(),snapshot=JSON.stringify(state.driverProfiles);
assert.equal(state.customDriver.age,37);
assert.equal(state.customDriver.rating,96);
assert.equal(state.seed,seedBefore,"lifecycle must not consume race RNG");
assert.equal(api.prepareLifecycleEvent(),first,"reopening event must be idempotent");
assert.equal(JSON.stringify(state.driverProfiles),snapshot);
assert.equal(api.customGrowthCap(),92);
assert.equal(state.customDriver.rating,96,"age cap does not truncate existing attributes immediately");

const repeat=lifecycleState();api.setState(repeat);api.prepareLifecycleEvent();
assert.equal(JSON.stringify(repeat.driverProfiles),snapshot,"AI changes must be deterministic");

state=lifecycleState(44);api.setState(state);api.prepareLifecycleEvent();
assert.equal(state.customDriver.age,45);
assert.equal(state.retirementAnnounced,true);
assert.equal(state.retirementSeason,2030);
assert.equal(state.retirementAutomatic,true);

state.retired=true;state.phase="retired";const retiredSnapshot=JSON.stringify(state);
api.openMarket();api.startNextSeason();
assert.equal(JSON.stringify(state),retiredSnapshot,"retired saves cannot re-enter market or advance seasons");

console.log("driver lifecycle v14 tests passed");
