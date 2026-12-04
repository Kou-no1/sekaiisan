#!/usr/bin/env python3
"""Config-driven live-app short production. No automatic approval or posting."""
import argparse, asyncio, base64, hashlib, io, json, math, os, random, re, subprocess, time, unicodedata, urllib.parse, urllib.request, wave
from pathlib import Path
from xml.sax.saxutils import escape
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from playwright.async_api import async_playwright

def run(*a):
    subprocess.run([str(x) for x in a],check=True)
def probe(p):
    return json.loads(subprocess.check_output(["ffprobe","-v","error","-show_streams","-show_format","-of","json",str(p)]))
def duration(p): return float(probe(p)["format"]["duration"])
def write(p,t): p.write_text(t,encoding="utf-8")
def req(url,body=None,headers=None):
    with urllib.request.urlopen(urllib.request.Request(url,data=body,headers=headers or {}),timeout=180) as r:return r.read()
def normalize(raw,dst):
    src=dst.with_suffix(".raw.wav");src.write_bytes(raw)
    run("ffmpeg","-v","error","-y","-i",src,"-af","loudnorm=I=-17:TP=-2:LRA=7","-ar","48000","-ac","1","-c:a","pcm_s16le",dst);src.unlink()
def norm(s):return unicodedata.normalize("NFKC",s).replace("女性","女声").replace("男性","男声").replace(" ","")
def voice_list(base):
    for _ in range(12):
        try:return json.loads(req(base+"/speakers"))
        except Exception:time.sleep(1)
    raise RuntimeError("engine unavailable: "+base)
def resolve(base,name):
    sp=voice_list(base)
    found=[s for s in sp if norm(s["name"])==norm(name)]
    if not found:raise RuntimeError("speaker unavailable: "+name+" / "+str([s["name"] for s in sp]))
    styles=[s for s in found[0]["styles"] if s.get("type","talk") in ("talk","streaming_talk")]
    if not styles:raise RuntimeError("no talk styles: "+name+" "+json.dumps(found[0]["styles"],ensure_ascii=False))
    return next((s for s in styles if s["name"] in ["ノーマル","通常","ふつう","normal"]),styles[0])
def voice_spec(v):
    kind,name=v.split(":",1)
    if kind=="azure":return kind,name,None,None
    if kind not in ("nemo","voicevox"):raise ValueError("unknown provider")
    base=os.environ.get("NEMO_URL" if kind=="nemo" else "VOICEVOX_URL","http://127.0.0.1:"+("50022" if kind=="nemo" else "50021")).rstrip("/")
    return kind,name,base,resolve(base,name)
def synth(spec,text,dst,allow_azure=False):
    kind,name,base,style=spec
    if kind=="azure":
        if not allow_azure:raise RuntimeError("Azure paid tier: explicit --allow-paid-azure required")
        if not name.startswith("ja-JP-"):raise ValueError("Japanese voice required")
        region=os.environ["AZURE_SPEECH_REGION"];key=os.environ["AZURE_SPEECH_KEY"]
        if not re.fullmatch("[a-z0-9]+",region):raise ValueError("bad region")
        ssml='<speak version="1.0" xml:lang="ja-JP" xmlns="http://www.w3.org/2001/10/synthesis"><voice name="'+escape(name)+'"><prosody rate="-5%">'+escape(text)+'</prosody></voice></speak>'
        raw=req("https://"+region+".tts.speech.microsoft.com/cognitiveservices/v1",ssml.encode(),{"Ocp-Apim-Subscription-Key":key,"Content-Type":"application/ssml+xml","X-Microsoft-OutputFormat":"riff-24khz-16bit-mono-pcm"})
    else:
        sid=style["id"];q=json.loads(req(base+"/audio_query?"+urllib.parse.urlencode({"speaker":sid,"text":text}),b"",{"Content-Type":"application/json"}))
        q.update(speedScale=.95,volumeScale=1.0,prePhonemeLength=.08,postPhonemeLength=.12,outputSamplingRate=24000,outputStereo=False)
        raw=req(base+"/synthesis?"+urllib.parse.urlencode({"speaker":sid}),json.dumps(q).encode(),{"Content-Type":"application/json"})
    normalize(raw,dst)
    return duration(dst)
def wav(p,a):
    a=np.asarray(a);a=np.clip(a,-.99,.99)
    with wave.open(str(p),"wb") as w:w.setnchannels(1 if a.ndim==1 else a.shape[1]);w.setsampwidth(2);w.setframerate(48000);w.writeframes((a*32767).astype("<i2").tobytes())
