"use strict";

const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");

const root=path.resolve(__dirname,"..");
const source=["data.js","state.js","season.js"].map(file=>fs.readFileSync(path.join(root,file),"utf8")).join("\n");
const context={console};
vm.createContext(context);
vm.runInContext(`${source}\n;globalThis.testApi={teams,races,playerBaseStats,raceIncidentChances,resolveRaceIncident,setState(value){state=value;}};`,context);

const api=context.testApi;
const balanced={mode:"balanced",risk:0};
const normalRace={type:"speed"};
const mercedes={...api.teams.mercedes};
const eliteDriver={rating:92,experience:90,consistency:96};

api.setState({teamForm:{},stats:{risk:0}});
assert.equal(api.playerBaseStats("mercedes").reliability,mercedes.reliability,"player and teammate must share base reliability");

const stable70=api.raceIncidentChances({driver:{...eliteDriver,consistency:70},team:mercedes,choice:balanced,race:normalRace});
const stable96=api.raceIncidentChances({driver:eliteDriver,team:mercedes,choice:balanced,race:normalRace});
assert.equal(stable70.mechanical,stable96.mechanical,"driver stability must not change mechanical risk");
assert.equal(stable70.tyre,stable96.tyre,"driver stability must not change tyre risk");
assert.ok(stable96.driver<stable70.driver,"driver stability must reduce driver-error risk");

let playerMechanical=0,teammateMechanical=0;
for(let seed=1;seed<=100000;seed++){
  const playerState={seed,dnfs:0,stats:{risk:0}};
  api.setState(playerState);
  const playerIncident=api.resolveRaceIncident({driver:eliteDriver,team:mercedes,choice:balanced,race:normalRace,isPlayer:true,auto:true});
  const teammateState={seed,dnfs:0,stats:{risk:0}};
  api.setState(teammateState);
  const teammateIncident=api.resolveRaceIncident({driver:eliteDriver,team:mercedes,choice:balanced,race:normalRace,isPlayer:false});
  if(playerIncident?.type==="mechanical"&&playerIncident.retired)playerMechanical++;
  if(teammateIncident?.type==="mechanical"&&teammateIncident.retired)teammateMechanical++;
}
assert.equal(playerMechanical,teammateMechanical,"equal cars, drivers and strategies must have equal mechanical DNF outcomes");

function simulateEliteAutoSeasons(seasons){
  const distribution=new Map();
  let mechanical=0;
  for(let season=1;season<=seasons;season++){
    const state={seed:season,dnfs:0,stats:{risk:0}};
    api.setState(state);
    for(const race of api.races){
      const incident=api.resolveRaceIncident({driver:eliteDriver,team:mercedes,choice:balanced,race,isPlayer:true,auto:true});
      if(incident?.retired){
        state.dnfs++;
        if(incident.type==="mechanical")mechanical++;
      }
    }
    distribution.set(state.dnfs,(distribution.get(state.dnfs)||0)+1);
  }
  return {distribution,mechanical};
}

const sample=simulateEliteAutoSeasons(10000);
const zeroOrOne=(sample.distribution.get(0)||0)+(sample.distribution.get(1)||0);
const maxDnfs=Math.max(...sample.distribution.keys());
assert.ok(zeroOrOne/10000>=.98,`expected at least 98% of elite auto seasons at 0-1 DNF, got ${zeroOrOne/100}%`);
assert.ok(maxDnfs<=2,`elite auto season exceeded two DNFs: ${maxDnfs}`);

console.log(JSON.stringify({fairnessTrials:100000,playerMechanical,teammateMechanical,seasons:10000,dnfDistribution:Object.fromEntries(sample.distribution),maxDnfs,mechanicalDnfs:sample.mechanical},null,2));
