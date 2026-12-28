# Browsers with no service worker, such as MIDIWeb on the iPad: the update button is there, and an update replaces every file at once.
from common import *
import subprocess,time,re
srv=subprocess.Popen([sys.executable,os.path.join(HERE,'server.py'),'8424',ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
from playwright.sync_api import sync_playwright
def ck(n,ok,x=''): print('PASS' if ok else 'FAIL',n,x if not ok else '')
now=int(re.search(r'BUILD = (\d+)',open(os.path.join(ROOT,'start.js'),encoding='utf8').read())[1]);old={'on':True};got=[]
def start(r):
 t=open(os.path.join(ROOT,'start.js'),encoding='utf8').read();r.fulfill(content_type='text/javascript',body=t.replace(f'BUILD = {now}',f'BUILD = {now-1}') if old['on'] else t)
try:
 with sync_playwright() as p:
  c=p.chromium.launch().new_context(viewport={'width':1180,'height':820},reduced_motion='reduce');c.add_init_script("delete Navigator.prototype.serviceWorker");c.route('**/*',lambda r:r.continue_() if 'localhost' in r.request.url else r.abort());c.route('**/start.js',start)
  g=c.new_page();g.set_default_timeout(8000);g.on('pageerror',lambda e:print('ERR',str(e)[:300]) if 'sandboxed' not in str(e) else None);g.on('request',lambda r:got.append(r.url.split('/')[-1]));g.goto('http://localhost:8424/');g.wait_for_timeout(1500);E=g.evaluate
  ck('no service worker here',E("!('serviceWorker' in navigator)"));ck('running the old version',E('BUILD')==now-1)
  g.wait_for_selector('#toast button');ck('says a new version is ready','new version' in g.inner_text('#toast'),g.inner_text('#toast'))
  got.clear();old['on']=False;g.click('#a5');ck('the button is there',g.locator('#s9').is_visible());g.click('#s9');g.wait_for_function(f'typeof BUILD!=="undefined"&&BUILD==={now}',timeout=20000);g.wait_for_timeout(800)
  ck('every file was fetched again',all(f in got for f in ('app.js','cloud.js','style.css','plays.js')),got);g.click('#a5');g.click('#s9');g.wait_for_timeout(500);ck('then up to date','up to date' in g.inner_text('#s9l'),g.inner_text('#s9l'))
  # some files new, some old: it notices, and gets them all
  E("ls.set('whole',1)");got.clear();g.reload();g.wait_for_selector('#toast button',timeout=15000);ck('a mix of old and new files is noticed','app.js' in got and E("ls.get('whole')")==now,E("ls.get('whole')"));g.reload();g.wait_for_timeout(1500);ck('and only once',g.locator('#toast button').count()==0 or not g.locator('#toast button').is_visible())
  # the page for a device too old to do that
  E("ls.set('whole',1);Store.save({id:'skeep',kind:'chords',sec:'g',title:'Keep me',body:'G C D'})");g.wait_for_timeout(300);got.clear();g.goto('http://localhost:8424/fresh.html');g.wait_for_url('http://localhost:8424/',timeout=20000);g.wait_for_timeout(1500);ck('fresh.html gets every file and opens the app, songs kept','start.js' in got and E("BUILD")==now and E("ls.get('whole')")==now and E("!!Store.get('skeep')"))
finally: srv.terminate()
