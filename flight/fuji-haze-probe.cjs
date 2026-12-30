// Manual visual experiment. Uses live GSI and Mapterhorn tiles, outside offline smoke tests.
const {chromium}=require("playwright");
const {cameraPlan}=require("./flight.js");
const camera=cameraPlan({key:"fuji",type:"c",lat:35.3606,lng:138.7274,zoom:13},true,false,false,1)[1].camera;

(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:["--enable-unsafe-swiftshader"]});
 try{
  const page=await browser.newPage({viewport:{width:720,height:480}});
  page.on("console",m=>console.log(m.text().slice(0,120)));
  await page.setContent('<style>body{margin:0}#map{height:100vh}footer{position:absolute;bottom:0;background:white;padding:4px;font:13px sans-serif}</style><div id="map"></div><footer>国土地理院 シームレス空中写真 · © Mapterhorn and source data providers</footer>');
  await page.addStyleTag({path:require.resolve("maplibre-gl/dist/maplibre-gl.css")});
  await page.addScriptTag({path:require.resolve("maplibre-gl/dist/maplibre-gl.js")});
  await page.evaluate(async camera=>{
   const map=window.map=new maplibregl.Map({container:"map",...camera,attributionControl:false,fadeDuration:0,
    style:{version:8,projection:{type:"globe"},sky:{"atmosphere-blend":["interpolate",["linear"],["zoom"],0,1,4,1,7,0]},
     sources:{photo:{type:"raster",tiles:["https://cyberjapandata.gsi.go.jp/xyz/seamlessphoto/{z}/{x}/{y}.jpg"],tileSize:256}},
     layers:[{id:"photo",type:"raster",source:"photo",paint:{"raster-fade-duration":0}}]}});
   window.errors=[];map.on("error",e=>errors.push(e.error.message));
   await map.once("load");
   map.addSource("ef-dem",{type:"raster-dem",url:"https://tiles.mapterhorn.com/tilejson.json",encoding:"terrarium",tileSize:512});
   map.setTerrain({source:"ef-dem",exaggeration:1});
   await map.once("idle");
   window.original=map.getSky();
   const elevation=map.queryTerrainElevation(camera.center);
   if(errors.length||!(elevation>3000))throw Error("Check terrain and tile requests: "+errors.join(", "));
   console.log(map.getPitch(),elevation);
  },camera);
  for(const name of ["before","haze","restored"]){
   await page.evaluate(async name=>{
    if(name==="before")return;
    map.setSky(name==="haze"?{...original,"fog-color":"#dceaff","fog-ground-blend":0.1,"horizon-fog-blend":0.8}:original);
    await map.once("idle");
   },name);
   if(await page.evaluate(()=>errors.length))throw Error("Map rendering failed");
   await page.screenshot({path:name+".png"});
  }
 }finally{await browser.close();}
})();
