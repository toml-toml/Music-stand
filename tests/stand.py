# The mouse wheel on the Stand: over a sheet it flips through them, anywhere else it scrolls the page.
from common import *
import subprocess,time
srv=subprocess.Popen([sys.executable,os.path.join(HERE,'server.py'),'8420',ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
from playwright.sync_api import sync_playwright
def ck(n,ok,x=''): print('PASS' if ok else 'FAIL',n,x if not ok else '')
try:
 with sync_playwright() as p:
  b=p.chromium.launch();g=b.new_context(viewport={'width':1180,'height':700},service_workers='block').new_page();g.set_default_timeout(8000);g.on('pageerror',lambda e:print('ERR',str(e)[:300]) if 'sandboxed' not in str(e) else None);g.goto('http://localhost:8420/');g.wait_for_timeout(1500);samples(g);E=g.evaluate
  at="(()=>{const d=$('deck'),m=d.scrollLeft+d.clientWidth/2,C=[...d.children];return C.reduce((a,c,i)=>Math.abs(c.offsetLeft+c.offsetWidth/2-m)<Math.abs(C[a].offsetLeft+C[a].offsetWidth/2-m)?i:a,0)})()";top="$('home').scrollTop";n=E("$('deck').children.length")
  ck('enough sheets to test',n>=3,n);g.mouse.move(590,330);g.mouse.wheel(0,-100);g.wait_for_timeout(800);ck('wheel up, next sheet',[E(at),E(top)]==[1,0],[E(at),E(top)])
  g.mouse.wheel(0,100);g.wait_for_timeout(800);ck('wheel down, back one',[E(at),E(top)]==[0,0],[E(at),E(top)])
  for _ in range(n+4):g.mouse.wheel(0,-100);g.wait_for_timeout(140)
  g.wait_for_timeout(900);ck('a fast spin stops on the last sheet',[E(at),E(top)]==[n-1,0],[E(at),n,E(top)])
  for _ in range(n+4):g.mouse.wheel(0,100);g.wait_for_timeout(140)
  ck('and back on the first, page still',E(at)<=1 and E(top)==0,[E(at),E(top)]);g.wait_for_timeout(1300);ck('  on the first one',E(at)==0,E(at))
  g.mouse.wheel(0,100);g.wait_for_timeout(500);ck('then the page scrolls down',E(top)>0,E(top))
  E("$('home').scrollTop=0");g.wait_for_timeout(300);i=E(at);h=E("$('deck').getBoundingClientRect().bottom");g.mouse.move(590,min(690,h+10));g.mouse.wheel(0,100);g.wait_for_timeout(500);ck('below the sheets it scrolls the page',E(top)>0 and E(at)==i,[E(top),E(at)])
  E("$('deck').scrollLeft=$('deck').children[1].offsetLeft+$('deck').children[1].offsetWidth/2-$('deck').clientWidth/2");g.wait_for_timeout(700);E("$('home').scrollTop=350");g.wait_for_timeout(500);g.mouse.move(590,330);i=E(at)
  for _ in range(6):g.mouse.wheel(0,-100);g.wait_for_timeout(60)
  g.wait_for_timeout(600);ck('scrolling back up does not catch on the sheets',E(at)==i==1 and E(top)==0,[E(at),i,E(top)])
  # speed: how long one notch takes to arrive, and a quick spin through several
  E("$('home').scrollTop=0;$('deck').scrollLeft=0");g.wait_for_timeout(700);g.mouse.move(590,330)
  E("window.T=0;window.t0=0;$('deck').addEventListener('wheel',()=>{t0||=performance.now()},{capture:true,once:true});(function f(){if(t0&&Math.abs($('deck').children[1].offsetLeft+$('deck').children[1].offsetWidth/2-$('deck').scrollLeft-$('deck').clientWidth/2)<4){T=performance.now()-t0;return}requestAnimationFrame(f)})()")
  g.mouse.wheel(0,-100);g.wait_for_timeout(700);ms=E("T");print('one notch ms',round(ms));ck('a flip is quick',0<ms<300,ms)
  E("$('deck').scrollLeft=0");g.wait_for_timeout(700)
  for _ in range(n-1):g.mouse.wheel(0,-100);g.wait_for_timeout(60)
  g.wait_for_timeout(350);ck('fast notches all count',E(at)==n-1,[E(at),n]);ck('snapping is back on',E("getComputedStyle($('deck')).scrollSnapType")=='x mandatory',E("getComputedStyle($('deck')).scrollSnapType"))
  E("()=>{['G','Am','C','A','Bb','Em','F#m','D'].forEach((c,i)=>Store.merge({id:'sk'+i,kind:'chords',sec:'g',title:'K'+c,artist:'',body:Array(4).fill(c+'  '+c+'\\nla la la la la').join('\\n'),added:50+i,updated:1}));dispatchEvent(new Event('library'));front()}");g.wait_for_timeout(900);k=E("[...document.querySelectorAll('.keys b')].map(b=>b.textContent)");R=['A','Bb','B','C','C#','D','Eb','E','F','F#','G','Ab'];alt={'Db':'C#','D#':'Eb','Gb':'F#','G#':'Ab','A#':'Bb'}
  o=[R.index(alt.get(x.rstrip('m'),x.rstrip('m')))*2+x.endswith('m') for x in k];ck('keys run A to G',len(k)>5 and o==sorted(o),k);print(k);g.screenshot(path='shots/st1.png')
  # the wheel over a row
  E("()=>{for(let i=0;i<16;i++)Store.merge({id:'sr'+i,kind:'chords',sec:'g',title:'Row '+i,artist:'Band '+i,body:'G  C\\nla la',added:80+i,updated:1});front.last='';front()}");g.wait_for_timeout(600)
  for q in ('.keys','[data-a]','.card[data-id]'):
   E("q=>{const s=document.querySelector('.shelf'+(q==='.keys'?q:' '+q)).closest('.shelf');window.S=s;s.scrollIntoView({block:'center'})}",q);g.wait_for_timeout(500);m=E("S.scrollWidth-S.clientWidth")
   if m<4: g.set_viewport_size({'width':420,'height':700});g.wait_for_timeout(300);E("S.scrollIntoView({block:'center'})");g.wait_for_timeout(500);m=E("S.scrollWidth-S.clientWidth")
   x=E("(()=>{const r=S.getBoundingClientRect();return [innerWidth/2,r.top+40]})()");g.mouse.move(*x);y0=E(top);g.mouse.wheel(0,-100);g.wait_for_timeout(500);a=E("S.scrollLeft");ck(f'wheel up moves along {q}',m>4 and a>min(m,150)-3 and E(top)==y0,[m,a,y0,E(top)])
   g.mouse.wheel(0,100);g.wait_for_timeout(500);ck('  down comes back',E("S.scrollLeft")<3 and E(top)==y0,E("S.scrollLeft"));g.wait_for_timeout(700);d=E("$('home').scrollHeight-$('home').clientHeight-$('home').scrollTop");g.mouse.wheel(0,100);g.wait_for_timeout(400);ck('  then the page scrolls',E(top)>y0 or d<4,[y0,E(top),d]);g.set_viewport_size({'width':1180,'height':700});g.wait_for_timeout(200)
  # shuffle
  E("$('home').scrollTop=0");N=E("mineNow().filter(s=>!empty(s)).length");firsts=set()
  for _ in range(6):g.click('#a7');firsts.add(E('cur.id'));g.click('#bk');g.wait_for_timeout(80)
  ck('shuffle opens different songs',len(firsts)>=3,firsts);ck('Back returns to the Stand',E("tabOf[sec]")=='home' and g.is_visible('#deck'));g.click('#a7');seen=[E('cur.id')]
  while g.is_enabled('#nx') and len(seen)<N+2:g.click('#nx');seen.append(E('cur.id'))
  ck('Next goes through every song once',len(seen)==len(set(seen))==N,(len(seen),len(set(seen)),N));g.click('#bk');g.set_viewport_size({'width':375,'height':812});g.wait_for_timeout(300);r=E("[$('ta').getBoundingClientRect().left,$('sect').getBoundingClientRect().right,$('metro').getBoundingClientRect().right,document.documentElement.scrollWidth]");ck('fits a phone',r[0]>=r[1]-1 and r[2]<=375 and r[3]<=375,r);g.screenshot(path='shots/st2.png');g.set_viewport_size({'width':1180,'height':700});g.wait_for_timeout(200);g.screenshot(path='shots/st3.png')
  E("openSong('sr3')");L=[]
  for _ in range(5):g.click('#nx' if g.locator('#shf').count()==0 else '#shf');L.append(E('cur.id'))
  ck('shuffling from inside a song',len(set(L))==5 and 'sr3' not in L[:1] and E('setNow.mix')==True,L);g.screenshot(path='shots/st4.png')
  g.set_viewport_size({'width':375,'height':812});g.wait_for_timeout(300)
  for how,js in (('shuffling',''),('on its own',"openSong('sr3')"),('in a folder',"openSong('sr3',{ids:['sr2','sr3','sr4'],f:'X',sec:'g'})")):
   if js:E(js);g.wait_for_timeout(200)
   r=E("[$('bk').getBoundingClientRect().right,$('ta').getBoundingClientRect().left,$('metro').getBoundingClientRect().right,document.documentElement.scrollWidth,$('mor').getBoundingClientRect().right,$('metro').getBoundingClientRect().left,$('mor').getBoundingClientRect().width]");ck(f'phone, {how}: the top fits',r[0]<=r[1]+1 and r[2]<=375 and r[3]<=375 and r[4]<=r[5] and r[6]>=40 and E("document.querySelectorAll('#ta .row2').length&&[...document.querySelectorAll('#ta,#ta .row2')].every(x=>x.scrollWidth<=x.clientWidth+1)"),r);g.screenshot(path=f'shots/st5{how[:2]}.png')
  g.click('#mor');g.click('#m16');ck('and from the menu',E('setNow.mix')==True);g.click('#bk');g.set_viewport_size({'width':1180,'height':700});g.wait_for_timeout(200)
  E("()=>{for(let i=0;i<16;i++)Store.own.delete('sr'+i);front.last='';front()}")
  # wide windows: the sheet in the middle is the one in front, and the page takes its color
  for w in (1920,1536,820):
   g.set_viewport_size({'width':w,'height':900});g.wait_for_timeout(200);E("front.last='';front()")
   for i in (0,3):
    E("i=>{const d=$('deck'),c=d.children[i];d.scrollLeft=c.offsetLeft+c.offsetWidth/2-d.clientWidth/2}",i);g.wait_for_timeout(700);r=E("()=>{const d=$('deck'),X=[...d.children].map(c=>{const r=c.getBoundingClientRect();return r.left+r.width/2-d.clientWidth/2}),i=X.reduce((a,x,k)=>Math.abs(x)<Math.abs(X[a])?k:a,0);return [i,Math.round(X[i]),i?Math.round(X[i-1]+X[i+1]):0,document.body.style.getPropertyValue('--h')===d.children[i].dataset.h,+d.children[i].style.zIndex]}");ck(f'{w} wide, sheet {i} is centered and in front',r[0]==i and abs(r[1])<2 and abs(r[2])<3 and r[3] and r[4]==20,r)
finally: srv.terminate()
