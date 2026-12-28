# Whose songs are whose: nobody's list is built in, a new person starts empty, and songs saved from Ultimate Guitar keep behaving.
from common import *
import subprocess,time
srv=subprocess.Popen([sys.executable,os.path.join(HERE,'server.py'),'8418',ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
from playwright.sync_api import sync_playwright
def ck(n,ok,x=''): print('PASS' if ok else 'FAIL',n,x if not ok else '')
try:
 with sync_playwright() as p:
  b=p.chromium.launch();c=b.new_context(viewport={'width':1180,'height':820},service_workers='block');g=c.new_page();g.set_default_timeout(8000);g.on('pageerror',lambda e:print('ERR',str(e)[:300]) if 'sandboxed' not in str(e) else None);g.goto('http://localhost:8418/');g.wait_for_timeout(1500);E=g.evaluate
  ck('a new library is empty',E("Store.songs().length===0&&typeof TOMS==='undefined'&&typeof STARTERS==='undefined'"),E("Store.songs().length"));ck('  and offers to add a song',E("!!$('nw')"));g.screenshot(path='shots/lib0.png');ck('no To Fill In folder without a list',E("Store.folders()")==[],E("Store.folders()"))
  # two unfilled songs as they come from sync; a low edit time means nobody has touched them
  E("()=>{for(const [id,t] of [['ug1','One'],['ug2','Two']])Store.merge({id,kind:'chords',sec:'g',title:t,artist:'Band',body:'',capo:0,tempo:0,fav:false,added:1,srcType:'Chords',src:'https://tabs.ultimate-guitar.com/tab/x',updated:3})}")
  ck('unfilled songs are listed to fill in',E("Store.inFolder('To Fill In').map(s=>s.title)")==['One','Two'],E("Store.inFolder('To Fill In')"))
  E("Store.save({...Store.get('ug1'),art:{none:1}})");ck('finding artwork is not an edit',E("Store.get('ug1').updated")==4,E("Store.get('ug1').updated"))
  E("Store.save({...Store.get('ug1'),body:'Am C'})");ck('filling one in is',E("Store.get('ug1').updated>1e6&&Store.inFolder('To Fill In').length===1"))
  ck('an unfilled copy never replaces a filled one',E("!Store.newer({...Store.get('ug1'),body:'',updated:Date.now()+1e6},Store.get('ug1'))&&Store.newer({...Store.get('ug2'),body:'G',updated:1},{...Store.get('ug2'),updated:9e12})"))
  E("Store.save({...Store.get('ug2'),fav:true})");ck('a favorite is an edit',E("Store.get('ug2').updated>1e6"))
  g.wait_for_timeout(300);g.reload();g.wait_for_timeout(1500);ck('kept after a reload',E("['ug1','ug2'].every(i=>Store.songs().some(s=>s.id===i))"))
  E("be(join2('Jake'))");g.wait_for_timeout(400);ck('a new person starts empty',E("[Store.songs().length,Store.folders().length]")==[0,0],E("Store.songs().length"));g.screenshot(path='shots/lib1.png')
  E("be('')");g.wait_for_timeout(300);ck('and yours are untouched',E("Store.songs().length===2"))
  # what the very first screen shows, with a full library on the device
  E("()=>{for(let i=0;i<200;i++)Store.merge({id:'sfirst'+i,kind:'chords',sec:'g',title:'Mine '+i,artist:'',body:'[Verse]\\nAm C G D\\nla la la',added:i+1,updated:1})}");g.wait_for_timeout(400)
  c.add_init_script("addEventListener('DOMContentLoaded',()=>{});new MutationObserver(()=>{const v=document.getElementById('view');if(v&&v.children.length&&!window.firstSeen)window.firstSeen=[v.innerText.slice(0,400),Math.round(performance.now()),!!document.getElementById('nw')]}).observe(document,{childList:true,subtree:true})")
  g.reload();g.wait_for_timeout(1500);f=E("window.firstSeen");ck('the first screen already has your songs',bool(f) and 'Mine' in f[0] and not f[2],f);print('first screen after ms',f and f[1])
finally: srv.terminate()
