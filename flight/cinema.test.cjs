"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),c=require("./cinema.js"),f=require("./flight.js");
const page=fs.readFileSync(path.join(__dirname,"..","index.html"),"utf8");
const context={photos:true,gentle:false,night:false,quality:"standard"};
test("documentary catalog includes four licensed locations with still fallback",()=>{assert.equal(c.KEYS.length,4);for(const k of c.KEYS){const m=c.FILMS[k];assert(f.SCENES[k]);assert(m.source.startsWith("https://commons.wikimedia.org/wiki/File:"));assert(m.licenseUrl.startsWith("https://creativecommons.org/licenses/"));assert(m.sources.standard.endsWith(".480p.vp9.webm"));assert(m.sources.high.endsWith("p.vp9.webm"));assert(m.duration>10&&m.width>0&&m.height>0);assert(m.caption&&m.author&&m.kind.includes("実写"));}});
test("motion reduction, night, image opt-out and video off prevent playback",()=>{assert(c.filmFor("fuji",context));for(const patch of [{gentle:true},{night:true},{photos:false},{quality:"off"},{quality:"bad"}])assert.equal(c.filmFor("fuji",{...context,...patch}),null);assert.equal(c.filmFor("unknown",context),null);});
test("video viewing times are bounded and existing camera plans remain unchanged",()=>{assert.equal(c.viewDuration("fuji",context),24000);assert.equal(c.viewDuration("w-308",context),14000);assert.equal(c.viewDuration("fuji",{...context,gentle:true}),14000);const s={lat:35,lng:138,type:"c",zoom:12};assert.equal(f.cameraPlan(s,true,false,false,1,24000)[2].ms,24000);assert.equal(f.cameraPlan(s,true,false,false,1)[2].ms,14000);});
test("film mode cycles and stale scene cannot be reused",()=>{assert.equal(c.nextMode("standard"),"high");assert.equal(c.nextMode("high"),"off");assert.equal(c.nextMode("off"),"standard");assert(c.canShow({key:"fuji",quality:"standard"},{key:"fuji",quality:"standard"}));assert(!c.canShow({key:"fuji",quality:"high"},{key:"fuji",quality:"standard"}));assert(!c.canShow({key:"fuji",quality:"high"},{key:"w-303",quality:"high"}));});
test("cinema is loaded before flight and is a separate module",()=>{assert(page.includes("flight/cinema.js?v=1.15.0"));assert(page.indexOf("flight/cinema.js")<page.indexOf("flight/flight.js"));assert.equal(c.VERSION,"1.15.0");assert.equal(f.ROUTES.length,7);});

test("Grand Canyon addition preserves the original short feature tour",()=>{assert.deepEqual(c.FEATURE_KEYS,["fuji","w-303","w-308"]);const m=c.FILMS["w-75"];assert(m&&f.SCENES["w-75"]);assert.equal(m.author,"Grand Canyon National Park Service");assert.equal(m.licenseUrl,"https://creativecommons.org/licenses/by/2.0/");assert(m.sources.standard.includes("/5/5d/"));assert.equal(c.filmFor("w-75",{...context,gentle:true}),null);});

// Isolated browser lifecycle harness: events and presentation callbacks are delivered independently.
function cinemaHarness({frameAPI=true,frameThrows=false}={}){
 const vm=require("node:vm"),videos=[],visuals=[],fallbacks=[],timers=new Map(),animationFrames=new Map();let nextId=0;
 const env={setTimeout(fn){const id=++nextId;timers.set(id,fn);return id;},clearTimeout(id){timers.delete(id);},requestAnimationFrame(fn){const id=++nextId;animationFrames.set(id,fn);return id;},cancelAnimationFrame(id){animationFrames.delete(id);}};
 const document={createElement(tag){assert.equal(tag,"video");const events=new Map(),frames=new Map(),rejects=[];
  const v={readyState:0,videoWidth:0,videoHeight:0,paused:true,playCount:0,loadCount:0,frames,rejects,
   setAttribute(){},removeAttribute(name){delete this[name];},canPlayType(){return "probably";},load(){this.loadCount++;},pause(){this.paused=true;},
   play(){this.playCount++;this.paused=false;return {catch(fn){rejects.push(fn);}};},
   addEventListener(name,fn){if(!events.has(name))events.set(name,[]);events.get(name).push(fn);},emit(name){for(const fn of events.get(name)||[])fn();},
   decoded(){this.readyState=2;this.videoWidth=640;this.videoHeight=360;}
  };
  if(frameAPI){v.requestVideoFrameCallback=fn=>{if(frameThrows)throw Error("frame API unavailable");const id=++nextId;frames.set(id,fn);return id;};v.cancelVideoFrameCallback=id=>frames.delete(id);}
  videos.push(v);return v;
 }};
 const classes=new Set(),host={hidden:true,children:[],classList:{toggle(name,on){if(on)classes.add(name);else classes.delete(name);}},replaceChildren(...nodes){this.children=nodes;}};
 const sandbox={module:{exports:{}},window:env,document};vm.runInNewContext(fs.readFileSync(path.join(__dirname,"cinema.js"),"utf8"),sandbox);
 const mounted=sandbox.module.exports.mount(host,{visual(on,clip){visuals.push({on,key:clip?.key});},fallback(clip,reason){fallbacks.push({key:clip.key,reason});}});
 const flush=queue=>{const entry=queue.entries().next().value;assert(entry,"a callback is pending");queue.delete(entry[0]);entry[1]();};
 return {mounted,host,videos,visuals,fallbacks,timers,animationFrames,flush};
}

