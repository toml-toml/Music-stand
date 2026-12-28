# Whose songs are whose: nobody's list is built in, a new person starts empty, and songs saved from Ultimate Guitar keep behaving.
from common import *
import subprocess,time
srv=subprocess.Popen([sys.executable,'-m','http.server','8418','-d',ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
from playwright.sync_api import sync_playwright
def ck(n,ok,x=''): print('PASS' if ok else 'FAIL',n,x if not ok else '')
try:
 with sync_playwright() as p:
  b=p.chromium.launch();c=b.new_context(viewport={'width':1180,'height':820},service_workers='block');g=c.new_page();g.set_default_timeout(8000);g.on('pageerror',lambda e:print('ERR',str(e)[:300]) if 'sandboxed' not in str(e) else None);g.goto('http://localhost:8418/');g.wait_for_timeout(1500);E=g.evaluate
  ck('only the starter pieces are built in',E("Store.songs().every(s=>s.id.startsWith('st-'))&&Store.songs().length===STARTERS.length&&typeof TOMS==='undefined'"),E("Store.songs().length"));ck('no To Fill In folder without a list',E("Store.folders()")==[],E("Store.folders()"))
  # two unfilled songs as they come from sync; a low edit time means nobody has touched them
  E("()=>{for(const [id,t] of [['ug1','One'],['ug2','Two']])Store.merge({id,kind:'chords',sec:'g',title:t,artist:'Band',body:'',capo:0,tempo:0,fav:false,added:1,srcType:'Chords',src:'https://tabs.ultimate-guitar.com/tab/x',updated:3})}")
  ck('unfilled songs are listed to fill in',E("Store.inFolder('To Fill In').map(s=>s.title)")==['One','Two'],E("Store.inFolder('To Fill In')"))
  E("Store.save({...Store.get('ug1'),art:{none:1}})");ck('finding artwork is not an edit',E("Store.get('ug1').updated")==4,E("Store.get('ug1').updated"))
  E("Store.save({...Store.get('ug1'),body:'Am C'})");ck('filling one in is',E("Store.get('ug1').updated>1e6&&Store.inFolder('To Fill In').length===1"))
  ck('an unfilled copy never replaces a filled one',E("!Store.newer({...Store.get('ug1'),body:'',updated:Date.now()+1e6},Store.get('ug1'))&&Store.newer({...Store.get('ug2'),body:'G',updated:1},{...Store.get('ug2'),updated:9e12})"))
  E("Store.save({...Store.get('ug2'),fav:true})");ck('a favorite is an edit',E("Store.get('ug2').updated>1e6"))
  g.wait_for_timeout(300);g.reload();g.wait_for_timeout(1500);ck('kept after a reload',E("['ug1','ug2'].every(i=>Store.songs().some(s=>s.id===i))"))
  E("be(join2('Jake'))");g.wait_for_timeout(400);ck('a new person starts empty',E("[Store.songs().length,Store.folders().length]")==[0,0],E("Store.songs().length"));g.screenshot(path='shots/lib1.png')
  E("be('')");g.wait_for_timeout(300);ck('and yours are untouched',E("Store.songs().length===STARTERS.length+2"))
finally: srv.terminate()
