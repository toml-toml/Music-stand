# The out-of-tune note: made-up guitars strum chords in and out of tune, and the pretend amp plays them into a song.
from common import *
import subprocess,time
from playwright.sync_api import sync_playwright
srv=subprocess.Popen([sys.executable,os.path.join(HERE,'server.py'),'8451',ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
def ck(n,ok,x=''): print('PASS' if ok else 'FAIL',n,x if not ok else '')
# strum(o): 40 seconds of G C D Em, one strum a second. off: cents for each string. all: cents for every string. drive, chorus, bend: how the sound is treated
SYN="""()=>{window.strum=o=>{const R=48000,C=[[3,2,0,0,0,3],[-1,3,2,0,1,0],[-1,-1,0,2,3,2],[0,2,2,0,0,0]],T=o.tune||[40,45,50,55,59,64],secs=o.secs||40,out=new Float32Array(R*secs);let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
for(let b=0;b<secs;b++){const c=o.notes?null:C[(b>>2)%4],L=o.notes?[[o.notes[b%o.notes.length],0]]:c.map((f,s)=>f<0?null:[T[s]+f,s]).filter(Boolean);
for(const [m,s] of L){const cents=(o.all||0)+(o.off?.[s]||0)+(rnd()-.5)*4,f=440*2**((m-69)/12+cents/1200),st=Math.floor((b+s*.02)*R),n=Math.min(R*1.1,out.length-st);const P=[1,2,3,4,5,6].map(h=>rnd()*6.28);let ph=0;for(let i=0;i<n;i++){const t=i/R,bend=o.bend?2**(Math.sin(t*2.2)*.09/1.2*1):1;ph+=2*Math.PI*f*bend/R;let v=0;for(let h=1;h<7;h++)v+=Math.sin(ph*h*(1+.00004*h*h)+P[h-1])*[.7,1,.6,.35,.2,.12][h-1]*Math.exp(-t*(1+h*.5));out[st+i]+=v*.05*Math.min(1,t*300)}}}
if(o.chorus){const d=out.slice();for(let i=2000;i<out.length;i++){const q=i-700-150*Math.sin(2*Math.PI*.7*i/R),a=Math.floor(q),z=q-a;out[i]=.6*d[i]+.4*(d[a]*(1-z)+d[a+1]*z)}}
if(o.drive)for(let i=0;i<out.length;i++)out[i]=Math.tanh(out[i]*o.drive)*.2;for(let i=0;i<out.length;i++)out[i]=out[i]*(o.g||.2)+(rnd()-.5)*.0003;return out};
window.hears=(o,lim)=>{const E=InTune.ear(48000),x=strum(o);let at=0;for(let i=0;i<x.length;i+=1024){E.feed(x.subarray(i,i+1024));const v=E.verdict(lim);if(v)return [v,Math.round(i/48000),E.notes]}return ['',0,E.notes]}}"""
FAKE="""()=>{InTune.stop();navigator.permissions.query=async()=>({state:window.perm||'granted'});Rec.inputs=async()=>({L:[{id:'mic',name:'Microphone'},...(window.noamp?[]:[{id:'usb',name:'Guitar Amp (Mustang LT 50)'}])],usual:'mic'});window.lines=0;window.opt=null;
window.sound=strum({all:-30});let n=0;Rec.line=async o=>{lines++;opt=o;const L={rate:48000,tape:[],end(){clearInterval(t);lines--}};const t=setInterval(()=>{for(let k=0;k<30;k++){const c=new Int16Array(1024);for(let i=0;i<1024;i++)c[i]=sound[n++%sound.length]*32767;L.tape.push(c)}},30);return L};
window.tuned=null;Snd.listen=async(cb,id)=>{tuned=id}}"""
try:
 with sync_playwright() as p:
  b=p.chromium.launch();c=b.new_context(viewport={'width':1280,'height':860},reduced_motion='reduce',service_workers='block');c.add_init_script("if(window===top&&!navigator.hid)Object.defineProperty(navigator,'hid',{value:{getDevices:async()=>[],addEventListener(){}},configurable:true})");g=c.new_page();g.set_default_timeout(8000);g.on('pageerror',lambda e:print('ERR',str(e)[:300]));E=g.evaluate
  g.goto('http://localhost:8451/');g.wait_for_timeout(1500);samples(g);E(SYN);h=lambda o,lim=15:E("([o,l])=>hears(o,l)",[o,lim])
  for n,o in (('in tune',{}),('in tune, very quiet',{'g':.04}),('a touch off, 8 cents',{'all':-8}),('one string 8 off',{'off':[0,0,0,8,0,0]}),('drop D',{'tune':[38,45,50,55,59,64]}),('half step down',{'tune':[39,44,49,54,58,63]}),('open G',{'tune':[38,43,50,55,59,62]}),('heavy drive',{'drive':12}),('light drive',{'drive':4}),('bends and vibrato',{'bend':1,'notes':[57,60,62,64]})):
   r=h(o);ck('quiet when '+n,r[0]=='',r)
  r=h({'chorus':1},24);ck('quiet through chorus',r[0]=='',r)
  for n,o,w in (('all 25 flat',{'all':-25},['flat']),('all 25 sharp',{'all':25},['sharp']),('all 30 flat, quiet',{'all':-30,'g':.04},['flat']),('all 30 flat, driven',{'all':-30,'drive':4},['flat']),('G string 30 flat',{'off':[0,0,0,-30,0,0]},['string']),('low E 30 sharp',{'off':[30,0,0,0,0,0]},['string']),('single notes 25 flat',{'all':-25,'notes':[45,50,55,52]},['flat'])):
   r=h(o);ck('says so: '+n,r[0] in w,r);print('   after',r[1],'seconds')
  r=h({'all':-35,'chorus':1},24);ck('says so through chorus',r[0]!='',r)
  # in the app
  sid=E("(()=>{const s=Store.songs().find(s=>s.kind==='chords'&&Store.secOf(s)==='g');return s.id})()");E(FAKE)
  E("perm='prompt'");E('i=>openSong(i)',sid);g.wait_for_timeout(300);ck('never makes the browser ask',E('lines')==0);E("go('home');perm='granted';noamp=1");E('i=>openSong(i)',sid);g.wait_for_timeout(300);ck('never uses the microphone',E('lines')==0);E("go('home');noamp=0")
  E('i=>openSong(i)',sid);g.wait_for_selector('#tnote',timeout=20000);g.screenshot(path='shots/tn.png');ck('the note',g.inner_text('#tnote span')=='Your guitar sounds flat',g.inner_text('#tnote'));ck('heard through the amp, without cutting others off',E('[opt.id,opt.soft]')==['usb',True]);ck('stops listening once it has said so',E('lines')==0)
  g.click('#tn1');g.wait_for_timeout(300);ck('Tune Up opens the tuner on the amp',g.screenshot(path='shots/tn1.png') and g.inner_text('#mic')=='Stop' and E('tuned')=='usb' and not g.query_selector('#tnote'),E('tuned'))
  E('i=>openSong(i)',sid);g.wait_for_selector('#tnote',timeout=20000);k=g.locator('#tnote').bounding_box();g.mouse.move(k['x']+20,k['y']+20);g.mouse.down();g.mouse.move(k['x']+140,k['y']+20,steps=6);g.mouse.up();g.wait_for_timeout(200);ck('swiping it away works',not g.query_selector('#tnote'));E("go('home')");E('i=>openSong(i)',sid);g.wait_for_timeout(2500);ck('and it stays quiet after',not g.query_selector('#tnote') and E('lines')==0)
  E("go('home')");g.click('#a5');g.click('#s12');g.wait_for_timeout(200);ck('off switch',E("ls.get('intune')")==False);g.click('#s12') if g.is_visible('#s12') else E('InTune.set(true)');g.wait_for_timeout(200);E('unpop()');E("sound=strum({})");E('i=>openSong(i)',sid);g.wait_for_timeout(2500);ck('an in-tune guitar hears nothing',E('lines')==1 and not g.query_selector('#tnote'));E("go('home')");ck('leaving the song lets go',E('lines')==0)
  g.set_viewport_size({'width':393,'height':852});E("sound=strum({all:30})");E('i=>openSong(i)',sid);g.wait_for_selector('#tnote',timeout=20000);g.screenshot(path='shots/tn2.png');k=g.locator('#tnote').bounding_box();ck('fits a phone',k['x']>=0 and k['x']+k['width']<=393,k)
finally: srv.terminate()
