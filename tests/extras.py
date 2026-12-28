# Reading practice, the yearly recap, inspiration links and songwriting.
from common import *
import subprocess,time,re
MIDI=re.search(r'MIDI="""(.*?)"""',open('gear.py',encoding='utf8').read(),re.S)[1]
srv=subprocess.Popen([sys.executable,os.path.join(HERE,'server.py'),'8422',ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
from playwright.sync_api import sync_playwright
def ck(n,ok,x=''): print('PASS' if ok else 'FAIL',n,x if not ok else '')
try:
 with sync_playwright() as p:
  b=p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required']);c=b.new_context(viewport={'width':1180,'height':820},reduced_motion='reduce',service_workers='block');c.add_init_script(MIDI);out=[]
  c.route('**/*',lambda r:r.continue_() if 'localhost' in r.request.url else (out.append(r.request.url),r.fulfill(json={'results':[{'primaryGenreName':'Folk'}]}) if 'itunes' in r.request.url else r.fulfill(body='<p>video</p>',content_type='text/html') if 'embed' in r.request.url else r.abort())[1])
  g=c.new_page();g.set_default_timeout(8000);g.on('pageerror',lambda e:print('ERR',str(e)[:300],(e.stack or '')[:300]) if 'sandboxed' not in str(e) else None);g.goto('http://localhost:8422/');g.wait_for_timeout(1200);samples(g);E=g.evaluate
  # ---- phrases
  r=E("""()=>PHRASES.map(l=>{for(let k=0;k<60;k++){const N=Phrases.make(l),all=l.clef==='grand'?l.q.flat():l.q,M=all.map(q=>q.m);for(const b of [0,1])if(Math.abs(N.filter(n=>n.bar===b).reduce((a,n)=>a+n.d,0)-4)>1e-9)return l.id+' bar length';if(N.some(n=>!M.includes(n.m)))return l.id+' note outside';if(l.clef==='grand'&&N.some(n=>(n.bar===0)!==(n.m>=60)))return l.id+' wrong hand'}return ''}).filter(Boolean)""");ck('every made-up phrase is two full bars of allowed notes',r==[],r)
  E("ls.set('phbpm',100);sec='p';go('learn')");g.click('[data-ph="3"]');g.wait_for_timeout(500)
  PLAY="""async f=>{const wait=ms=>new Promise(r=>setTimeout(r,ms));$('phg').click();const P=Phrases.now;for(const n of P.N){while(P.c&&P.c.now()<n.b+f.late)await wait(3);Phrases.hit(n.m+f.up)}while(!P.over)await wait(20);await wait(50);return [P.pct,$('phy').textContent,prog.ph4||0,ls.get('phbpm')]}"""
  r=E(PLAY,{'late':0,'up':0});ck('played right and in time',r[0]==100 and r[2]==1 and r[3]==104,r);g.screenshot(path='shots/ph1.png')
  r=E(PLAY,{'late':.35,'up':0});ck('right notes but late',40<=r[0]<=60 and 'behind' in r[1] and r[2]==1,r)
  r=E(PLAY,{'late':0,'up':12});ck('wrong notes',r[0]==0 and r[2]==1,r);g.click('#phn');g.wait_for_timeout(100);ck('a new phrase starts clean',g.locator('.phn.ok,.phn.no').count()==0);g.click('#bk')
  # ---- recap
  E("""()=>{const y=new Date().getFullYear(),L=Store.songs().slice(0,3),P={};[[L[0].id,'03',5],[L[0].id,'04',4],[L[1].id,'04',6],[L[2].id,'09',1]].forEach(([s,m,n])=>P[`a|m|${y}${m}|${s}`]=n);P[`b|m|${y}04|${L[0].id}`]=2;P[`a|m|${y-1}04|${L[0].id}`]=50;[['0301',900],['0302',1200],['0303',3000],['0410',700]].forEach(([d,s])=>P[`a|d|${y}${d}`]=s);P[`a|d|${y}0605`]=20;P[`a|x|${L[2].id}`]=4;L.forEach(s=>{const o=Store.get(s.id);o.artist='Traditional Player'});Store.own.set('gear-plays',{id:'gear-plays',kind:'gear',prog:P,updated:1})}""")
  r=E("""()=>{const y=String(new Date().getFullYear()),R=Recap.sums(y);return {top:R.T.map(x=>x.n),plays:R.plays,days:R.D.length,streak:R.best.n,big:R.big[1],months:R.mplays,quick:R.quick.n,years:Recap.years().length,secs:R.secs}}""")
  ck('the numbers add up over devices, this year only',r['top']==[11,6,1] and r['plays']==18 and r['days']==4 and r['streak']==3 and r['big']==3000 and r['months'][3]==12 and r['quick']==4 and r['years']==2 and r['secs']==5820,r)
  E("go('stand')");g.wait_for_timeout(300);g.click('#a5');g.click('#s11');g.wait_for_selector('.rcd');n=g.locator('.rcd i').count();txt=''
  for i in range(n): txt+=g.inner_text('.rcw')+'\n';ck(f'card {i+1} fits',E("(()=>{const w=document.querySelector('.rcw');return w.scrollHeight<=w.clientHeight+2&&w.scrollWidth<=w.clientWidth+2})()")) if i in (3,4,n-1) else None;g.keyboard.press('ArrowRight')
  ck('genres, streak and month cards',all(s in txt for s in ('Mostly Folk','days in a row','April Was','97')),txt)
  g.wait_for_timeout(500)
  with g.expect_download() as D: g.click('#rcs')
  ck('picture saves',D.value.suggested_filename.endswith('.png') and os.path.getsize(D.value.path())>3e4);g.keyboard.press('Escape');ck('closes',g.locator('#rcp').count()==0)
  # ---- inspiration
  T={'https://www.instagram.com/reel/Cabc_1-3/?igsh=zz':'https://www.instagram.com/reel/Cabc_1-3/embed/','look https://youtu.be/dQw4w9WgXcQ?si=1':'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ','https://www.youtube.com/shorts/dQw4w9WgXcQ':'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ','https://www.tiktok.com/@a/video/7123456':'https://www.tiktok.com/embed/v2/7123456','https://example.com/x':'','no link':None}
  r=E("L=>L.map(t=>Inspo.read(t)?.embed??null)",list(T));ck('reads links from Instagram, YouTube and TikTok',r==list(T.values()),r);ck('no odd links',E("Inspo.read('javascript:alert(1)')")is None)
  sid=E("Store.songs().find(s=>s.title==='Amazing Grace').id");E("i=>openSong(i)",sid);g.click('#mor');g.click('#m13');out.clear();g.fill('#ini',list(T)[0]);g.click('#inf .cta');g.wait_for_timeout(200)
  ck('kept with the song, and nothing loads by itself',E("i=>Inspo.of(i).length",sid)==1 and not any('instagram' in u for u in out),out);g.click('#inl [data-a=show]');g.wait_for_timeout(400);ck('Show plays it here',any('instagram.com/reel/Cabc_1-3/embed' in u for u in out),out);g.screenshot(path='shots/in1.png')
  g.fill('#ini',list(T)[0]);g.click('#inf .cta');ck('not added twice',E("Inspo.count")==1);g.click('#ex');ck('the song shows it has one',g.is_visible('#inb'));g.click('#inb');g.click('#inl [data-a=x]');ck('removed',E("Inspo.count")==0 and g.locator('#inb').count()==0);E("document.querySelector('#toast button').click()");ck('undo',E("Inspo.count")==1);ck('it syncs like a song',E("[...Store.own.values()].some(r=>r.link&&r.updated>1)"));g.click('#ex');g.click('#bk')
  # ---- songwriting
  E("sec='g';go('songs')");g.wait_for_timeout(200);g.click('[data-pn]');g.click('#pnn');g.fill('#pn1','Night Drive');g.click('#pnb');g.click('.pns [data-s=Verse]');g.keyboard.type('Headlights on the water\nNobody around');v=g.input_value('#pnb');ck('section headings',v.startswith('[Verse 1]\nHeadlights'),v)
  at=lambda w:E("w=>{const T=$('pnb'),i=T.value.indexOf(w)+1;T.focus();T.setSelectionRange(i,i)}",w)
  at('Headlights');g.click('#pnc [data-c="G"]');at('water');g.click('#pnc [data-c="C"]');at('around');g.click('#pnc [data-c="D"]');L=g.input_value('#pnb').split('\n')
  ck('chords land over the word',L[1].index('G')==0 and L[1].index('C')==L[2].index('water') and L[3].index('D')==L[4].index('around'),L);at('water');g.click('#pnc [data-c="Em"]');L=g.input_value('#pnb').split('\n');ck('a new chord replaces the old one there',L[1].split()==['G','Em'],L)
  g.screenshot(path='shots/pen1.png');g.select_option('#pn3','9m');ck('chords follow the key',g.locator('#pnc button').first.inner_text()=='Am',g.inner_text('#pnc'));g.wait_for_timeout(700);r=E("Store.songs().find(s=>s.title==='Night Drive')");ck('saves by itself',bool(r) and r['own'] and r['body'].count('\n')==4,r)
  g.click('#pn6');g.wait_for_timeout(500);ck('opens as a normal chord sheet',E("cur?.title")=='Night Drive');g.click('#mor');g.click('#m14');ck('and back to writing',g.input_value('#pn1')=='Night Drive');g.click('#bk');ck('listed under Ideas','Night Drive' in g.inner_text('#play') and 'Ideas' in g.inner_text('#play'));n0=E("Store.songs().length");g.click('#pnn');g.wait_for_timeout(100);g.click('#bk');ck('an empty one isn’t kept',E("Store.songs().length")==n0)
finally: srv.terminate()
