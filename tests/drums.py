from common import *
import subprocess,time,json,re
from playwright.sync_api import sync_playwright
M=open('gear.py',encoding='utf8').read();MIDI=re.search(r'MIDI="""(.*?)"""',M,re.S).group(1)
srv=subprocess.Popen([sys.executable,os.path.join(HERE,'server.py'),'8314',ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
def mkp(b,vw,vh,touch=False):
  c=b.new_context(viewport={'width':vw,'height':vh},service_workers='block',has_touch=touch,device_scale_factor=2 if touch else 1);c.add_init_script(MIDI);g=c.new_page();g.set_default_timeout(8000);g.on('pageerror',lambda e:print('ERR',str(e)[:300],(e.stack or '')[:400]));g.on('console',lambda m:print('CON',m.text[:200]) if m.type=='error' and 'ERR_' not in m.text and '503' not in m.text else None);g.goto('http://localhost:8314/');g.wait_for_timeout(1500);samples(g);return g
try:
 with sync_playwright() as p:
  b=p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required']);g=mkp(b,1280,900);E=g.evaluate
  E("fm.add('Launchpad Pro Standalone Port')");g.click('#tbs [data-v=gear]');g.click('#gvs [data-v=pads]');g.wait_for_timeout(300);g.click('#gm1');g.wait_for_timeout(500);print('mode',E("Gear.G.lp"),E("Gear.LP.name"))
  g.wait_for_timeout(1800)
  # log hits
  E("(()=>{window.H=[];const o=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(t,f){H.push([t,this.buffer.duration.toFixed(2),f]);return o.apply(this,arguments)}})()")
  g.screenshot(path='shots/dr0.png',full_page=False)
  on=lambda n,v=100:E("([n,v])=>fm.play('Launchpad Pro Standalone Port',0x90,n,v)",[n,v])
  on(14,120);on(14,0);on(15,30);on(15,0);print('kick both hands',E('H.map(h=>h[1]+" @"+h[2].toFixed(3))'),E('Drums.sel'))
  # steps: sel kick; step pad r7,c0 => 81
  print('rock kick',E("Drums.beats[0].h.kick.map(v=>v?1:0).join('')"));on(84);on(84,0);print('after step 4',E("Drums.beats[0].h.kick.map(v=>v?1:0).join('')"));g.click('#dun');print('undo',E("Drums.beats[0].h.kick.map(v=>v?1:0).join('')"))
  E("H.length=0");g.click('#dgo');g.wait_for_timeout(2600);print('playing',E('[Drums.going,Drums.pos,H.length]'));g.screenshot(path='shots/dr1.png')
  T=E("[...new Set(H.map(h=>+h[0].toFixed(4)))].sort((a,b)=>a-b)");d=[round(y-x,4) for x,y in zip(T,T[1:])];print('gaps',sorted(set(d)),'want',60/100/2)
  g.click('#metro') if False else E('metro(false)');print('stop',E('Drums.going'))
  # record: empty beat, play kick on every beat 20ms late
  g.select_option('#dbn','7');g.click('#drc');
  E("""()=>new Promise(ok=>{const t0=performance.now();let hits=0;const id=setInterval(()=>{const m=Drums;if(m.step<16||!m.going)return;},5);setTimeout(()=>{clearInterval(id);ok()},50)})""")
  g.wait_for_function("Drums.pos>=0",timeout=9000)
  E("""()=>new Promise(ok=>{let last=-1,n=0;const f=()=>{const p=Drums.pos;if(p!==last){last=p;if(p%4===3&&n<8){n++;setTimeout(()=>{fm.play('Launchpad Pro Standalone Port',0x90,14,90)},60000/bpm/4+15);setTimeout(()=>fm.play('Launchpad Pro Standalone Port',0x90,13,70),60000/bpm/4*3-20)}}if(n<8)requestAnimationFrame(f);else setTimeout(ok,900)};f()})""")
  E('metro(false)');print('rec kick ',E("Drums.beats[7].h.kick?.map(v=>v||0).join(',')"));print('rec snare',E("Drums.beats[7].h.snare?.map(v=>v||0).join(',')"))
  g.wait_for_timeout(700);print('saved',E("Store.own.get('gear-beats').beats.length"),'songs listed',E("Store.songs().some(s=>s.kind==='gear')"))
  # lesson, perfect player
  g.click('#dvs [data-v=learn]');g.wait_for_timeout(200);g.screenshot(path='shots/dr2.png');g.click('.dll [data-l="1"]');g.click('#dgo')
  def play(off,wrong=False):
   E("""([off,wrong])=>new Promise(ok=>{let last=-9;const P={kick:14,snare:13};const f=()=>{const p=Drums.pos;if(p!==last){last=p;if(p%48>=16&&p%48<48){const i=(p+1)%16;const go=(p+1)%48>=16||(p+1)%48===0?1:0;if((p+1)%48>=16)for(const k of ['kick','snare'])if(Drums.les.h[k][i])setTimeout(()=>fm.play('Launchpad Pro Standalone Port',0x90,P[wrong?'kick':k],100),60000/bpm/4+off)}else if(p%48===15){const k='kick';setTimeout(()=>fm.play('Launchpad Pro Standalone Port',0x90,P[k],100),60000/bpm/4+off)}if(p>=0&&Drums.les.pct!=null&&window.stopL){ok();return}}requestAnimationFrame(f)};window.stopL=false;setTimeout(()=>window.stopL=true,3000);f()})""",[off,wrong])
  play(0);print('lesson',E('[Drums.les.pct,Math.round(Drums.les.ms),Drums.les.msg,bpm,ls.get("drl")]'));g.screenshot(path='shots/dr3.png');E('metro(false);Drums.les.pct=null');
  g.click('#dgo');play(60);print('late  ',E('[Drums.les.pct,Math.round(Drums.les.ms),Drums.les.msg]'));E('metro(false);Drums.les.pct=null');g.click('#dgo');play(0,True);print('wrong ',E('[Drums.les.pct,Drums.les.msg]'));E('metro(false)')
  # metronome with beat
  g.click('#metro');g.select_option('#mso','2');E('H.length=0');g.click('#mbtn');g.wait_for_timeout(1500);print('metro beat',E('[Drums.going,H.length]'));g.screenshot(path='shots/dr4.png');g.click('#mbtn');print(E('[Drums.going,Drums.pick]'));E('unpop()')
  E('Drums.pick=""')
  # sysex sanity
  print('bytes ok',E("fm.O['Launchpad Pro Standalone Port'].sent.every(([d])=>d.every((x,i)=>i===0||i===d.length-1||x<128))"),'modes',end=' ')
  for _ in range(3): on(98) if False else E("fm.play('Launchpad Pro Standalone Port',0xb0,98,127)");E("fm.play('Launchpad Pro Standalone Port',0xb0,98,0)");print(E('Gear.G.lp'),end=' ')
  print()
  # song gear
  g.click('#tbs [data-v=songs]');g.click('#list .s [data-id], #list .s');g.wait_for_timeout(500);E("Gear.songGear(cur)");print('preset names',E("[...document.querySelectorAll('#sg1 option')].slice(0,5).map(o=>o.text)"),E("document.querySelector('#sg1').options[45].text"));g.screenshot(path='shots/dr5.png');g.select_option('#sg1','3');g.select_option('#sg5','5');g.click('#sg4');g.wait_for_timeout(200);print(E('[cur.tone,cur.beat,Drums.pick]'))
  g=mkp(b,390,844,True);E=g.evaluate;g.click('#tbs [data-v=gear]');g.click('#gvs [data-v=pads]');g.wait_for_timeout(500);g.screenshot(path='shots/dr6.png');print('overflow',E('document.documentElement.scrollWidth-innerWidth'));g.tap('#gpad [data-r="0"][data-c="3"]');E("document.querySelector('#home').scrollTop=560");g.wait_for_timeout(200);g.screenshot(path='shots/dr7.png');E("document.querySelector('#home').scrollTop=9999");g.wait_for_timeout(200);g.screenshot(path='shots/dr8.png');g.tap('.dst[data-k="snare"][data-i="2"]');print('tap step',E("Drums.beats[0].h.snare[2]"));b.close()
finally: srv.terminate()
