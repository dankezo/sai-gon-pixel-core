import {test} from "node:test";
import assert from "node:assert/strict";
import {BOOTH_LENGTH,boothFinish,boothSeconds,createBoothRun,isStreetBooth} from "../src/booth-route.ts";
import {World} from "../src/world.ts";
test("separate entry; normal game and other arguments do not opt in",()=>{
  for(const s of ["","?booth=1","?qa","?booth=duongsach"]) assert.equal(isStreetBooth(s),false);
  assert.equal(isStreetBooth("?booth=ducba"),true);
});
test("stamp mandatory; photo optional; time wins over a simultaneous finish",()=>{
  const r=createBoothRun();assert.equal(boothFinish(r,90000,true),null);
  r.deadline=100+BOOTH_LENGTH;assert.equal(boothSeconds(r,100),90);
  assert.equal(boothFinish(r,101,true),null);
  r.stamped=true;assert.equal(boothFinish(r,101,false),null);assert.equal(boothFinish(r,101,true),"finished");
  assert.equal(boothFinish(r,r.deadline,true),"timeout");
});
test("whole real Notre-Dame map can be crossed on foot within the booth limit",()=>{
  const w=new World(0,"Dũng",673);w.useMap("ducba",625,1616,1190);
  let sign=false, lens=false;let ticks=0;
  for(;ticks<60*35&&w.x<1602;ticks++){
    const near=w.near();if(near?.id==="ducba")sign=true;if(near?.kind==="selfie")lens=true;
    w.step(1/60,{dir:1,jump:false,sprint:false,pressed:false});
  }
  assert.ok(sign);assert.ok(lens);assert.ok(w.x>=1602);assert.ok(w.hearts>0);assert.ok(ticks/60<35);
});
test("replay builds a clean round and outcome is stable after recording",()=>{
  const r=createBoothRun();r.deadline=100;r.stamped=true;r.photographed=true;r.result="finished";
  assert.equal(boothFinish(r,500,false),"finished");
  assert.deepEqual(createBoothRun(),{deadline:0,stamped:false,photographed:false,result:null});
});

import {boothDirection} from "../src/booth-direction.ts";
test("guidance points back if the player overshoots the sign",()=>{
  assert.equal(boothDirection(false,673,1190),"right");
  assert.equal(boothDirection(false,1180,1190),"interact");
  assert.equal(boothDirection(false,1300,1190),"left");
  assert.equal(boothDirection(true,1300,1190),"finish");
});