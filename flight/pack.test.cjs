"use strict";const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");const html=fs.readFileSync(path.join(__dirname,"pack","preview.html"),"utf8");test("pack provides five A4 printable learning sheets and verified app-link targets",()=>{assert.equal((html.match(/class="sheet"/g)||[]).length,5);assert(html.includes("@page{size:A4"));assert(html.includes("window.print()"));assert(html.includes("先生・保護者向けガイド"));assert(html.includes("未販売"));assert(html.includes("実際の航空経路ではない"));for(const k of ["fuji","w-75","w-86"])assert(html.includes("https://manabitane.jp/sekaiisan/#"+k));});

test("geology lab worksheet embeds matching qualitative profiles and separate answer sheet",()=>{
 const m=require("./museum.js"),sheet=fs.readFileSync(path.join(__dirname,"pack","geology-experiment.html"),"utf8"),catalog=JSON.parse(fs.readFileSync(path.join(__dirname,"pack","worksheet-catalog.json"),"utf8"));
 assert.equal((sheet.match(/data-worksheet-id=/g)||[]).length,2);assert.equal((sheet.match(/class="model"/g)||[]).length,9);assert(html.includes('href="geology-experiment.html"'));assert(sheet.includes("@page{size:A4"));assert(sheet.includes('data-print-mode="student"'));assert(sheet.includes('data-print-mode="teacher"'));
 const surfaces=[...sheet.matchAll(/data-surface="(volcano|river|glacier):(0|5)" points="([^"]+)"/g)];assert.equal(surfaces.length,9);
 for(const [,id,s,coords] of surfaces){const expected=m.geologyModelProfile(id,Number(s)).map((h,i)=>(8+i*3)+","+(102-h*94).toFixed(2)).join(" ");assert.equal(coords,expected);}
 const entry=catalog.worksheets.find(w=>w.lessonId==="geo-model-lab-01");assert(entry);assert.equal(entry.print.pages,2);assert.equal(entry.print.standaloneWithoutApp,true);assert.equal(entry.qa.publicRelease,false);assert.equal(entry.qa.specialistReview,false);
});

test("RC5 teacher planning routes use only existing resources without adding print pages",()=>{
 for(const time of ["5","15","45"])assert(html.includes('data-pack-lesson="'+time+'"'));
 const area=html.match(/<section class="pack-library pack-lesson-plans"[\s\S]*?<\/section>/)?.[0];assert(area);
 const links=[...area.matchAll(/href="([^"]+)"/g)].map(m=>m[1]);assert.equal(links.length,6);
 for(const link of links)assert(fs.existsSync(path.resolve(__dirname,"pack",link.split("#")[0])),link);
 assert.equal((html.match(/class="sheet"/g)||[]).length,5);
});
