"use strict";

const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");

const root=path.resolve(__dirname,"..");
const html=fs.readFileSync(path.join(root,"index.html"),"utf8");
const setup=fs.readFileSync(path.join(root,"setup.js"),"utf8");
const stateSource=fs.readFileSync(path.join(root,"state.js"),"utf8");
const dataSource=fs.readFileSync(path.join(root,"data.js"),"utf8");
const uiSource=fs.readFileSync(path.join(root,"ui.js"),"utf8").split("// DOM event binding lives")[0];

assert.match(html,/id="newGameBtn">[^<]+<span>/);
assert.doesNotMatch(html,/id="customGameBtn"/);
assert.doesNotMatch(setup,/careerMode:\s*"real"|function selectDriver/);
assert.match(setup,/version:14,careerMode:"custom",legacyMode:false/);

const context={console};
vm.createContext(context);
vm.runInContext(`${dataSource}\n${stateSource}\n${uiSource}\n;globalThis.testApi={migrateState,escapeHtml};`,context);

const customSave={version:9,careerMode:"custom",customDriver:{id:"player_custom",name:"Test Driver",growthPoints:4,growthLog:[{year:2026}]},stats:{trust:77,speed:80,tyre:80,reliability:80,strategy:80,risk:0},career:{seasons:2,titles:1,totalWins:3,totalPodiums:5,records:[{year:2026}]},driverId:"player_custom",teamId:"ferrari",driverTeams:{player_custom:"ferrari"},points:{player_custom:42},currentContract:{teamId:"ferrari"}};
const migratedCustom=context.testApi.migrateState(customSave);
assert.equal(migratedCustom.version,14);
assert.equal(migratedCustom.ageConfirmationRequired,true);
assert.equal(migratedCustom.legacyMode,false);
assert.equal(migratedCustom.customDriver.growthPoints,4);
assert.equal(migratedCustom.currentContract.teamId,"ferrari");
assert.equal(migratedCustom.career.records.length,1);

const realSave={version:9,careerMode:"real",customDriver:null,stats:{trust:75,speed:80,tyre:80,reliability:80,strategy:80,risk:0},career:{seasons:1,records:[]},driverId:"norris",teamId:"mclaren",driverTeams:{norris:"mclaren"},points:{norris:25}};
const migratedReal=context.testApi.migrateState(realSave);
assert.equal(migratedReal.version,14);
assert.equal(migratedReal.careerMode,"real");
assert.equal(migratedReal.legacyMode,true);
assert.equal(migratedReal.driverId,"norris");
assert.equal(JSON.parse(JSON.stringify(migratedReal)).legacyMode,true);

assert.equal(context.testApi.escapeHtml('<img src=x onerror="alert(1)">'),'&lt;img src=x onerror=&quot;alert(1)&quot;&gt;');

console.log("custom-only entry and v12 migration tests passed");
