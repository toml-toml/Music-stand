# The Chrome extension: one press on an Ultimate Guitar page puts that song in the app. The site and the live app are both pretend here.
from common import *
import tempfile,shutil
from playwright.sync_api import sync_playwright
def ck(n,ok,x=''): print('PASS' if ok else 'FAIL',n,x if not ok else '')
EXT=os.path.join(ROOT,'extension');U='https://tabs.ultimate-guitar.com/tab/x/';LIVE='https://toml-toml.github.io/Music-stand/'
SONG='[Verse 1]\r\n<span>G</span>        <span>G7</span>      <span>C</span>         <span>G</span>\r\nAmazing grace, how sweet the sound\r\n         <span>Em</span>       <span>D</span>\r\nThat saved a wretch like me\r\n'
def ug(route):
  s=route.request.url.split('?')[0].rsplit('/',1)[-1];t=s.rsplit('-',2)[0].replace('-',' ').title();off='official' in s
  route.fulfill(content_type='text/html',body=f'''<!DOCTYPE html><meta charset=utf-8><body><nav><div>Tabs</div><div>Courses</div></nav><h1>{t} Chords</h1><span> by <a href="#">The Testers</a></span><div>17,098 views</div><div><span>Author: someone [a] 100</span><span>1 contributor</span><span>Difficulty: Beginner</span></div><div>Capo and chords are from the live version.</div><button>Download PDF</button><div>Save</div><div>Edit</div><div>Autoscroll</div><div>Transpose</div>
  <div><span>Tuning: E A D G B E</span><span>Key: G</span><span>Capo: <button style="display:block">3rd fret</button></span></div>{'' if off else '<code><pre>'+SONG+'</pre></code>'}<div>Last update: Jan 1</div><h2>Related tabs</h2><div>Another Song Chords</div>''')
def app(route):
  f=route.request.url.split('?')[0].split('#')[0][len(LIVE):] or 'index.html';f=os.path.join(ROOT,*f.split('/'));route.fulfill(path=f) if os.path.isfile(f) else route.fulfill(status=404)
tmp=tempfile.mkdtemp()
# Extensions need the full browser, not the hidden-only one. A copy here is used first, for computers where the one in AppData won't start.
EXE=os.path.expanduser('~/.cache/music-stand-chromium/chrome-win64/chrome.exe');WHICH={'executable_path':EXE} if os.path.exists(EXE) else {'channel':'chromium'}
try:
 with sync_playwright() as p:
  c=p.chromium.launch_persistent_context(tmp,**WHICH,headless=True,viewport={'width':1180,'height':820},args=['--headless=new',f'--disable-extensions-except={EXT}',f'--load-extension={EXT}']);c.set_default_timeout(8000)
  c.route('**/*',lambda r:r.abort() if r.request.url.startswith('http') else r.continue_());c.route('https://tabs.ultimate-guitar.com/**',ug);c.route(LIVE+'**',app);c.add_init_script("if(location.host==='toml-toml.github.io')navigator.serviceWorker.register=()=>Promise.reject()")
  st=lambda g:g.locator('#music-stand-adder #say').inner_text();add=lambda g:g.locator('#music-stand-adder #add').click()
  # the app is closed: pressing the button opens it and the song still arrives. That first tab gets the real live page, before the test can step in, so it is reloaded onto the local copy
  n=c.new_page();n.goto(U+'new-song-chords-333?x=1');n.wait_for_timeout(600);n.screenshot(path='shots/ad1.png');add(n);n.wait_for_function("document.querySelector('#music-stand-adder').shadowRoot.querySelector('#say').textContent==='Added'",timeout=15000)
  a=next(x for x in c.pages if x.url.startswith(LIVE));a.reload();a.wait_for_timeout(1200);a.on('pageerror',lambda e:print('ERR',str(e)[:300]) if 'sandboxed' not in str(e) else None);E=a.evaluate
  s=E("Store.songs()");ck('app opened by itself, one song added',len(s)==1,s);s=s[0];ck('title, artist, capo, who wrote it, link',[s['title'],s['artist'],s['capo'],s.get('by'),s['src'],s['sec']]==['New Song','The Testers',3,'someone',U+'new-song-chords-333','g'],s)
  ck('only the tab, spacing kept',s['body']=='[Verse 1]\nG        G7      C         G\nAmazing grace, how sweet the sound\n         Em       D\nThat saved a wretch like me',repr(s['body']))
  n.reload();n.wait_for_timeout(700);ck('knows it is already there',st(n)=='Already in your library' and not n.locator('#music-stand-adder #add').is_visible(),st(n))
  n.goto(U+'locked-official-444');n.wait_for_timeout(600);add(n);n.wait_for_timeout(700);ck('an official page says why not','Official' in st(n) and E("Store.songs().length")==1,st(n))
  # editing something in the app is not interrupted
  E("editor(null)");a.wait_for_timeout(200);n.goto(U+'second-song-chords-555');n.wait_for_timeout(600);add(n);n.wait_for_timeout(700);ck('does not interrupt the app',st(n)=='Added' and E("$('dlg').open&&!cur&&Store.songs().length===2"),[st(n),E("[$('dlg').open,!!cur,Store.songs().length]")]);E("$('dlg').close()");n.close()
  # Fill In: each press fills the right song and moves on to the next page
  E("u=>{[['one',1],['two',2],['three',3]].forEach(([t,i])=>Store.merge({id:'ug90'+i,kind:'chords',sec:'g',title:'Fill '+t,artist:'The Testers',body:'',capo:0,tempo:0,fav:false,added:10-i,srcType:'Chords',src:u+'fill-'+t+'-chords-90'+i,updated:3}));dispatchEvent(new Event('library'))}",U)
  with c.expect_page() as w: E("Fill.start()")
  w=w.value;w.wait_for_timeout(900);a.screenshot(path='shots/ad2.png');ck('app explains the button','Add to Music Stand' in a.inner_text('#fk'),a.inner_text('#fk'));ck('shows how many are left',st(w)=='3 to go',st(w));w.screenshot(path='shots/ad3.png')
  add(w);w.wait_for_url('**/fill-two-*');w.wait_for_timeout(700);ck('first one filled, next page opened',E("[!!Store.get('ug901').body,!!Store.get('ug902').body,cur.id]")==[True,False,'ug902'] and st(w)=='2 to go',[E("cur.id"),st(w)])
  w.locator('#music-stand-adder #next').click();w.wait_for_url('**/fill-three-*');w.wait_for_timeout(700);ck('skip moves on',E("[!!Store.get('ug902').body,cur.id]")==[False,'ug903'],E("cur.id"))
  ck('no duplicates',E("Store.songs().length")==5);add(w);a.wait_for_timeout(1500);ck('last one filled, and it finishes',E("[!!Store.get('ug903').body,Fill.on]")==[True,False],E("[Store.get('ug903').body,Fill.on]"))
  c.close()
finally: shutil.rmtree(tmp,ignore_errors=True)
