# Where a loop repeats: people play the next "1" as they close it, and that must not double the first note.
from common import *
import subprocess,time,re
MIDI=re.search(r'MIDI="""(.*?)"""',open('gear.py',encoding='utf8').read(),re.S)[1]
srv=subprocess.Popen([sys.executable,os.path.join(HERE,'server.py'),'8415',ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
from playwright.sync_api import sync_playwright
def ck(n,ok,x=''): print('PASS' if ok else 'FAIL',n,x if not ok else '')
try:
 with sync_playwright() as p:
  b=p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required']);c=b.new_context(viewport={'width':1180,'height':900},service_workers='block');c.add_init_script(MIDI);g=c.new_page();g.on('pageerror',lambda e:print('ERR',str(e)[:300]) if 'sandboxed' not in str(e) else None);g.goto('http://localhost:8415/');g.wait_for_timeout(1000);E=g.evaluate
  E("fm.add('Launchpad Pro Standalone Port')");g.click('#tbs [data-v=gear]');g.click('#gvs [data-v=pads]');g.wait_for_timeout(200);g.click('#gm1');g.wait_for_timeout(2000)
  # play(): hits are [ms from the first, pad]; off is when the loop button is let go. F is every drum started: [time, length of the recording]
  E("""()=>{window.F=[];const h=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(t,...a){F.push([Math.max(t||0,Snd.ac.currentTime),this.buffer.length]);return h.call(this,t,...a)};
   window.send=(s,n,v)=>fm.play('Launchpad Pro Standalone Port',s,n,v);window.wait=ms=>new Promise(r=>setTimeout(r,ms));window.till=async t=>{while(performance.now()<t)await wait(1)};
   window.play=async(hits,off)=>{Loops.all(false);Loops.clear(4);send(176,40,127);await wait(30);if(mt){const [O,s]=[Drums.going,60/bpm];const bar=()=>{const k=[...document.querySelectorAll('#lpt i')].findIndex(x=>x.classList.contains('on'));return k};while(bar()!==3)await wait(2);while(bar()!==0)await wait(1);}const t0=performance.now();F.length=0;for(const [ms,n] of hits){await till(t0+ms);send(144,n,100);send(128,n,0)}await till(t0+off);send(176,40,0);const at=Snd.ac.currentTime;await wait(420);const l=Loops.list[4],kick=F[0][1];return {len:l?.len,ev:l?.ev.map(e=>[+e[0].toFixed(2),e[2]]),kicks:l?.ev.filter(e=>e[2]==='kick').length,near:F.filter(f=>f[1]===kick&&f[0]>at-.2&&f[0]<at+.3).length}}}""")
  K='14';S='13'
  r=E(f"play([[0,{K}],[500,{K}],[1000,{K}],[1500,{K}],[1980,{K}]],2000)");ck('first loop: next 1 played just before letting go',r['kicks']==4,r);ck('  heard once at the seam',r['near']==1,r)
  E("Loops.all(false);Loops.clear(4);setBeats(4);setBpm(120);metro(true)")
  r=E(f"play([[0,{K}],[500,{K}],[1000,{K}],[1500,{K}],[2040,{K}]],2110)");ck('with the click: next 1 played, then let go',r['len']==4 and r['kicks']==4,r);ck('  heard once at the seam',r['near']==1,r)
  r=E(f"play([[0,{K}],[500,{K}],[1000,{K}],[1500,{K}],[1950,{K}]],1970)");ck('with the click: next 1 a little early',r['len']==4 and r['kicks']==4,r);ck('  heard once at the seam',r['near']==1,r)
  r=E(f"play([[0,{K}],[1000,{K}],[1875,{K}]],1960)");ck('a real sixteenth before the 1 is kept',r['kicks']==3,r)
  r=E(f"play([[0,{K}],[1000,{K}],[2040,{S}]],2110)");ck('a different drum on the next 1 is kept',r['len']==4 and len(r['ev'])==3,r)
  E("metro(false);Loops.length(1);metro(true)");r=E(f"play([[0,{K}],[1000,{K}],[1930,{K}]],2100)");ck('chosen length: next 1 a little early',r['len']==4 and r['kicks']==2,r)
finally: srv.terminate()
