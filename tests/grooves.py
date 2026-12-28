# The extra beats, kits, fills, background sounds and waltz time.
from common import *
import subprocess,time,re
from playwright.sync_api import sync_playwright
M=open('gear.py',encoding='utf8').read();MIDI=re.search(r'MIDI="""(.*?)"""',M,re.S).group(1)
srv=subprocess.Popen([sys.executable,os.path.join(HERE,'server.py'),'8331',ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
def ck(n,ok,x=''): print(('ok   ' if ok else 'FAIL ')+n,'' if ok else x,flush=True)
def mk(b,w,h,**k):
  c=b.new_context(viewport={'width':w,'height':h},service_workers='block',**k);c.add_init_script(MIDI);g=c.new_page();g.set_default_timeout(8000);g.on('pageerror',lambda e:print('ERR',str(e)[:300],(e.stack or '')[:400]));g.goto('http://localhost:8331/');g.wait_for_timeout(1500);g.click('#tbs [data-v=gear]');g.click('#gvs [data-v=pads]');g.wait_for_timeout(300);return g
try:
 with sync_playwright() as p:
  b=p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required']);g=mk(b,1280,1000);E=g.evaluate
  g.click('#gpad [data-r="0"][data-c="3"]');g.wait_for_timeout(1500)
  r=E("""()=>{const ids=Groove.LIB.map(x=>x.id),bad=[];for(const x of Groove.LIB){if(!Groove.FEEL[x.feel]||!Groove.KITS[x.kit])bad.push(x.id);for(const v of Object.values(x.h))for(const s of [].concat(v))if(s.length!==x.q||/[^xXmog.]/.test(s))bad.push(x.id+' '+s)}return [new Set(ids).size===ids.length,bad]}""");ck('every beat is written right',r==[True,[]],r)
  ck('menu groups',E("[...document.querySelectorAll('#dbn optgroup')].map(x=>x.label)")==['Your Beats','Presets','Boom Bap','Folk','Chill'],E("[...document.querySelectorAll('#dbn optgroup')].map(x=>x.label)"))
  pick=lambda t:g.select_option('#dbn',label=t)
  pick('Head Nod');r=E("[Drums.n,Drums.beats[Drums.n].name,Drums.beats[Drums.n].kit,bpm,Drums.beats.length]");ck('picking one adds it at the end',r==[8,'Head Nod',2,88,9],r)
  pick('Folk Waltz');pick('Head Nod');r=E("[Drums.n,Drums.beats.length]");ck('picking it again adds nothing',r==[8,10],r)
  # kits: every sound exists, is finite, starts at once and is about as loud as the studio kit
  for k in (2,3,4,5):
    g.select_option('#dki',str(k));g.wait_for_timeout(1500)
  E("""()=>{window.H=[];const o=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(t,f){H.push([t,this.buffer,f||0,this.loop]);return o.apply(this,arguments)}}""")
  for k in (2,3,4,5):
    g.select_option('#dki',str(k));r=E("""()=>['kick','snare','clap','rim','closed','open','shaker','tamb','high','mid','low','conga','ride','bell','crash','cowbell'].map(k=>{H.length=0;Drums.hit(k,110);const [t,b,f]=H[0],d=b.getChannelData(0),R=b.sampleRate;let p=0,bad=0,on=-1;for(const x of d){if(!Number.isFinite(x))bad++;p=Math.max(p,Math.abs(x))}for(let i=Math.floor(f*R);i<d.length;i++)if(Math.abs(d[i])>p*.05){on=i/R-f;break}return [k,+p.toFixed(2),bad,+on.toFixed(4)]})""")
    bad=[x for x in r if x[2] or not .1<x[1]<=1.6 or x[3]>(.12 if x[0]=='clap' and k==3 else .02)];ck(f'kit {k} sounds clean and on time',not bad,bad)
  E("Drums.undo()")
  # every preset plays
  r=[]
  for t in E("Groove.LIB.map(x=>x.name)"):
    pick(t);E('H.length=0');g.click('#dgo');g.wait_for_timeout(700);r+=[t] if E('H.length')<2 else [];g.click('#dgo')
  ck('every beat plays',not r,r)
  # waltz: three beats to a bar, and loops line up with it
  pick('Folk Waltz');g.wait_for_timeout(200);ck('waltz has 24 steps',E("document.querySelectorAll('.dln')[0].querySelectorAll('.dst').length")==24)
  g.screenshot(path='shots/gv1.png',full_page=True);E('setBpm(240);window.PS=new Set()');g.click('#dgo');E("(()=>{const f=()=>{PS.add(Drums.pos);if(Drums.going)requestAnimationFrame(f)};f()})()");g.wait_for_timeout(2600);r=E("""()=>{const o=Drums.origin,w=3*60/bpm;return [Drums.bar,Drums.going,Math.max(...PS)>24]}""");ck('it runs in three',r==[3,True,True],r)
  r=E("""()=>new Promise(ok=>{const a=Drums.origin;setTimeout(()=>{const x=(Drums.origin-a)/(3*60/bpm);ok(Math.abs(x-Math.round(x)))},1300)})""");ck('bars stay three beats long',r<.001,r)
  pick('Head Nod');g.wait_for_timeout(300);ck('changing to four while playing',E("[Drums.going,Drums.bar]")==[True,4]);g.click('#dgo')
  r=E("""()=>{const a=Drums.take([[0,'d','kick',100],[1,'d','snare',90],[2,'d','snare',80]],3,false),b=Drums.beats[Drums.n];return [a,b.q,b.h.kick.length,b.h.kick.flatMap((v,i)=>v?[i]:[]),b.h.snare.flatMap((v,i)=>v?[i]:[])]}""");ck('a three-beat loop becomes a waltz',r==['My Beat',12,24,[0,12],[4,8,16,20]],r)
  # start from, then undo, crossing between four and three
  g.select_option('#dbn','0');g.click('#dfr');g.click('#pop [data-s=cabin]');r1=E("[Drums.beats[0].q,Drums.beats[0].h.kick.length]");g.click('#dun');r2=E("[Drums.beats[0].q??0,Drums.beats[0].h.kick.length]");ck('Start From and Undo',r1==[12,24] and r2==[0,32],[r1,r2])
  # fills
  g.select_option('#dbn','0');g.select_option('#dfi','1');E("setBpm(240);Math.random=()=>0;H.length=0");g.click('#dgo');g.wait_for_timeout(5200);r=E("""()=>{const T=H.map(h=>h[0]).filter(x=>x>0),t0=Math.min(...T),d=60/240/4,B={};for(const t of T){const s=Math.round((t-t0)/d);B[s]=(B[s]||0)+1}return [B[57]||0,B[59]||0,B[9]||0]}""");ck('a fill in bar 4, not in bar 1',r[2]==0 and r[0]+r[1]>0,r);g.click('#dgo');g.select_option('#dfi','0')
  # background
  g.select_option('#dai','1');g.click('#dgo');g.wait_for_timeout(300);r=E("""()=>{const x=H.filter(h=>h[3]).pop();if(!x)return null;const d=x[1].getChannelData(0);let p=0,j=Math.abs(d[0]-d[d.length-1]);for(const v of d)p=Math.max(p,Math.abs(v));return [x[1].duration,p<1.2,j<.2,Groove.air.on]}""");g.click('#dgo');ck('vinyl plays with the beat',r==[8,True,True,True],r);ck('  and stops with it',not E('Groove.air.on'))
  for i in (2,3): g.select_option('#dai',str(i));g.click('#dgo');g.wait_for_timeout(200);ck(f'background {i}',E('Groove.air.on'));g.click('#dgo')
  g.select_option('#dai','0')
  # the metronome menu, and what is saved
  g.click('#metro');g.select_option('#mso',label='Slow Sunday');g.click('#mbtn');g.wait_for_timeout(500);r=E("[Drums.going,Drums.beats[+Drums.pick].name]");ck('metronome can play one',r==[True,'Slow Sunday'],r);g.click('#mbtn');E("unpop();Drums.pick=''")
  g.wait_for_timeout(800);n=E("Drums.beats.length");g.reload();g.wait_for_timeout(1500);r=E("[Drums.beats.length,Drums.beats[8].name,Drums.beats[8].pre]");ck('kept after a reload',r==[n,'Head Nod','nod'],r)
  g=mk(b,390,844,has_touch=True,color_scheme='dark');g.select_option('#dbn',label='Cabin Waltz');g.wait_for_timeout(300);ck('phone: one bar of 12, nothing sideways',g.evaluate("[document.querySelectorAll('.dln')[0].querySelectorAll('.dst').length,document.documentElement.scrollWidth-innerWidth]")==[12,0]);g.evaluate("document.querySelector('#dside').scrollIntoView()");g.wait_for_timeout(200);g.screenshot(path='shots/gv2.png');b.close()
finally: srv.terminate()
