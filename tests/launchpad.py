from common import *
import subprocess,time,re
MIDI=re.search(r'MIDI="""(.*?)"""',open('gear.py',encoding='utf8').read(),re.S)[1]
srv=subprocess.Popen([sys.executable,os.path.join(HERE,'server.py'),'8412',ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
from playwright.sync_api import sync_playwright
def ck(n,ok,x=''): print('PASS' if ok else 'FAIL',n,x if not ok else '')
# a pretend first-generation Pro: mode + layout, three connections, lights always numbered 11-88
SIM="""(names=>{names.forEach(n=>fm.add(n));const st=names[1],S=window.LPS={mode:0,lay:0,stub:false,led:{}};
 const rep=(...b)=>setTimeout(()=>fm.I[st].onmidimessage?.({data:new Uint8Array([240,0,32,41,2,16,...b,247])}),5);
 names.forEach((n,i)=>{const o=fm.O[n];const s=o.send.bind(o);o.send=(d,t)=>{s(d,t);d=[...d];if(d[0]!==240||d[5]!==16)return;if(S.stub)return;if(d[6]===0x21){S.mode=d[7];rep(0x2d,d[7])}else if(d[6]===0x2c&&S.mode===1&&i===1){S.lay=d[7];rep(0x2f,d[7])}else if(d[6]===11)for(let k=7;k<d.length-1;k+=4)S.led[d[k]]=d.slice(k+1,k+4)}});
 window.pad=(r,c,v=100)=>{const n=S.mode===1&&S.lay===3||S.mode===0&&!S.stub?11+r*10+c:S.lay===1?36+r*4+(c<4?c:28+c+0):36+r*5+c;fm.I[S.mode===0&&!S.stub?names[0]:st].onmidimessage?.({data:new Uint8Array([v?144:128,S.lay===1&&S.mode===1||S.stub&&S.lay===1?36+(c>3?32:0)+r*4+c%4:n,v])})}})"""
try:
 with sync_playwright() as p:
  b=p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
  for names in (['Launchpad Pro Live Port','Launchpad Pro Standalone Port','Launchpad Pro MIDI Port'],['Launchpad Pro','MIDIIN2 (Launchpad Pro)','MIDIIN3 (Launchpad Pro)']):
   for stub,lay in ((False,0),(True,1),(True,0)):
    c=b.new_context(viewport={'width':1180,'height':820},service_workers='block',permissions=['clipboard-read','clipboard-write']);c.add_init_script(MIDI);g=c.new_page();g.set_default_timeout(6000);g.on('pageerror',lambda e:print('ERR',str(e)[:300]) if 'sandboxed' not in str(e) else None);g.goto('http://localhost:8412/');g.wait_for_timeout(900);E=g.evaluate
    E(SIM+"("+str(names)+")");E("([s,l])=>{LPS.stub=s;LPS.lay=l;window.H=[];const o=Drums.press;Drums.press=(r,c,v,l)=>{H.push([r,c,v]);return o(r,c,v,l)}}",[stub,lay])
    g.click('#tbs [data-v=gear]');g.click('#gvs [data-v=pads]');g.wait_for_timeout(200);g.click('#gm1');g.wait_for_timeout(1200);tag=f"{'win' if 'MIDIIN2' in names[1] else 'mac'} {'stuck '+str(lay) if stub else 'normal'}:"
    if stub:
      g.click('#lpm');g.wait_for_timeout(200);E("pad(0,0)");g.wait_for_timeout(100)
      if lay==1 and 'mac' in tag: g.screenshot(path='shots/lp1.png')
      E("pad(0,0,0);pad(7,7)");g.wait_for_timeout(200);ck(tag+' check finds it',g.inner_text('#dlg h2')=='Pads Matched' and E("Gear.LP.lay")==lay,g.inner_text('#dlg'))
      if lay==0 and 'mac' in tag: g.click('.alt summary');g.wait_for_timeout(200);g.screenshot(path='shots/lp2.png')
      g.click('#ex')
    else: ck(tag+' in the right mode and layout',E("[LPS.mode,LPS.lay,Object.keys(LPS.led).length>90]")==[1,3,True],E("[LPS.mode,LPS.lay,Object.keys(LPS.led).length]"))
    E("(async()=>{H.length=0;for(let r=0;r<8;r++)for(let c=0;c<8;c++){pad(r,c);await new Promise(k=>setTimeout(k,9));pad(r,c,0);await new Promise(k=>setTimeout(k,9))}H=H.filter(x=>x[2]).map(x=>x)})()".replace('H=H.filter','window.H2=H.filter'));g.wait_for_timeout(100);h=E("H2.map(x=>x[0]*8+x[1])")
    if stub and lay==0: ck(tag+' first five columns right',len(h)==64 and all(h[i]==i for i in range(64) if i%8<5),h)
    else: ck(tag+' all 64 pads land where pressed',h==list(range(64)),h[:20])
    if not stub:
      E("H.length=0;fm.I[%r].onmidimessage({data:new Uint8Array([144,60,99])})"%names[0]);ck(tag+' ignores the Ableton connection',E("H.length")==0)
      E("LPS.lay=1;fm.I[%r].onmidimessage({data:new Uint8Array([240,0,32,41,2,16,47,1,247])})"%names[1]);g.wait_for_timeout(400);ck(tag+' takes the layout back',E("LPS.lay")==3)
      g.click('#lpm');E("pad(0,0);pad(0,0,0);pad(7,7)");g.wait_for_timeout(150);ck(tag+' check says fine',g.inner_text('#dlg h2')=='Pads Match');g.click('.alt summary');g.click('#lpc');g.wait_for_timeout(100);print(E("navigator.clipboard.readText()").replace('\n',' ; ')) if 'mac' in tag else None;g.click('#ex')
      E("H.length=0;fm.I[%r].onmidimessage({data:new Uint8Array([176,91,127])})"%names[1]);ck(tag+' top button',E("H[0]")==[8,0,127],E("H"));g.screenshot(path='shots/lp3.png')
    c.close()
finally: srv.terminate()
