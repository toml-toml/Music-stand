# Rehearsals of plugging in real gear: the amp on a computer, and an original Launchpad Pro on an iPad in MIDIWeb (no service worker, no WebHID). Follows Gear Check from start to finish.
from common import *
import subprocess,time,re
MIDI=re.search(r'MIDI="""(.*?)"""',open('gear.py',encoding='utf8').read(),re.S)[1];SIM=re.search(r'SIM="""(.*?)"""',open('launchpad.py',encoding='utf8').read(),re.S)[1]
srv=subprocess.Popen([sys.executable,os.path.join(HERE,'server.py'),'8423',ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
from playwright.sync_api import sync_playwright
def ck(n,ok,x=''): print('PASS' if ok else 'FAIL',n,x if not ok else '')
IPAD='Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148'
ROW="n=>{const r=[...document.querySelectorAll('#ckb .ckr')].find(x=>x.querySelector('b').textContent===n);return r?[r.querySelector('i').className,r.querySelector('.sm').textContent]:null}"
try:
 with sync_playwright() as p:
  b=p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'])
  def page(**k):
   c=b.new_context(reduced_motion='reduce',permissions=['clipboard-read','clipboard-write','microphone'],**k);c.add_init_script(MIDI);return c
  err=lambda e:print('ERR',str(e)[:300],(e.stack or '')[:300]) if 'sandboxed' not in str(e) else None
  # ---- the amp, on the computer
  c=page(viewport={'width':1280,'height':860},service_workers='block');g=c.new_page();g.set_default_timeout(8000);g.on('pageerror',err);g.goto('http://localhost:8423/');g.wait_for_timeout(1200);E=g.evaluate;E("sec='g';go('gear')")
  E("Amp.connect(true)");g.wait_for_function("Amp.on",timeout=20000);E("""()=>{const d=window.keep=Amp.dev;Amp.stop();d.productName='Mustang LT 50';d.vendorId=0x1ed8;d.productId=0x46;d.opened=false;d.open=async()=>{d.opened=true};d.collections=[{usagePage:0xff00,usage:1,inputReports:[{}],outputReports:[{reportId:0}]}]}""")
  g.click('#gck');g.wait_for_timeout(400);ck('before it is plugged in',E(ROW,'Amp')[0]=='do',E(ROW,'Amp'));g.click('#ckb [data-b=amp]');g.wait_for_timeout(600);ck('nothing picked: says so and can try again',g.locator('#ckb [data-b=amp]').count()==1,E(ROW,'Amp'))
  E("window.fakeAmp=keep");g.click('#ckb [data-b=amp]');g.wait_for_function("Amp.on",timeout=20000);g.wait_for_timeout(500);ck('amp connected, presets read',E(ROW,'Amp')[0]=='ok' and '60 presets' in E(ROW,'Amp')[1],E(ROW,'Amp'))
  E("navigator.hid.ondisconnect({device:Amp.dev})");g.wait_for_timeout(500);ck('unplugged',E(ROW,'Amp')[0]=='do' and 'unplugged' in E("Amp.note"),E(ROW,'Amp'))
  E("fakeAmp=null;hidf=null;keep.opened=false;navigator.hid.getDevices=async()=>[keep]");g.click('#ckb [data-b=amp]');g.wait_for_function("Amp.on",timeout=20000);ck('plugged back in: no picking from the list',E("hidf") is None);g.wait_for_timeout(400)
  g.click('#ckb [data-b=mic]');g.wait_for_timeout(1800);ck('guitar input is heard',E(ROW,'Guitar or Mic')[0]=='ok',E(ROW,'Guitar or Mic'));g.click('#ckb [data-b=sound]');g.wait_for_timeout(500);ck('delay measured',E(ROW,'Sound')[0] in ('ok','do') and 'ms' in E(ROW,'Sound')[1],E(ROW,'Sound'))
  g.screenshot(path='shots/re1.png');g.click('#ckc');g.wait_for_timeout(200);t=E("navigator.clipboard.readText()");ck('Copy Results',all(s in t for s in ('gear check','Amp: OK','Amp log')),t);g.click('#ex');g.wait_for_timeout(200);ck('input closes with the page',not E("Rec.live"));c.close()
  # ---- the iPad: MIDIWeb with the original Pro
  c=page(viewport={'width':1180,'height':820},user_agent=IPAD,has_touch=True);c.add_init_script("delete Navigator.prototype.serviceWorker;Object.defineProperty(navigator,'hid',{value:undefined,configurable:true});Object.defineProperty(navigator,'maxTouchPoints',{value:5});Object.defineProperty(window,'AudioWorkletNode',{value:undefined})");got=[]
  g=c.new_page();g.set_default_timeout(8000);g.on('pageerror',err);g.on('requestfinished',lambda r:got.append(r.url.split('/')[-1]));g.goto('http://localhost:8423/');g.wait_for_timeout(1200);samples(g);E=g.evaluate;E("sec='g';go('gear')")
  g.click('#gck');g.wait_for_timeout(400);ck('iPad: amp is honest','computer' in E(ROW,'Amp')[1],E(ROW,'Amp'));g.click('#ckb [data-b=midi]');g.wait_for_timeout(700);ck('no Launchpad yet: suggests a powered hub','powered' in E(ROW,'Launchpad')[1],E(ROW,'Launchpad'))
  E(SIM+"(['Launchpad Pro','Launchpad Pro Standalone Port','Launchpad Pro MIDI'])");E("for(const k in fm.I){fm.acc.inputs.set(k,fm.I[k]);fm.acc.outputs.set(k,fm.O[k])}fm.acc.onstatechange()");g.wait_for_timeout(1400);ck('plugged in while open: found, in the right mode',E("[LPS.mode,LPS.lay]")==[1,3] and 'corner' in E(ROW,'Launchpad')[1],[E("[LPS.mode,LPS.lay]"),E(ROW,'Launchpad')])
  E("async()=>{for(const [r,c] of [[0,0],[0,7],[7,0],[7,7]]){pad(r,c);await new Promise(k=>setTimeout(k,60));pad(r,c,0)}}");g.wait_for_timeout(400);ck('four corners pass',E(ROW,'Launchpad')[0]=='ok',E(ROW,'Launchpad'))
  g.click('#ckb [data-b=lights]');g.wait_for_timeout(800);ck('light test lights every pad',E("Object.values(LPS.led).filter(v=>v.some(x=>x>8)).length")>=90,E("Object.values(LPS.led).filter(v=>v.some(x=>x>8)).length"));g.wait_for_timeout(3000);g.screenshot(path='shots/re2.png');g.click('#ex')
  g.click('#gvs [data-v=pads]');g.wait_for_timeout(300);CC="(n,v)=>fm.I['Launchpad Pro Standalone Port'].onmidimessage({data:new Uint8Array([176,n,v])})"
  r=E("""async CC=>{const cc=eval(CC),wait=ms=>new Promise(r=>setTimeout(r,ms));for(const n of [80,70]){cc(n,127);await wait(50);cc(n,0);pad(0,3);pad(0,3,0);await wait(700);cc(n,127);await wait(30);cc(n,0);await wait(200)}return Loops.list.slice(0,2).map(l=>!!l&&l.on)}""",CC);ck('two loops from the side buttons',r==[True,True],r)
  for _ in range(4):
   if E("Gear.G.lp")=='mix': break
   E(f"({CC})(98,127);({CC})(98,0)");g.wait_for_timeout(200)
  E("pad(3,0);pad(3,0,0)");g.wait_for_timeout(300);v=E("[Gear.G.lp,Loops.vol(0),Loops.vol(1)]");ck('loop volumes on the pads',v[0]=='mix' and v[1]<1 and v[2]==1,v);g.screenshot(path='shots/re3.png')
  g.wait_for_timeout(6000);ck('everything is loaded for when the internet drops',all(f in got for f in ('samples.js','kit.js','alphatab.js','pdf.js')),got[-12:]);c.set_offline(True);E("openSong('st-ode')");g.wait_for_timeout(2200);ck('sheet music opens with no connection',g.locator('.at-surface svg').count()>0);g.click('#bk');c.set_offline(False)
finally: srv.terminate()
