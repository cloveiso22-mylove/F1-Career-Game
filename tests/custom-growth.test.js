"use strict";

const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");

const root=path.resolve(__dirname,"..");
const source=["data.js","state.js","setup.js"].map(file=>fs.readFileSync(path.join(root,file),"utf8")).join("\n");
const context={console};
vm.createContext(context);
vm.runInContext(`${source}\n;globalThis.testApi={customGrowthCap,setSeasons(value){state={career:{seasons:value}};}};`,context);

context.testApi.setSeasons(0);
assert.equal(context.testApi.customGrowthCap(),88);
context.testApi.setSeasons(2);
assert.equal(context.testApi.customGrowthCap(),92);
context.testApi.setSeasons(4);
assert.equal(context.testApi.customGrowthCap(),99);

console.log("custom driver growth cap: 88 -> 92 -> 99");
