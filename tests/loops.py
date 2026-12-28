from common import *
import subprocess,time,re
MIDI=re.search(r'MIDI="""(.*?)"""',open('gear.py',encoding='utf8').read(),re.S)[1]
srv=subprocess.Popen([sys.executable,'-m','http.server','8413','-d',ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
from playwright.sync_api import sync_playwright
def ck(n,ok,x=''): print('PASS' if ok else 'FAIL',n,x if not ok else '')
N="'Launchpad Pro Standalone Port'"
try:
 with sync_playwright() as p:
  b=p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required']);c=b.new_context(viewport={'width':1180,'height':900},service_workers='block');c.add_init_script(MIDI);g=c.new_page();g.set_default_timeout(8000);g.on('pageerror',lambda e:print('ERR',str(e)[:300],(e.stack or '')[:300]) if 'sandboxed' not in str(e) else None);g.goto('http://localhost:8413/');g.wait_for_timeout(1000);E=g.evaluate
  E("fm.add(%s)"%N);g.click('#tbs [data-v=gear]');g.click('#gvs [data-v=pads]');g.wait_for_timeout(200);g.click('#gm1');g.wait_for_timeout(2500)
  E("""()=>{window.F=[];const h=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(t,...a){F.push([Math.max(t||0,Snd.ac.currentTime),Snd.ac.currentTime,this.buffer.length]);return h.call(this,t,...a)};
   window.send=(s,n,v)=>fm.play('Launchpad Pro Standalone Port',s,n,v);window.wait=ms=>new Promise(r=>setTimeout(r,ms));window.padd=(n,v=100)=>{send(144,n,v);setTimeout(()=>send(128,n,0),40)};window.but=async(n,ms=40)=>{send(176,n,127);await wait(ms);send(176,n,0)};
   window.led=n=>{let c=null;for(const [d] of fm.O['Launchpad Pro Standalone Port'].sent){if(d[6]===11)for(let k=7;k<d.length-1;k+=4)if(d[k]===n)c=d.slice(k+1,k+4)}return c}}""")
  # 1. free loop: 4 kicks half a second apart, closed on the next one
  r=E("""async()=>{await but(80);const L0=Loops.rec,a=document.querySelector('#lpx').textContent;F.length=0;const t0=performance.now();for(let i=0;i<4;i++){while(performance.now()<t0+i*500)await wait(1);padd(14)}const x=document.querySelector('#lpx').textContent;while(performance.now()<t0+2000)await wait(1);but(80);await wait(4200);return {a,x,t:F.map(f=>f[0]),bpm,len:Loops.list[0]?.len,on:Loops.on}}""")
  t=r['t'];d=[round((t[i+1]-t[i])*1000) for i in range(len(t)-1)];print('   gaps ms',d);ck('1 waits, records, loops',r['a'].startswith('Loop 1 is ready') and r['x'].startswith('Recording') and r['on'] and r['len']==4 and 115<=r['bpm']<=125,r);ck('  no gap at the seam',len(t)>=11 and all(440<x<560 for x in d[3:]),d)
  # 2. second loop from the scale pads while the first plays: rounds to the first loop's bar
  r=E("""async()=>{Gear.G.lp='scale';await but(70);await wait(300);const n0=F.length;padd(11);await wait(260);padd(13);const [O,s]=Loops.grid;await wait(1500);but(70);await wait(200);return Loops.list.slice(0,2).map(l=>[l.len,l.off,l.on,l.ev.map(e=>e.slice(0,3))])}""");print('  ',r);ck('2 lines up with loop 1',r[1][0] in(4,8) and r[1][1]%4==0 and r[1][2])
  g.wait_for_timeout(300);g.screenshot(path='shots/lo1.png')
  # 3. drums start on the bar line of the loops; both stay together
  r=E("""async()=>{Gear.G.lp='drums';await but(91);await wait(3500);const [O,s]=Loops.grid,x=(Drums.origin-O)/s/4;const y=[x-Math.round(x)];setBpm(bpm+20);await wait(3000);const [O2,s2]=Loops.grid,z=(Drums.origin-O2)/s2/4;y.push(z-Math.round(z));y.push(s2-60/bpm);metro(false);return y}""");ck('3 drums and loops locked, also after a tempo change',all(abs(v)<.01 for v in r),r)
  # 4. stop all / play all from the bottom row, single stop
  r=E("""async()=>{const o=[];await but(1);await wait(250);o.push(Loops.on);const n=F.length;await wait(1200);o.push(F.length-n);await but(1);await wait(1500);o.push(Loops.on,F.length>n);await but(70);o.push(Loops.list.slice(0,2).map(l=>l.on));return o}""");ck('4 stop all, play all, stop one',r==[False,0,True,True,[True,False]],r)
  ck('  lights',E("led(80)")[1]>E("led(80)")[0] and E("led(1)")[1]>0 and E("led(60)") is not None,E("[led(80),led(1),led(60)]"))
  # 5. hold clears, undo restores
  r=E("""async()=>{await but(80,800);await wait(100);const a=Loops.list[0];await but(2);return [a,Loops.list[0]?.len]}""");ck('5 hold clears, undo brings back',r==[None,4],r)
  # 6. chosen length: 1 bar at the beat, no second press
  r=E("""async()=>{Loops.all(false);await but(6);await but(91);await wait(1200);await but(60);const l=document.querySelector('#lpx').textContent;padd(14);await wait(200);const m=document.querySelector('#lpx').textContent;await wait(3300);const o=[l,m,Loops.list[2]?.len,Loops.list[2]?.on,Loops.list[2]?.ev.length];metro(false);return o}""");ck('6 one-bar loop ends itself',r[2:]==[4,True,1] and '1 bar.' in r[1],r)
  # 7. a chord loop, saved over a reload, clear all by hold, undo
  E("Loops.all(false);Loops.length(0);Gear.G.lp='chords'");r=E("""async()=>{await but(50);padd(11);await wait(1500);await but(50);await wait(900);return [Loops.list[3].ev[0][1],Loops.list[3].on]}""");ck('7 chords loop',r==['c',True],r)
  g.wait_for_timeout(1000);g.reload();g.wait_for_timeout(1500);E("fm.add(%s);go('gear')"%N);g.wait_for_timeout(900);ck('  still there after reload, silent',E("[Loops.list.filter(Boolean).length,Loops.on]")==[4,False],E("[Loops.list.filter(Boolean).length,Loops.on]"))
  g.click('#lpb [data-i="0"]');g.wait_for_timeout(700);ck('  plays from the screen',E("Loops.on&&document.querySelector('#lpb button').dataset.s==='on'"));g.screenshot(path='shots/lo2.png')
  E("Loops.wipe()");ck('  clear all + undo',E("Loops.list.filter(Boolean).length")==0);g.click('#toast button');ck('  back',E("Loops.list.filter(Boolean).length")==4)
  # 8. friends don't share loops
  E("be(join2('Jake'));go('gear')");g.wait_for_timeout(300);ck('8 a friend has their own',E("Loops.list.filter(Boolean).length")==0);E("be('');go('gear')");g.wait_for_timeout(300);ck('  and yours are safe',E("Loops.list.filter(Boolean).length")==4)
  h=b.new_context(viewport={'width':390,'height':844},service_workers='block',has_touch=True).new_page();h.goto('http://localhost:8413/');h.wait_for_timeout(800);h.evaluate("ls.set('gview',{g:'pads',p:'pads'})");h.reload();h.wait_for_timeout(900);h.evaluate("go('gear')");h.wait_for_timeout(400);h.evaluate("document.querySelector('.lps').scrollIntoView({block:'center'})");h.wait_for_timeout(300);h.screenshot(path='shots/lo3.png');ck('phone fits',h.evaluate("document.documentElement.scrollWidth")==390)
finally: srv.terminate()
