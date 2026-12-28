# Loop volumes, adding notes and piano loops; recording a guitar or microphone; sheet music and tabs written from playing.
from common import *
import subprocess,time,re,wave,struct,math,tempfile
MIDI=re.search(r'MIDI="""(.*?)"""',open('gear.py',encoding='utf8').read(),re.S)[1]
srv=subprocess.Popen([sys.executable,os.path.join(HERE,'server.py'),'8421',ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
from playwright.sync_api import sync_playwright
def ck(n,ok,x=''): print('PASS' if ok else 'FAIL',n,x if not ok else '')
# A pretend guitar: a plucked note every half second, used as the microphone
SR=48000;W=os.path.join(tempfile.gettempdir(),'ms-guitar.wav');NOTES=[40,45,50,55,59,64,62,60]
pcm=[0.0]*(SR*4)
for k,m in enumerate(NOTES):
 f=440*2**((m-69)/12)
 for i in range(int(SR*.48)): t=i/SR;pcm[k*SR//2+i]=.35*math.exp(-t*4)*min(1,t*400)*sum(math.sin(2*math.pi*f*h*t)/h for h in(1,2,3,4))
w=wave.open(W,'wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes(b''.join(struct.pack('<h',int(max(-1,min(1,v))*32000)) for v in pcm));w.close()
try:
 with sync_playwright() as p:
  b=p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--use-file-for-fake-audio-capture='+W]);c=b.new_context(viewport={'width':1180,'height':900},reduced_motion='reduce',service_workers='block',permissions=['microphone','camera']);c.add_init_script(MIDI);g=c.new_page();g.set_default_timeout(8000);g.on('pageerror',lambda e:print('ERR',str(e)[:300],(e.stack or '')[:300]) if 'sandboxed' not in str(e) else None);g.goto('http://localhost:8421/');g.wait_for_timeout(1200);samples(g);E=g.evaluate
  E("fm.add('Digital Piano')");E("sec='p';go('gear')");g.wait_for_timeout(200);g.click('#gm1');g.wait_for_timeout(1500)
  E("""()=>{window.K=(n,v)=>fm.play('Digital Piano',v?0x90:0x80,n,v||0);window.wait=ms=>new Promise(r=>setTimeout(r,ms));window.till=async f=>{while(!f())await wait(2)}}""")
  # ---- loops
  r=E("""async()=>{Loops.press(0,true);await wait(60);Loops.press(0,false);K(60,90);await wait(400);K(60,0);await wait(100);K(64,90);await wait(150);K(64,0);await wait(850);Loops.press(0,true);Loops.press(0,false);await wait(200);return JSON.parse(JSON.stringify(Loops.list[0]))}""")
  L=r['ev'];ck('piano into a loop, with how long each key was held',len(L)==2 and L[0][1]=='n' and L[0][5]>L[1][5]*1.8,r)
  r=E("""async()=>{Loops.volume(0,.25);await wait(120);return [Loops.vol(0),$('lvo').querySelector('input').value]}""");ck('volume for one loop',r[0]==.25 and r[1]=='25',r)
  r=E("""async()=>{Loops.press(0,true);await wait(400);K(67,80);await wait(150);K(67,0);await wait(100);const n=Loops.adding;Loops.press(0,false);await wait(80);return [!!n,Loops.adding,Loops.list[0].ev.length,Loops.list[0].on,Loops.list[0].vol]}""");ck('hold a loop and play to add notes',r==[True,None,3,True,.25],r)
  r=E("""async()=>{$('lad').click();Loops.press(0,true);Loops.press(0,false);await wait(50);K(72,80);await wait(100);K(72,0);$('lad').click();await wait(60);const n=Loops.list[0].ev.length;Loops.undo();return [n,Loops.list[0].ev.length]}""");ck('Add Notes button, and undo',r==[4,3],r)
  r=E("""async()=>{Loops.all(false);Loops.press(0,true);await wait(750);const s=Loops.state(0);Loops.press(0,false);await wait(50);return [s,!!Loops.list[0]]}""");ck('hold and let go clears',r==['drop',False],r)
  r=E("""async()=>{await Loops.source('mic');Loops.press(1,true);Loops.press(1,false);await till(()=>Loops.rec);await wait(2000);Loops.press(1,true);Loops.press(1,false);await wait(900);const l=Loops.list[1],d=l.buf.getChannelData(0);let p=0;for(const v of d)p=Math.max(p,Math.abs(v));let i=0;while(Math.abs(d[i])<p*.2)i++;const kept=await Store.blob(l.clip.id);return {secs:d.length/l.buf.sampleRate,beats:l.len*60/bpm,peak:p,first:i/l.buf.sampleRate,on:l.on,kept:kept.size,live:Rec.live}}""")
  ck('guitar into a loop',1.6<r['secs']<2.6 and abs(r['secs']-r['beats'])<.05 and r['peak']>.1 and r['on'] and r['kept']>1e5,r);ck('  it starts right on the first note',r['first']<.06,r)
  E("Loops.source('pads');Loops.wipe()");g.wait_for_timeout(150);ck('input closes when it is not used',not E("Rec.live"))
  # ---- piano to sheet music
  r=E("""()=>{const J=[.03,-.04,.02,0,-.03],N=[];const add=(m,b,d)=>N.push({m,v:80,b:b+J[N.length%5],e:b+d*.9});[60,62,64,65].forEach((m,i)=>add(m,i,1));[67,65,64,62].forEach((m,i)=>add(m,4+i/2,.5));add(64,6,3);add(60,9,1);[48,43].forEach((m,i)=>{add(m,i*4,4);add(m+7,i*4,4)});return Notate.pianoTex(N,{bpm:100,bar:4,g:'8'})}""")
  ck('hands, key and rhythm',r['key']=='c' and r['bars']==3 and 'c4.4 d4.4 e4.4 f4.4' in r['tex'] and 'g4.8 f4.8 e4.8 d4.8' in r['tex'] and '(c3 g3).1' in r['tex'],r)
  ck('a note over the bar line is tied','{t}' in r['tex'],r['tex'])
  r=E("""()=>{const N=[];[0,1/3,2/3,1,1.5,2].forEach((b,i)=>N.push({m:67+[0,2,4,6,7,4][i],v:80,b,e:b+.3}));return Notate.pianoTex(N,{bpm:90,bar:4,g:'tri'})}""");ck('triplets','tu 3' in r['tex'],r['tex'])
  tx=r['tex']
  E("go('gear')");g.click('#gvs [data-v=rec]');E("setBpm(120)")
  n0=E("Store.songs().length");E("""async()=>{$('ntg').click();await till(()=>Notate.on);const o=Notate.on;for(const [m,b,d] of [[60,0,1],[64,1,1],[67,2,1],[72,3,1],[71,4,2],[67,6,2]]){await till(()=>o.c.now()>=b);K(m,80);await till(()=>o.c.now()>=b+d*.85);K(m,0)}await wait(200);$('ntg').click()}""");g.wait_for_timeout(2500)
  DR=lambda:{'svg':g.locator('.at-surface svg').count(),'txt':g.inner_text('body')[:600]}
  r=E("({n:Store.songs().length,t:cur?.tex||'',k:cur?.kind})");ck('played to the click, written and opened',r['n']==n0+1 and 'c4.4 e4.4 g4.4 c5.4' in r['t'] and 'b4.2 g4.2' in r['t'],r);r=DR();ck('  it draws as sheet music',r['svg']>0,r);g.screenshot(path='shots/rec1.png');g.click('#bk')
  for k,t in enumerate((tx,E("""()=>{const N=[];[0,1,2,3,3.5,4.5,6].forEach((b,i)=>N.push({m:[49,54,58,61,66,70,73][i],v:80,b,e:b+1.4},{m:78-i,v:70,b:b+.25,e:b+.6}));return Notate.pianoTex(N,{bpm:90,bar:3,g:'16'}).tex}"""))):
   E("t=>{const id=uid();Store.save({id,kind:'score',sec:'p',added:Date.now(),title:'x',artist:'',tempo:90,tex:t});openSong(id)}",t);g.wait_for_timeout(2200);r=DR();ck('harder rhythms still draw',r['svg']>0 and not re.search('error|couldn’t|can’t',r['txt'],re.I),[r,t]);g.screenshot(path=f'shots/rec2{k}.png');g.click('#bk')
  # ---- guitar to tab
  r=E("""async()=>{const x=new Float32Array(48000*5),M=[40,45,50,55,59,64,62,60];M.forEach((m,k)=>{const f=440*2**((m-69)/12);for(let i=0;i<23000;i++){const t=i/48000;x[k*24000+4800+i]=.35*Math.exp(-t*4)*Math.min(1,t*400)*[1,2,3,4].reduce((a,h)=>a+Math.sin(2*Math.PI*f*h*t)/h,0)}});const N=await Notate.listen(x,48000);return {m:N.map(n=>n.m),off:N.map((n,i)=>Math.round((n.t-.1-i*.5)*1000))}}""")
  ck('hears each guitar note',r['m']==NOTES,r);ck('  within 25 ms',all(abs(o)<25 for o in r['off']),r)
  r=E("""()=>{const d=Notate.guitarTab([40,45,50,55,59,64,62,60].map((m,i)=>({m,b:i+(i%2?.05:0)})),{bpm:120,bar:4});return d.bars.map(b=>Object.entries(b.n).map(([t,v])=>t+':'+Object.entries(v.f).map(([s,f])=>s+'/'+f.f)).join(' '))}""");ck('open strings where they fit',r[0]=='0:6/0 12:5/0 24:4/0 36:3/0',r)
  E("sec='g';go('gear')");g.click('#gvs [data-v=rec]');n0=E("Store.songs().length");E("setBpm(120)");g.click('#ntg');g.wait_for_timeout(6500);g.click('#ntg');g.wait_for_timeout(3000);r=E("({n:Store.songs().length,notes:cur?.tab?.bars.flatMap(b=>Object.values(b.n)).length,live:Rec.live})");ck('guitar played in becomes a tab',r['n']==n0+1 and 5<=(r['notes'] or 0)<=14 and not r['live'],r);g.screenshot(path='shots/rec3.png');g.click('#bk')
  # ---- recordings
  sid=E("Store.songs().find(s=>s.title==='Amazing Grace').id");E("i=>openSong(i)",sid);g.click('#mor');g.click('#m12');g.click('#tk1');g.wait_for_timeout(2300);ck('song stays on screen while recording',E("!$('dlg').open&&!!cur&&!!$('tkb')"));g.click('#tks');g.wait_for_timeout(700)
  T=E("Takes.all()");ck('a take is saved with the song',len(T)==1 and T[0]['song']==sid and 1.6<T[0]['len']<2.6 and not E("Rec.live"),T);ck('  and the list opens',E("$('dlg').open") and g.locator('.tkr').count()==1)
  g.click('#tk1');g.wait_for_timeout(500);ck('the first take plays along',E("Takes.going?.src.length")==1);g.wait_for_timeout(1200);g.click('#tks');g.wait_for_timeout(700)
  g.click('#tk2');g.wait_for_timeout(2300);g.click('#tks');g.wait_for_timeout(1200);T=E("Takes.all()");ck('a video take',len(T)==3 and T[2]['kind']=='video' and T[2]['len']>1.4,T);g.screenshot(path='shots/rec4.png')
  r=E("""async()=>{const L=Takes.all().filter(t=>t.kind==='pcm'),b=await Takes.mix(L),d=b.getChannelData(0);let p=0;for(const v of d)p=Math.max(p,Math.abs(v));return [b.duration,p,Takes.wav(b).size]}""");ck('mixed to one sound file',r[0]>1.2 and .1<r[1]<=.99 and r[2]>2e5,r)
  g.click('#tkp');g.wait_for_timeout(700);ck('they play together',E("[Takes.going.src.length>=2,$('tkv').children.length]")==[True,1]);g.click('#tkp')
  with g.expect_download(timeout=20000) as D: g.click('#tkx')
  f=D.value.suggested_filename;ck('video and takes save as one file',f.endswith(('.webm','.mp4')) and os.path.getsize(D.value.path())>2e4,f)
  g.locator('.tkr [data-a=more]').first.click();g.click('.tkm [data-n="10"]');ck('nudge a take',abs(E("Takes.all()[0].off")-.01)<1e-6);g.click('.tkm [data-d]');ck('delete a take',E("Takes.all().length")==2);E("document.querySelector('#toast button').click()");ck('  and undo',E("Takes.all().length")==3);g.click('#ex')
  # ---- boost for a quiet input
  g.click('#mor');g.click('#m12');g.click('#tk6');g.wait_for_selector('.rb2');g.wait_for_timeout(900);E("window.pk=async()=>{let p=0;for(let i=0;i<40;i++){p=Math.max(p,Rec.level);await wait(30)}return p}");E("Rec.setBoost(0)");p0=E("pk()");[g.click('.rb2') for _ in range(2)];g.wait_for_timeout(500);p1=E("pk()");ck('boost makes it louder',g.inner_text('.rbv')=='6 dB' and p1>p0*1.3 and p1<=1,[p0,p1])
  g.click('.rba');g.wait_for_timeout(5600);r=E("[Rec.boost,document.querySelector('.rba').textContent]");p2=E("pk()");ck('  or sets itself',r[1]=='Set It for Me' and .35<p2<.95,[r,p2]);g.screenshot(path='shots/rec5.png');E("Rec.setBoost(12)")
  g.click('#tk2');g.wait_for_timeout(1800);g.click('#tks');g.wait_for_timeout(1200);T=E("Takes.all()");ck('  and a video take uses it too',len(T)==4 and T[3]['kind']=='video',T);r=E("async()=>{const b=await Snd.audio().decodeAudioData(await (await Store.blob(Takes.all()[3].id)).arrayBuffer());let p=0;for(const v of b.getChannelData(0))p=Math.max(p,Math.abs(v));return p}");ck('  with sound in it',r>.3,r)
  ck('the amp has a clear name',E("[Rec.called('Internal AUX Jack (Mustang LT 50)'),Rec.called('Internal AUX Jack (Mustang LT 50) (1ed8:0036)'),Rec.called('Microphone (Realtek(R) Audio)')]")==['Guitar Amp (Mustang LT 50)','Guitar Amp (Mustang LT 50)','Microphone (Realtek(R) Audio)'])
  r=E("""async()=>{const m=navigator.mediaDevices,g0=m.getUserMedia.bind(m),e0=m.enumerateDevices.bind(m),ids=[];localStorage.removeItem('ms.mic');m.enumerateDevices=async()=>[{kind:'audioinput',deviceId:'default',label:'Default - Mic'},{kind:'audioinput',deviceId:'AMP',label:'Internal AUX Jack (Mustang LT 50)'}];m.getUserMedia=c=>{ids.push(c.audio.deviceId?.exact||'');const a={...c.audio};delete a.deviceId;return g0({audio:a})};await Rec.open('t');const o=[ids,ls.get('mic','')];Rec.close('t');m.getUserMedia=g0;m.enumerateDevices=e0;ls.set('mic','');return o}""");ck('a plugged-in amp is picked when nothing was chosen',r==[['','AMP'],'AMP'],r)
finally: srv.terminate()