def music(p,seconds):
    # Original procedural ambient score, no third-party recording/samples.
    sr=48000;n=round(seconds*sr);a=np.zeros((n,2));t=np.arange(n)/sr
    chords=[(48,55,60,64),(45,52,57,60),(41,48,53,57),(43,50,55,59)]
    for k,start in enumerate(np.arange(0,seconds,2.5)):
        ids=chords[k%4]
        for j,m in enumerate(ids):
            st=int((start+j*.10)*sr);length=min(n-st,int(3.0*sr))
            if length<=0:continue
            x=np.arange(length)/sr;f=440*2**((m-69)/12);env=np.minimum(x/.2,1)*np.maximum(0,1-x/3)**1.4
            z=.039*env*(np.sin(2*np.pi*f*x)+.18*np.sin(2*np.pi*f*2*x))
            a[st:st+length,0]+=z*(.9-.1*j);a[st:st+length,1]+=z*(.6+.12*j)
        for j,m in enumerate((ids[2]+12,ids[3]+12,ids[1]+12)):
            st=int((start+.32+j*.53)*sr);length=min(n-st,int(1.4*sr))
            if length<=0:continue
            x=np.arange(length)/sr;f=440*2**((m-69)/12)
            z=.027*np.minimum(x/.025,1)*np.exp(-3*x)*(np.sin(2*np.pi*f*x)+.21*np.sin(2*np.pi*f*2.01*x))
            a[st:st+length,0]+=z;a[st:st+length,1]+=z*.8
    fade=np.minimum(np.minimum(t/.5,(seconds-t)/1.1),1).clip(0,1)
    wav(p,a*fade[:,None])
def font(sz,bold=True):
    p=os.environ.get("JP_FONT_BOLD" if bold else "JP_FONT_REGULAR", "/usr/share/fonts/opentype/noto/NotoSansCJK-"+("Bold" if bold else "Regular")+".ttc")
    return ImageFont.truetype(p,sz,index=0)
def artwork(c,s,p):
    w,h=1080,1920;im=Image.new("RGB",(w,h),c["background"]);d=ImageDraw.Draw(im)
    rnd=random.Random(91)
    for _ in range(100):
        x,y=rnd.randrange(w),rnd.randrange(h);r=rnd.choice([1,1,2]);d.ellipse((x-r,y-r,x+r,y+r),fill="#25405b")
    d.rounded_rectangle((62,112,878,170),radius=28,fill="#132942")
    d.text((86,122),c["brand"]+"  /  "+s["tag"],font=font(29),fill=c["accent"])
    y=188
    for line in s["caption"]:
        sz=74
        while d.textlength(line,font=font(sz))>810:sz-=2
        d.text((72,y),line,font=font(sz),fill="white",stroke_width=0);y+=80
    if s.get("view")=="globe":
        box=(70,485,890,1068)
        d.text((75,1170),"無料で、世界を学ぼう！" if s["key"]=="end" else "回して、さがして、発見する。",font=font(48),fill=c["accent"])
        d.text((75,1270),c["url"].replace("https://","") if s["key"]=="end" else c["app"],font=font(38),fill="white")
        d.text((75,1370),"小学校の先生が作った学習アプリ" if s["key"]=="end" else "社会 × 理科",font=font(29,False),fill="#b6cadf")
    else:box=(70,350,890,350+round(820*c["viewport"][1]/c["viewport"][0]))
    d.rounded_rectangle((box[0]-5,box[1]-5,box[2]+5,box[3]+5),radius=12,fill="#1e3953",outline=c["accent"],width=2)
    d.text((72,1660),"地図：Natural Earth  /  データ：Wikidata（CC0）",font=font(23,False),fill="#a9bbcf")
    im.save(p);return box