test("cinema presents only a decoded video frame and retains it during pause and ending",()=>{
 const h=cinemaHarness(),m=h.mounted;assert(m.prepare(c.FILMS.fuji,"standard"));const v=h.videos[0];v.decoded();
 assert.equal(v.playCount,0);assert.equal(m.active(),false);v.emit("playing");assert.equal(v.paused,true);assert.equal(v.frames.size,0);
 assert(m.play());assert(m.play());assert.equal(v.playCount,1);v.emit("playing");assert.equal(m.state(),"loading");assert.equal(m.active(),false);assert.equal(h.timers.size,1);
 h.flush(v.frames);assert.equal(m.active(),true);assert.equal(h.timers.size,0);assert.equal(h.visuals.filter(x=>x.on).length,1);
 v.emit("waiting");assert.equal(h.timers.size,1);v.emit("playing");assert.equal(h.timers.size,0);assert.equal(h.visuals.filter(x=>x.on).length,1);
 m.pause();assert.equal(v.paused,true);assert.equal(m.active(),true);assert.equal(h.host.hidden,false);
 m.play();v.emit("playing");v.emit("ended");assert.equal(m.state(),"ended");assert.equal(m.active(),true);assert.equal(h.visuals.filter(x=>x.on).length,1);
 const plays=v.playCount;assert(m.play());assert.equal(v.playCount,plays);m.reset();assert.equal(m.state(),"idle");assert.equal(v.src,undefined);assert.equal(h.host.children.length,0);assert.equal(h.host.hidden,true);
});

test("pause, replacement and late playback rejection cannot reveal or fail a newer screening",()=>{
 const h=cinemaHarness(),m=h.mounted;m.prepare(c.FILMS.fuji,"standard");const first=h.videos[0];first.decoded();m.play();first.emit("playing");
 const pausedFrame=[...first.frames.values()][0],oldReject=first.rejects[0];m.pause();assert.equal(first.frames.size,0);assert.equal(h.timers.size,0);pausedFrame();assert.equal(m.active(),false);
 m.play();oldReject(Error("old paused request"));assert.equal(m.state(),"loading");first.emit("playing");const replacedFrame=[...first.frames.values()][0];
 m.prepare(c.FILMS["w-303"],"standard");const second=h.videos[1];assert.equal(first.frames.size,0);assert.equal(first.src,undefined);replacedFrame();first.emit("error");first.rejects[1](Error("old replaced request"));assert.equal(m.state(),"loading");assert.equal(h.fallbacks.length,0);
 second.decoded();m.play();second.emit("playing");h.flush(second.frames);assert.equal(m.active(),true);assert.deepEqual(h.visuals.filter(x=>x.on),[{on:true,key:"w-303"}]);
 second.emit("error");second.emit("error");assert.equal(m.state(),"failed");assert.equal(h.fallbacks.length,1);assert.equal(second.src,undefined);assert.equal(h.host.hidden,true);
 m.reset();assert(m.prepare(c.FILMS["w-303"],"standard"));assert.equal(h.videos.length,3);assert.equal(m.state(),"loading");
});

test("cinema fallback waits for drawable dimensions and cancels presentation when paused",()=>{
 for(const options of [{frameAPI:false},{frameThrows:true}]){
  const h=cinemaHarness(options),m=h.mounted;m.prepare(c.FILMS.fuji,"standard");const v=h.videos[0];m.play();v.emit("playing");assert.equal(m.active(),false);
  h.flush(h.animationFrames);assert.equal(m.active(),false);assert.equal(h.animationFrames.size,1);v.readyState=2;v.videoWidth=640;h.flush(h.animationFrames);assert.equal(m.active(),false);
  const stale=[...h.animationFrames.values()][0];m.pause();assert.equal(h.animationFrames.size,0);v.videoHeight=360;stale();assert.equal(m.active(),false);
  m.play();v.emit("playing");h.flush(h.animationFrames);assert.equal(m.active(),true);assert.equal(h.timers.size,0);m.reset();
 }
});

test("missing first frames and rejected playback fall back without accepting stale callbacks",()=>{
 const h=cinemaHarness(),m=h.mounted;m.prepare(c.FILMS.fuji,"standard");const v=h.videos[0];v.decoded();m.play();v.emit("playing");const frame=[...v.frames.values()][0];
 h.flush(h.timers);assert.equal(m.state(),"failed");assert.equal(v.frames.size,0);assert.equal(m.active(),false);frame();assert.equal(m.active(),false);assert.deepEqual(h.fallbacks,[{key:"fuji",reason:"timeout"}]);
 m.reset();m.prepare(c.FILMS.fuji,"standard");const retry=h.videos[1];m.play();retry.rejects[0](Error("autoplay denied"));assert.equal(m.state(),"failed");assert.equal(h.timers.size,0);assert.equal(h.fallbacks.at(-1).reason,"autoplay");
});
