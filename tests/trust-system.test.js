"use strict";

const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");

const root=path.resolve(__dirname,"..");
const source=["data.js","state.js","season.js"].map(file=>fs.readFileSync(path.join(root,file),"utf8")).join("\n");
const context={console};
vm.createContext(context);
vm.runInContext(`${source}\n;globalThis.testApi={settleRaceTrust,contractTargetMet,settleSeasonTrust,trustNegotiationModifier,negotiationChanceBreakdown,migrateState,setState(value){state=value;}};`,context);
const api=context.testApi;

function baseState(extra={}){return {version:11,stats:{trust:70,risk:0,speed:80,tyre:80,reliability:90,strategy:80},seasonTrustGain:0,pointsStreak:0,dnfs:0,career:{seasons:0,records:[],seasonArchives:[]},points:{p:0},driverId:"p",teamId:"mercedes",teamForm:{},...extra};}

const migrated=api.migrateState({version:8,stats:{trust:77,speed:80,tyre:80,reliability:90,strategy:80,risk:0},career:{seasons:1,records:[]},driverId:"russell",teamId:"mercedes",points:{russell:0}});
assert.equal(migrated.version,11);
assert.equal(migrated.legacyMode,true);
assert.equal(migrated.stats.trust,77,"migration must preserve existing trust");
assert.equal(migrated.seasonTrustGain,0);
assert.equal(migrated.pointsStreak,0);

let state=baseState();api.setState(state);
assert.equal(api.settleRaceTrust({pos:1,choice:{risk:0},auto:true}).delta,2);
assert.equal(api.settleRaceTrust({pos:2,choice:{risk:0},auto:false}).delta,1);
assert.equal(api.settleRaceTrust({pos:5,choice:{risk:0},auto:false}).delta,1,"third points finish grants streak trust");
assert.equal(state.pointsStreak,0);

state=baseState({seasonTrustGain:9});api.setState(state);
assert.equal(api.settleRaceTrust({pos:1,choice:{risk:0},auto:false}).awarded,1,"positive race trust is capped at ten");
assert.equal(api.settleRaceTrust({pos:20,incident:{retired:true},choice:{risk:3},auto:false}).delta,-1);
assert.equal(api.settleRaceTrust({pos:20,incident:{retired:true},choice:{risk:3},auto:true}).delta,0,"auto DNF does not lose trust");

const targets=[
  [{targetCode:"titleCore"},{rank:3,wins:3,points:200},true],
  [{targetCode:"proof"},{rank:10,wins:0,points:30,teammate:{pointsGap:-15}},true],
  [{targetCode:"podium"},{rank:8,wins:1,points:80},true],
  [{targetCode:"midfield"},{rank:10,wins:0,points:20},true],
  [{targetCode:"rebuild"},{rank:18,wins:0,points:1},true]
];
for(const [contract,record,expected] of targets)assert.equal(api.contractTargetMet({...record,teamId:"mercedes"},contract),expected);

state=baseState();api.setState(state);
let settlement=api.settleSeasonTrust({teamId:"mercedes",rank:3,wins:3,points:200,teammate:{beatTeammate:true,level:"ahead"}},{targetCode:"titleCore"});
assert.equal(settlement.delta,7);
state=baseState();api.setState(state);
settlement=api.settleSeasonTrust({teamId:"mercedes",rank:12,wins:0,points:5,teammate:{beatTeammate:false,level:"poor"}},{targetCode:"midfield"});
assert.equal(settlement.delta,-4);

const record={rank:4,wins:1,podiums:3,dnfs:0};
const info={attempts:0};
for(const trust of [50,70,85,96]){
  state=baseState({stats:{...baseState().stats,trust}});api.setState(state);
  const offer={home:true,teamId:"mercedes",trust,profile:{budget:20,statusFlex:20,ambition:90,riskAppetite:20}};
  const result=api.negotiationChanceBreakdown(offer,["priorityResources"],record,info);
  assert.ok(result.trust>=-6&&result.trust<=6);
}

console.log("trust system tests passed");
