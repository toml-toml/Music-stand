# Play counts, Most Played, what the Stand suggests, and albums on artist pages.
from common import *
import subprocess,time
srv=subprocess.Popen([sys.executable,os.path.join(HERE,'server.py'),'8422',ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
from playwright.sync_api import sync_playwright
def ck(n,ok,x=''): print('PASS' if ok else 'FAIL',n,x if not ok else '')
try:
 with sync_playwright() as p:
  b=p.chromium.launch();c=b.new_context(viewport={'width':1180,'height':900},service_workers='block');c.route('**/*',lambda r:r.continue_() if 'localhost' in r.request.url else r.abort());g=c.new_page();g.set_default_timeout(8000);g.on('pageerror',lambda e:print('ERR',str(e)[:300]) if 'sandboxed' not in str(e) else None);g.goto('http://localhost:8422/');g.wait_for_timeout(1000);E=g.evaluate
  E("""()=>{for(let i=0;i<30;i++)Store.merge({id:'sp'+i,kind:'chords',sec:'g',title:'Song '+String(i).padStart(2,'0'),artist:'Band '+(i%10),body:'[Verse]\\nG   C   D   G\\nla la la la la',added:1e12+i,updated:1,fav:i>26,art:{k:'none'+(i%20),alb:'Album '+(i%20),y:String(2000+i%20)}});dispatchEvent(new Event('library'));go('home')}""");g.wait_for_timeout(500)
  T=lambda n:E("n=>{for(let i=0;i<n;i++)Plays.tick()}",n);N=lambda i:E("i=>Plays.count({id:i})",i)
  E("openSong('sp3')");T(5);ck('25 seconds is not a play',N('sp3')==0);T(1);ck('30 seconds is',N('sp3')==1);T(20);ck('staying on it is still one',N('sp3')==1);E("go('home')");T(1);E("openSong('sp3')");T(8);ck('straight back in is not another',N('sp3')==1);E("go('home')");T(1)
  E("openSong('sp5')");T(2);E("go('home')");T(1);E("Plays.flush()");P=E("Store.own.get('gear-plays').prog");ck('a quick look is not a play, but is remembered',N('sp5')==0 and any('|x|sp5' in k for k in P),P);ck('time, month and day are kept',any('|m|' in k and k.endswith('|sp3') for k in P) and any('|d|' in k for k in P) and next(v for k,v in P.items() if '|t|sp3' in k)==170,P)
  # another device's counts add up, and neither wipes the other
  E("()=>{const r=Store.own.get('gear-plays');Store.merge({...r,prog:furthest(r.prog,{'zz|n|sp3':4,'zz|n|sp8':9,'zz|l|sp8':Date.now()-40*864e5,'zz|n|sp9':1,'zz|l|sp9':Date.now()-864e5})});dispatchEvent(new Event('library'))}");ck('devices add up',[N('sp3'),N('sp8')]==[5,9],[N('sp3'),N('sp8')])
  E("go('songs')");g.wait_for_timeout(200);g.click('#a1');g.click('#pop [data-o=plays]');g.wait_for_timeout(200);first=E("[...document.querySelectorAll('#list .s')].slice(0,3).map(x=>x.dataset.id)");ck('Most Played order',first==['sp8','sp3','sp9'],first);g.click('#pop [data-o=last]');g.wait_for_timeout(200);first=E("[...document.querySelectorAll('#list .s')].slice(0,3).map(x=>x.dataset.id)");ck('Recently Played order',first==['sp3','sp9','sp8'],first);g.screenshot(path='shots/pl1.png');E("unpop()")
  ck('not listed as a song',E("Store.songs().length")==30)
  D="[...document.querySelectorAll('#deck .leaf')].map(x=>[x.dataset.id,x.querySelector('.why')?.textContent])"
  E("go('home')");g.wait_for_timeout(500);d=E(D);w=dict(d);ck('twelve, no repeats',len(d)==12 and len(w)==12,d);ck('the last song played is in front',d[0]==['sp3','Played Recently'],d);ck('favorites, and one from a while ago',sum(v=='Favorite' for v in w.values())==3 and 'Not Played Lately' in w.values() or w.get('sp8')=='Played Recently',d)
  A=[int(i[2:])%10 for i in w];ck('no more than two by one artist',max(A.count(x) for x in A)<=2,A);E("front.last='';front()");ck('steady within a day',E(D)==d);g.screenshot(path='shots/pl2.png')
  g.focus('#deck .leaf:nth-child(3)');g.keyboard.press('Alt+ArrowRight');g.wait_for_timeout(300);E("front.last='';front()");n=E(D);ck('a song you move stays there',n[3]==[d[2][0],'Moved by You'],n);ck('the rest keep changing',sum(x[1]=='Moved by You' for x in n)==1);g.click('#a5');g.click('#s7');g.wait_for_timeout(300);ck('and can be let go',not any(x[1]=='Moved by You' for x in E(D)))
  E("go('artist','Band 3')");g.wait_for_timeout(300);ck('albums, newest first',E("[...document.querySelectorAll('[data-al] b')].map(x=>x.textContent)")==['Album 13','Album 3'],E("[...document.querySelectorAll('[data-al] b')].map(x=>x.textContent)"));ck('with year and count','2003' in g.inner_text('[data-al="album3"]') and '2 songs' in g.inner_text('[data-al="album3"]'),g.inner_text('#view'));g.screenshot(path='shots/pl3.png')
  S="[...document.querySelectorAll('#view .grid [data-id]')].map(x=>x.dataset.id).sort()";g.click('[data-al="album3"]');g.wait_for_timeout(200);ck('tapping one shows its songs',E(S)==['sp23','sp3'],E(S));g.screenshot(path='shots/pl4.png');g.click('#alx');g.wait_for_timeout(200);ck('and back to all',len(E(S))==3);E("go('artist','Band 4')");g.wait_for_timeout(200);ck('another artist starts fresh',len(E(S))==3)
  E("be(join2('Jake'))");g.wait_for_timeout(300);ck('a friend has their own counts',N('sp3')==0)
finally: srv.terminate()