async def wait(sec):await asyncio.sleep(sec)
async def action(page,a):
    op,*v=a
    if op=="wait":await wait(v[0])
    elif op=="click":await page.locator(v[0]).click(timeout=6000)
    elif op=="fill":await page.locator(v[0]).fill(v[1],timeout=6000)
    elif op=="ifpressed":
        el=page.locator(v[0])
        if await el.is_visible() and (await el.get_attribute("aria-pressed")=="true")==v[1]:await el.click()
    elif op=="pick":
        el=page.locator("#list .item").filter(has_text=v[0]).first
        await el.wait_for(state="visible",timeout=6000);await el.click()
        await page.locator("#cardView .ttl").wait_for(state="visible")
    elif op=="assert":await page.locator(v[0]).first.wait_for(state="visible",timeout=6000)
    elif op=="scroll":
        el=page.locator(v[0]).first;await el.evaluate("(e)=>e.scrollIntoView({behavior:'smooth',block:'center'})");await wait(.5)
    elif op=="drag":
        sel,x1,y1,x2,y2,t=v;b=await page.locator(sel).bounding_box()
        await page.mouse.move(b["x"]+x1*b["width"],b["y"]+y1*b["height"]);await page.mouse.down()
        for j in range(1,25):
            f=j/24;await page.mouse.move(b["x"]+(x1+(x2-x1)*f)*b["width"],b["y"]+(y1+(y2-y1)*f)*b["height"]);await wait(t/24)
        await page.mouse.up()
    else:raise ValueError("unknown action "+op)
