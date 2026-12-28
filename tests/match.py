# Match Volumes: the pretend amp's Volume really changes how loud the pretend input is, so matching can be checked end to end.
from common import *
import subprocess,time
from playwright.sync_api import sync_playwright
srv=subprocess.Popen([sys.executable,os.path.join(HERE,'server.py'),'8431',ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
def ck(n,ok,x=''): print('PASS' if ok else 'FAIL',n,x if not ok else '')
# Each preset has its own hidden loudness (off) on top of its Volume knob
FAKE="""()=>{window.off={1:0,2:6,3:-4,4:2,5:-30,6:-60};window.mute=false;Rec.inputs=async()=>({L:[{id:'x',name:'Guitar Amp (Mustang LT 50)'}],usual:'x'});window.ended=0;
Rec.line=async o=>{window.raw=o.raw;const L={rate:48000,tape:[],end(){clearInterval(t);ended++}};let n=0;const t=setInterval(()=>{for(let k=0;k<6;k++){const s=Amp.dev?.state();if(!s)return;const v=s.c.audioGraph.nodes.find(k=>k.nodeId==='amp').dspUnitParameters.volume,a=mute?0:.5*10**((v+(off[s.slot]||0))/20),c=new Int16Array(1024);for(let i=0;i<1024;i++,n++)c[i]=a*Math.sin(n*.05)*Math.exp(-(n%24000)/20000)*32767;L.tape.push(c)}},20);return L}}"""
try:
 with sync_playwright() as p:
  b=p.chromium.launch();c=b.new_context(viewport={'width':1280,'height':860},reduced_motion='reduce',service_workers='block');g=c.new_page();g.set_default_timeout(8000);g.on('pageerror',lambda e:print('ERR',str(e)[:300]));E=g.evaluate
  g.goto('http://localhost:8431/');g.wait_for_timeout(1500);samples(g);g.click('#tbs [data-v=gear]');g.click('#gt');g.wait_for_function('Amp.on&&!Amp.note',timeout=20000);E(FAKE)
  # five presets, all at -20 but for their hidden differences
  for i in range(1,7): E("async i=>{const p=JSON.parse(Amp.st.slots[i]);p.audioGraph.nodes.find(n=>n.nodeId==='amp').dspUnitParameters.volume=-20;await Amp.put(i,JSON.stringify(p))}",i)
  P="Amp.dev.state().P";V=lambda:E(f"[1,2,3,4,5].map(i=>JSON.parse({P}[i]).audioGraph.nodes.find(n=>n.nodeId==='amp').dspUnitParameters.volume)");E('Amp.load(1)');g.wait_for_timeout(200);was=E(P);ck('put writes and checks',V()==[-20]*5,V())
  E('mute=true');g.click('#gm');g.click('#x7');g.wait_for_timeout(200);g.screenshot(path='shots/mv0.png');g.select_option('#mv1','0');g.click('#mv2');g.wait_for_timeout(3500);ck('waits when nobody plays',g.inner_text('#mvs')=='Strum to go on',g.inner_text('#mvs'));g.screenshot(path='shots/mv1.png');E('mute=false')
  g.wait_for_selector('#mv3',timeout=60000);g.screenshot(path='shots/mv2.png');T=g.inner_text('.mvl');ck('listens without the boost',E('raw')==True);ck('nothing saved yet',E(P)==was);ck('lets go of the input',E('ended')>=1)
  ck('the unheard one is not ticked',not g.is_checked('.mvl [data-i="5"]') and g.is_checked('.mvl [data-i="2"]'),T)
  g.click('#mv3');g.wait_for_selector('#mv4',timeout=20000);v=V();L=[v[i]+[0,6,-4,2][i] for i in range(4)];ck('the four end up equally loud',max(L)-min(L)<.7,[v,L]);ck('unticked is untouched',v[4]==-20);ck('back on the first preset',E('Amp.st.slot')==1);ck('others untouched',E(P)[6:]==was[6:])
  g.click('#mv4');g.wait_for_timeout(1500);ck('undo',V()==[-20]*5,V());g.click('#ex')
  # a write the amp misses is tried again
  E("()=>{const d=Amp.dev,f=d.sendReport.bind(d);let skip=true;d.sendReport=async(r,b)=>{if(skip&&b[0]===0x33&&b[4]===0xba&&b[5]===3){skip=false;window.missed=1;d.drop=true}if(d.drop){if(b[0]===0x35)d.drop=false;return}return f(r,b)}}")
  E("async()=>{const p=JSON.parse(Amp.st.slots[3]);p.audioGraph.nodes.find(n=>n.nodeId==='amp').dspUnitParameters.volume=-9;await Amp.put(3,JSON.stringify(p))}");ck('a missed write is tried again',E('window.missed')==1 and V()[2]==-9,[E('window.missed'),V()])
  r=E("Match.plan([{i:1,vol:0,db:-30},{i:2,vol:-10,db:-24},{i:3,vol:-10,db:-24}])");ck('meets a preset that has no more to give',[x['to'] for x in r]==[0,-16,-16],r)
  E('Amp.load(6)');g.wait_for_timeout(200);g.click('#gm');g.click('#x7');g.select_option('#mv1','0');E('L=>{off[7]=0;off[8]=0;off[9]=0;off[10]=0}');g.click('#mv2');g.wait_for_timeout(3500);ck('a silent preset waits',g.inner_text('#mvn').startswith('1 of'),g.inner_text('#mvn'));g.click('#mvk');g.wait_for_timeout(900);ck('and can be skipped',g.inner_text('#mvn').startswith('2 of'),g.inner_text('#mvn'));n=E('ended');g.click('#ex');g.wait_for_timeout(300);ck('closing stops listening and goes back',E('ended')==n+1 and E('Amp.st.slot')==6,[E('ended'),n,E('Amp.st.slot')])
  g.set_viewport_size({'width':393,'height':852});g.wait_for_timeout(300);g.click('#gm');g.click('#x7');g.wait_for_timeout(200);ck('fits a phone',E("document.documentElement.scrollWidth")<=393);g.click('#ex')
finally: srv.terminate()
