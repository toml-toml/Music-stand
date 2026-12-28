# Every piano lesson in lessons.js: is it filled in properly, can it be finished on a USB piano, and is progress kept?
from common import *
import subprocess,time,re
MIDI=re.search(r'MIDI="""(.*?)"""',open('gear.py',encoding='utf8').read(),re.S)[1]
srv=subprocess.Popen([sys.executable,os.path.join(HERE,'server.py'),'8416',ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
from playwright.sync_api import sync_playwright
def ck(n,ok,x=''): print('PASS' if ok else 'FAIL',n,x if not ok else '')
try:
 with sync_playwright() as p:
  b=p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required']);c=b.new_context(viewport={'width':1180,'height':820},service_workers='block');c.add_init_script(MIDI);g=c.new_page();g.set_default_timeout(8000);g.on('pageerror',lambda e:print('ERR',str(e)[:300]) if 'sandboxed' not in str(e) else None);g.goto('http://localhost:8416/');g.wait_for_timeout(1500);E=g.evaluate
  bad=E("""()=>{const o=[],ids=new Set();for(const l of LESSONS){const no=t=>o.push(l.id+': '+t);if(!l.id||ids.has(l.id))no('needs its own id');ids.add(l.id);for(const k of ['t','d','x'])if(!l[k])no('no '+k);if(!['none','treble','bass','grand','beat'].includes(l.clef))no('clef');if(l.clef==='beat')continue;if(!(l.q?.length>1))no('needs two or more notes');for(const q of l.q||[]){if(q.m<l.lo||q.m>l.hi)no('note '+q.m+' is off the keyboard shown');if(!q.s&&!q.f&&!isW(q.m))no('black key '+q.m+' needs s or f')}}return o}""");ck('every lesson is filled in',not bad,bad)
  E("fm.add('Digital Piano');Gear.connect()");g.wait_for_timeout(600);ck('piano connected',E('Gear.keys'))
  # with no chance involved, a lesson asks its first note, then its second, then its first again
  r=E("""async()=>{const st=setTimeout;window.setTimeout=(f,t,...a)=>st(f,Math.min(t||0,15),...a);Math.random=()=>0;const w=ms=>new Promise(r=>st(r,ms)),o={};sec='p';for(const l of LESSONS){if(l.clef==='beat')continue;await lesson(l);await w(60);for(let i=0;i<GOAL;i++){fm.play('Digital Piano',144,l.q[i%2].m,90);fm.play('Digital Piano',128,l.q[i%2].m,0);await w(40)}await w(60);o[l.id]=[prog[l.id],!!$('ln')]}return o}""");ck('each can be finished on the piano',all(v==[12,True] for v in r.values()),r)
  ck('progress is in the library, so it syncs',E("Store.own.get('gear-learn')?.prog.rh")==12)
  g.wait_for_timeout(300);E("localStorage.removeItem('ms.prog')");g.reload();g.wait_for_timeout(1500);ck('and comes back from there',E("prog.rh")==12,E("prog"))
  E("be(join2('Jake'))");g.wait_for_timeout(300);ck('a friend starts fresh',E("(nextL(),prog.rh||0)")==0);E("be('')");g.wait_for_timeout(300);ck('yours is still there',E("(nextL(),prog.rh)")==12)
finally: srv.terminate()
