from common import *
import subprocess,time
srv=subprocess.Popen([sys.executable,os.path.join(HERE,'server.py'),'8397',ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
from playwright.sync_api import sync_playwright
def ck(n,ok,x=''): print('PASS' if ok else 'FAIL',n,x if not ok else '')
try:
 with sync_playwright() as p:
  b=p.chromium.launch()
  for nm,w,h in [('ph',390,844),('pad',1180,820)]:
    print(nm);c=b.new_context(viewport={'width':w,'height':h},service_workers='block',has_touch=True);g=c.new_page();g.on('pageerror',lambda e:print('ERR',str(e)[:300]) if 'sandboxed' not in str(e) else None);g.goto('http://localhost:8397/');g.wait_for_timeout(1000);samples(g);E=g.evaluate;cd=c.new_cdp_session(g)
    def T(t,x=0,y=0): cd.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':[] if t=='touchEnd' else [{'x':x,'y':y}]})
    def sw(x0,x1,y0=400,y1=None,n=12,hold=0,shot=None):
      y1=y0 if y1 is None else y1;T('touchStart',x0,y0)
      for k in range(1,n+1): T('touchMove',x0+(x1-x0)*k/n,y0+(y1-y0)*k/n);g.wait_for_timeout(16)
      if shot: g.screenshot(path=shot)
      if hold:
        for k in range(6): T('touchMove',x1+(k%2),y1);g.wait_for_timeout(40)
      T('touchEnd');g.wait_for_timeout(500)
    st=lambda:E("[!!cur,!$('home').hidden,['play','sv','home'].map(i=>$(i).style.transform).join('')]")
    E("openSong('st-rising-sun')");g.wait_for_timeout(300);sw(8,w*.6,shot=f'shots/sp_{nm}.png');ck('chords: back',st()==[False,True,''],st())
    E("openSong('st-rising-sun')");g.wait_for_timeout(300);sw(8,70,n=14,hold=1);ck('small slow drag stays',st()==[True,False,''],st())
    sw(8,95,n=3);ck('quick flick goes back',st()==[False,True,''],st())
    E("openSong('st-rising-sun')");g.wait_for_timeout(300);sw(200,w-10);ck('middle does nothing',st()[0]);sw(12,20,600,300);ck('scroll from the edge still scrolls',st()[0] and E("$('play').scrollTop")>60,E("$('play').scrollTop"))
    E("openSong('st-romance')");g.wait_for_timeout(1500);sw(8,w*.6);ck('score: back',st()==[False,True,''],st())
    E("go('artist','Oasis')");E("go('artist','Dominic Fike')");g.wait_for_timeout(300);sw(8,w*.6);ck('artist: back to list',E("tabOf[sec]")=='artists',E("tabOf[sec]"))
    E("go('songs')");g.wait_for_timeout(200);sw(8,w*.6);ck('nothing to go back to',E("tabOf[sec]")=='songs' and st()==[False,True,''])
    E("Tab.open(null,null)");g.wait_for_timeout(500);sw(8,w*.6);ck('tab maker: back',E("!$('home').hidden"))
    E("openSong('st-rising-sun')");g.wait_for_timeout(200);T('touchStart',10,400);T('touchEnd');g.wait_for_timeout(200);ck('tap on the edge is fine',st()==[True,False,''])
finally: srv.terminate()
