# The amp connects by itself and follows the song that is open.
from common import *
import subprocess,time
from playwright.sync_api import sync_playwright
srv=subprocess.Popen([sys.executable,os.path.join(HERE,'server.py'),'8441',ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
def ck(n,ok,x=''): print('PASS' if ok else 'FAIL',n,x if not ok else '')
# A stand-in amp that answers on its own, allowed earlier unless ms.nogrant is set. window.skip drops that many preset changes.
HID="""(()=>{if(window!==top)return;const on={};window.loads=[];window.skip=0;window.asked=0;
const vi=n=>{const o=[];while(n>127){o.push(n&127|128);n>>>=7}o.push(n);return o},te=new TextEncoder(),s=(f,t)=>{const b=te.encode(t);return[...vi(f<<3|2),...vi(b.length),...b]},n=(f,v)=>[...vi(f<<3),...vi(v)];
const pre=i=>JSON.stringify({info:{displayName:('TONE '+i).padEnd(16)},audioGraph:{nodes:['stomp','mod','amp','delay','reverb'].map(k=>({nodeId:k,FenderId:k==='amp'?'DUBS_Twin65':'DUBS_Passthru',dspUnitParameters:k==='amp'?{gain:.3,volume:-10,treb:.5,mid:.5,bass:.5}:{}}))}});
let slot=1,ib=[];const say=(no,b)=>{const m=[8,0,...vi(no<<3|2),...vi(b.length),...b];for(let i=0;i<m.length;i+=61){const c=m.slice(i,i+61),z=new Uint8Array(65);z.set([0,i+61>=m.length?0x35:i?0x34:0x33,c.length,...c]);setTimeout(()=>D.oninputreport?.({data:new DataView(z.buffer)}),2)}};
const D=window.D={vendorId:0x1ed8,productId:0x36,productName:'Mustang LT 50',opened:false,collections:[{outputReports:[{reportId:0}],inputReports:[{}]}],async open(){this.opened=true},async close(){this.opened=false},async sendReport(r,b){if(b[0]===0x33)ib=[];ib.push(...b.slice(2,2+b[1]));if(b[0]!==0x35)return;let i=2,v=()=>{let r=0,s=0,x;do{x=ib[i++];r+=(x&127)*2**s;s+=7}while(x&128);return r};const no=v()>>>3;v();const a=ib.slice(i);ib=[];
if(no===113)say(113,[...n(1,1),...n(2,0)]);if(no===102)say(103,s(1,'2.1.4'));if(no===101)say(100,s(1,'mustang-lt-50'));if(no===105)say(31,[...s(1,pre(a[1])),...n(2,a[1])]);if(no===104)say(32,[...s(1,pre(slot)),...n(2,slot),...n(3,0)]);if(no===33){if(skip>0){skip--;return}slot=a[1];loads.push(slot);say(37,n(1,slot))}}};
Object.defineProperty(navigator,'hid',{configurable:true,value:{getDevices:async()=>localStorage.getItem('ms.nogrant')||window.gone?[]:[D],requestDevice:async()=>{asked++;return[D]},addEventListener:(t,f)=>{(on[t]||=[]).push(f)},fire:(t,e)=>(on[t]||[]).forEach(f=>f(e))}});window.at=()=>slot})()"""
try:
 with sync_playwright() as p:
  b=p.chromium.launch();c=b.new_context(viewport={'width':1280,'height':860},reduced_motion='reduce',service_workers='block');c.add_init_script(HID);g=c.new_page();g.set_default_timeout(8000);g.on('pageerror',lambda e:print('ERR',str(e)[:300]));E=g.evaluate
  g.goto('http://localhost:8441/');ready=lambda:g.wait_for_function('Amp.on&&!Amp.note',timeout=15000);ready();g.wait_for_timeout(300);ck('connects by itself, without asking',E('asked')==0 and E('Amp.sim')==False)
  E("for(const [i,t] of [['sa',12],['sb',7],['sc',0]])Store.save({id:i,sec:'g',title:i,artist:'',kind:'chords',body:'G C',...(t?{tone:{slot:t,name:'T'}}:{})})");g.wait_for_timeout(200)
  E("openSong('sa')");g.wait_for_timeout(300);ck('opening a song switches',E('at()')==12,E('loads'));E("openSong('sb')");g.wait_for_timeout(300);ck('and the next one',E('at()')==7,E('loads'))
  E("openSong('sc')");g.wait_for_timeout(300);ck('a song with no tone leaves it alone',E('at()')==7)
  E("skip=1;openSong('sa')");g.wait_for_timeout(1700);ck('a missed switch is tried again',E('at()')==12 and E('skip')==0,E('loads'))
  E("openSong('sb');openSong('sa');openSong('sb')");g.wait_for_timeout(1500);ck('flipping fast ends on the right one',E('at()')==7 and E('Amp.st.slot')==7,E('loads'))
  # switched off and on again, with a song opened in between
  E("gone=1;navigator.hid.fire('disconnect',{device:D})");g.wait_for_timeout(200);ck('unplugged',not E('Amp.on'));E("openSong('sa')");E("gone=0;navigator.hid.fire('connect',{device:D})");ready();g.wait_for_timeout(400);ck('comes back on the open song',E('at()')==12,E('loads'))
  # a refresh right into a song
  g.reload();g.wait_for_function("Store.get('sb')");E("openSong('sb')");ready();g.wait_for_timeout(500);ck('after a refresh too',E('at()')==7,E('loads'))
  E("go('gear')");g.click('#gm');g.click('#x6');g.wait_for_timeout(400);g.reload();g.wait_for_timeout(2500);ck('Disconnect is remembered',not E('Amp.on'));E("go('gear')");g.click('#gc');ready();g.reload();ready();ck('Connect turns it back on',True)
  E("localStorage.setItem('ms.nogrant','1')");g.reload();g.wait_for_timeout(2500);ck('never asks on its own for an amp not allowed yet',E('asked')==0 and not E('Amp.on'))
finally: srv.terminate()