async def capture(c,scenes,out,tmp,seconds):
    async with async_playwright() as pw:
        kw=dict(headless=True,args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--disable-dev-shm-usage"])
        if os.getenv("CHROMIUM_PATH"):kw["executable_path"]=os.environ["CHROMIUM_PATH"]
        browser=await pw.chromium.launch(**kw)
        ctx=await browser.new_context(viewport=dict(zip(("width","height"),c["viewport"])),device_scale_factor=1,locale="ja-JP",color_scheme="light")
        page=await ctx.new_page()
        response=await page.goto(c["url"],wait_until="domcontentloaded",timeout=60000)
        if not response or not response.ok:raise RuntimeError("public URL not accessible")
        await page.locator("#map canvas").wait_for(state="visible",timeout=45000)
        await page.locator("#loading").wait_for(state="hidden",timeout=45000)
        await wait(1)
        for sel,expected in zip(c.get("count_selectors",[]),c.get("expected_counts",[])):
            actual=int(re.sub(r"\D","",await page.locator(sel).inner_text()))
            if actual!=expected:raise RuntimeError("count mismatch: "+str(actual))
        photo=page.locator("#btnPhoto")
        if await photo.is_visible() and await photo.get_attribute("aria-pressed")=="true":await photo.click()
        cdp=await ctx.new_cdp_session(page);frames=[];active=False;start=0;folder=tmp
        async def ack(sid):
            try:await cdp.send("Page.screencastFrameAck",{"sessionId":sid})
            except Exception:pass
        def frame(event):
            asyncio.create_task(ack(event["sessionId"]))
            if not active:return
            f=folder/("f%05d.jpg"%len(frames));f.write_bytes(base64.b64decode(event["data"]));frames.append((time.monotonic()-start,f))
        cdp.on("Page.screencastFrame",frame)
        clips=[]
        for i,(s,secs) in enumerate(zip(scenes,seconds)):
            folder=tmp/("frames%02d"%i);folder.mkdir(exist_ok=True);frames=[]
            first=folder/"first.jpg";await page.screenshot(path=str(first),type="jpeg",quality=93)
            frames.append((0,first));start=time.monotonic();active=True
            await cdp.send("Page.startScreencast",{"format":"jpeg","quality":94,"maxWidth":c["viewport"][0],"maxHeight":c["viewport"][1],"everyNthFrame":1})
            for a in s["actions"]:await action(page,a)
            remain=secs-(time.monotonic()-start)
            if remain>0:await wait(remain)
            active=False;await cdp.send("Page.stopScreencast")
            elapsed=time.monotonic()-start
            last=folder/"last.jpg";await page.screenshot(path=str(last),type="jpeg",quality=95)
            if len(frames)<2:raise RuntimeError("not enough real screen frames: "+s["key"])
            if elapsed>secs*2.8:raise RuntimeError("actions excessively slow: "+s["key"]+" "+str(elapsed))
            # Preserve every action even if software rendering is slower than wall-clock target.
            # Retiming affects footage only, never speech.
            ratio=min(1.0,(secs-.08)/max(.1,elapsed))
            frames=[(t*ratio,p) for t,p in frames]
            print(f"scene {s['key']}: {len(frames)} frames, actual={elapsed:.2f}s, target={secs:.2f}s",flush=True)
            # Save actual verification still and normalize frame timing; no mock screens.
            last2=out/("still_%02d.jpg"%i);last2.write_bytes(last.read_bytes())
            use=[(t,f) for t,f in frames if t<secs-.03]
            use.append((max(use[-1][0]+.001,secs-.03),last))
            lines=[]
            for j,(t,f) in enumerate(use):
                nxt=use[j+1][0] if j+1<len(use) else secs
                lines.extend(["file '"+f.resolve().as_posix().replace("'","'\\''")+"'", "duration %.5f"%max(.001,nxt-t)])
            lines.append("file '"+last.resolve().as_posix()+"'")
            manifest=folder/"frames.ffconcat";write(manifest,"\n".join(lines)+"\n")
            bg=tmp/("bg%02d.png"%i);box=artwork(c,s,bg);x,y,x2,y2=box
            crop="crop=iw:floor(ih*0.46):0:0," if s.get("view")=="globe" else ""
            clip=tmp/("clip%02d.mp4"%i)
            run("ffmpeg","-v","error","-y","-loop","1","-framerate","30","-i",bg,"-f","concat","-safe","0","-i",manifest,"-filter_complex_threads","1","-filter_complex","[1:v]fps=30,"+crop+"scale="+str(x2-x)+":"+str(y2-y)+":flags=lanczos[app];[0:v][app]overlay="+str(x)+":"+str(y)+":eof_action=repeat,format=yuv420p[v]","-map","[v]","-t",str(secs),"-r","30","-an","-c:v","libx264","-preset","fast","-crf","19","-threads","4",clip)
            clips.append(clip)
        await browser.close()
    return clips
def ts(t):
    ms=round(t*1000);return "%02d:%02d:%02d,%03d"%(ms//3600000,ms//60000%60,ms//1000%60,ms%1000)
def main():
    ap=argparse.ArgumentParser();ap.add_argument("config");ap.add_argument("--out",default="review");ap.add_argument("--voice");ap.add_argument("--allow-paid-azure",action="store_true");ap.add_argument("--samples-only",action="store_true");args=ap.parse_args()
    c=json.loads(Path(args.config).read_text(encoding="utf-8"));out=Path(args.out).resolve();out.mkdir(parents=True,exist_ok=True);tmp=out/"work";tmp.mkdir(exist_ok=True)
    samples=out/"samples";samples.mkdir(exist_ok=True);report={"url":c["url"],"status":"review_required","samples":{},"human_listen":"not performed by automation","counts_expected":c.get("expected_counts"),"errors":[]}
    text="地球儀をくるくる回して、世界遺産を探検しよう。日本の二十七件、世界の千二百七十三件。マチュピチュ。"
    v=args.voice or c["voice"]; specs={}
    candidates=list(dict.fromkeys(["nemo:女性1","nemo:女性2","nemo:女性6","voicevox:東北ずん子",v]))
    for candidate in candidates:
        try:
            if candidate.startswith("azure:") and not args.allow_paid_azure:continue
            spec=voice_spec(candidate);specs[candidate]=spec
            p=samples/(candidate.replace(":","_")+".wav");d=synth(spec,text,p,args.allow_paid_azure)
            report["samples"][candidate]={"seconds":d,"style":spec[3],"sha256":hashlib.sha256(p.read_bytes()).hexdigest()}
        except Exception as e:report["errors"].append(candidate+": "+str(e))
    write(out/"quality.json",json.dumps(report,ensure_ascii=False,indent=2))
    if args.samples_only:return
    scenes=c["scenes"];seconds=[s["seconds"] for s in scenes];voicepaths=[]
    if v in specs:
        try:
            for i,s in enumerate(scenes):
                p=tmp/("voice%02d.wav"%i);length=synth(specs[v],s["spoken"],p,args.allow_paid_azure);voicepaths.append(p);seconds[i]=max(seconds[i],math.ceil((length+.5)*30)/30)
            if sum(seconds)>c["max_seconds"]:raise RuntimeError("narration exceeds max duration; shorten script, do not accelerate")
        except Exception as e:report["errors"].append(str(e));voicepaths=[];seconds=[s["seconds"] for s in scenes]
    total=sum(seconds)
    if not 30<=total<=40:raise RuntimeError("duration outside 30–40 s")
    offset=0;srt=[];audio=np.zeros(round(total*48000),dtype=np.float32)
    for i,(s,sec) in enumerate(zip(scenes,seconds)):
        start=offset+.18;end=offset+sec-.15
        if voicepaths:
            with wave.open(str(voicepaths[i]),"rb") as w:arr=np.frombuffer(w.readframes(w.getnframes()),dtype="<i2").astype(np.float32)/32768
            pos=round(start*48000);audio[pos:pos+len(arr)]=arr;end=start+len(arr)/48000
        srt.extend([str(i+1),ts(start)+" --> "+ts(end),s["spoken"],""])
        offset+=sec
    write(out/"字幕.srt","\n".join(srt))
    if voicepaths:wav(out/"ナレーション.wav",audio)
    music(tmp/"music.wav",total)
    credit="地図：Natural Earth（パブリックドメイン）\nデータ：Wikidata（CC0）\nアプリ・説明：まなびたね\nMapLibre GL JS（BSD-3-Clause）\nBGM：本制作のオリジナル合成音楽（外部素材不使用）\n"
    if voicepaths:credit+=("音声：VOICEVOX Nemo" if v.startswith("nemo:") else "音声：VOICEVOX:東北ずん子" if v.startswith("voicevox:") else "音声：Microsoft Azure Speech（有料層利用）")+"\n"
    write(out/"credits.txt",credit)
    post="🌏 地球儀をくるくる回して、世界遺産を探検！\n日本と世界の遺産を、ふりがな付きで学べます。\n距離や昼夜、太陽の高さも調べられる、先生が作った無料学習アプリ。\n"+c["url"]+"\n#まなびたね #世界遺産 #小学校 #家庭学習\n"
    write(out/"Threads投稿文.md",post+"\n"+credit);write(out/"YouTubeタイトル・説明文.md","# 地球儀ひとつで世界探検！世界遺産ちきゅうぎ｜まなびたね #Shorts\n\n"+post+"\n"+credit)
    try:
        clips=asyncio.run(capture(c,scenes,out,tmp,seconds))
        manifest=tmp/"clips.txt";write(manifest,"\n".join("file '"+p.as_posix()+"'" for p in clips))
        silent=tmp/"silent.mp4";run("ffmpeg","-v","error","-y","-f","concat","-safe","0","-i",manifest,"-c","copy",silent)
        bgm=out/(c["app"]+"_BGMのみ.mp4");run("ffmpeg","-v","error","-y","-i",silent,"-i",tmp/"music.wav","-map","0:v","-map","1:a","-c:v","copy","-af","loudnorm=I=-22:TP=-2:LRA=7","-c:a","aac","-b:a","192k","-t",str(total),"-movflags","+faststart",bgm)
        if voicepaths:
            video=out/(c["app"]+"_紹介ショート確認用.mp4")
            run("ffmpeg","-v","error","-y","-i",silent,"-i",out/"ナレーション.wav","-i",tmp/"music.wav","-filter_complex","[1:a]aformat=channel_layouts=stereo[n];[2:a]volume=0.28[b];[n][b]amix=inputs=2:normalize=0,alimiter=limit=0.85[a]","-map","0:v","-map","[a]","-c:v","copy","-c:a","aac","-b:a","192k","-t",str(total),"-movflags","+faststart",video)
        # Real captured scene as thumbnail, same brand style.
        im=Image.new("RGB",(1080,1920),c["background"]);d=ImageDraw.Draw(im)
        shot=Image.open(out/"still_02.jpg");shot.thumbnail((820,1260));im.paste(shot,(80,350))
        d.text((80,120),"世界遺産ちきゅうぎ",font=font(70),fill="white");d.text((80,230),"地球儀ひとつで世界探検！",font=font(44),fill=c["accent"])
        im.save(out/"YouTube用サムネイル.png")
        report["actual_site_capture"]=True;report["seconds"]=total;report["voice_selected_provisional"]=v if voicepaths else None
        for p in out.glob("*.mp4"):
            q=probe(p);streams=q["streams"];vs=next(s for s in streams if s["codec_type"]=="video");au=next(s for s in streams if s["codec_type"]=="audio")
            assert (vs["width"],vs["height"],vs["codec_name"],au["codec_name"])==(1080,1920,"h264","aac")
            assert vs["r_frame_rate"]=="30/1" and 30<=float(q["format"]["duration"])<=40.1
            report[p.name]={"width":vs["width"],"height":vs["height"],"fps":vs["r_frame_rate"],"duration":q["format"]["duration"],"audio":au["codec_name"]}
            run("ffmpeg","-v","error","-i",p,"-f","null","-")
    except Exception as e:
        report["errors"].append(str(e));raise
    finally:write(out/"quality.json",json.dumps(report,ensure_ascii=False,indent=2))
if __name__=="__main__":main()
