# The installed desktop app: its title bar matches the page, and with the bar hidden nothing sits under the window buttons.
from common import *
import subprocess,time,json
srv=subprocess.Popen([sys.executable,os.path.join(HERE,'server.py'),'8419',ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
from playwright.sync_api import sync_playwright
def ck(n,ok,x=''): print('PASS' if ok else 'FAIL',n,x if not ok else '')
try:
 with sync_playwright() as p:
  b=p.chromium.launch();g=b.new_context(viewport={'width':1180,'height':820},service_workers='block').new_page();g.set_default_timeout(8000);g.on('pageerror',lambda e:print('ERR',str(e)[:300]) if 'sandboxed' not in str(e) else None);g.goto('http://localhost:8419/');g.wait_for_timeout(1500);E=g.evaluate
  T="document.querySelector('meta[name=theme-color]')?.content";B="(()=>{const c=document.createElement('canvas').getContext('2d');c.fillStyle=getComputedStyle(document.body).backgroundColor;c.fillRect(0,0,1,1);return `rgb(${[...c.getImageData(0,0,1,1).data].slice(0,3).join(', ')})`})()"
  a=E(T);ck('light: bar matches the page',a==E(B),[a,E(B)]);g.emulate_media(color_scheme='dark');g.wait_for_timeout(800);d=E(T);ck('dark: bar matches the page',d==E(B) and d!=a,[d,E(B)])
  E("hue(200)");g.wait_for_timeout(1300);ck('follows the song color',E(T)==E(B) and E(T)!=d,[E(T),E(B)])
  # a hidden browser has no title bar to hide, so switch those styles on by hand
  t0=E("document.querySelector('#top').getBoundingClientRect().top");css=open(os.path.join(ROOT,'style.css'),encoding='utf8').read();q='@media(display-mode:window-controls-overlay)';g.route('**/style.css',lambda r:r.fulfill(body=css.replace(q,'@media all'),content_type='text/css'));g.reload();g.wait_for_timeout(1500)
  r=E("(()=>{const s=getComputedStyle(document.body,'::before');return [document.querySelector('#top').getBoundingClientRect().top,s.height,s.getPropertyValue('app-region')||s.getPropertyValue('-webkit-app-region')]})()");ck('no bar: buttons sit below the window controls, and the top can be dragged',q in css and t0<20 and r[0]>=33 and r[1]=='33px' and r[2]=='drag',[t0,r]);g.screenshot(path='shots/wn1.png')
  ck('the version shown is 0.N, and the hidden numbers match',E('VERSION===`0.${BUILD}`')and f"'music-stand-{E('BUILD')}'" in open(os.path.join(ROOT,'sw.js'),encoding='utf8').read(),E('VERSION'))
  ck('the installed app may hide the bar','window-controls-overlay' in json.load(open(os.path.join(ROOT,'manifest.json'),encoding='utf8')).get('display_override',[]))
finally: srv.terminate()
