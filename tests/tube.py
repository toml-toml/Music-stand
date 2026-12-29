# Playing a song from YouTube: choosing the video, changing it, the player's buttons. YouTube itself is pretend.
from common import *
import subprocess,time
srv=subprocess.Popen([sys.executable,os.path.join(HERE,'server.py'),'8431',ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
from playwright.sync_api import sync_playwright
def ck(n,ok,x=''): print('PASS' if ok else 'FAIL',n,x if not ok else '')
FAKE="""<body style="background:#234"><script>window.got=[];onmessage=e=>{const m=JSON.parse(e.data);got.push(m);if(m.event==='listening')parent.postMessage(JSON.stringify({event:'infoDelivery',info:{currentTime:42,duration:243}}),'*')}</script>"""
A='https://youtu.be/dQw4w9WgXcQ?si=x&t=83';B='https://www.youtube.com/live/abcdefghijk?feature=share'
try:
 with sync_playwright() as p:
  b=p.chromium.launch();c=b.new_context(viewport={'width':1180,'height':820},reduced_motion='reduce',service_workers='block',permissions=['clipboard-read','clipboard-write']);out=[]
  c.route('**/*',lambda r:r.continue_() if 'localhost' in r.request.url.split('?')[0] else (out.append(r.request.url),r.fulfill(body=FAKE,content_type='text/html') if '/embed/' in r.request.url else r.abort())[1])
  g=c.new_page();g.set_default_timeout(8000);g.on('pageerror',lambda e:print('ERR',str(e)[:300]) if 'sandboxed' not in str(e) else None);g.goto('http://localhost:8431/');g.wait_for_timeout(1200);samples(g);E=g.evaluate
  r=E("L=>L.map(t=>{const y=Tube.read(t);return y&&y.v+' '+y.t})",[A,B,'youtube.com/watch?v=dQw4w9WgXcQ&t=1m5s','https://music.youtube.com/watch?v=dQw4w9WgXcQ&list=x','https://www.instagram.com/reel/abc/','hello',''])
  ck('reads every kind of link, with its start time',r==['dQw4w9WgXcQ 83','abcdefghijk 0','dQw4w9WgXcQ 65','dQw4w9WgXcQ 0',None,None,None],r)
  sid=E("Store.songs().find(s=>s.title==='Amazing Grace').id");E("i=>openSong(i)",sid);ck('nothing loads by itself',not any('youtube' in u for u in out),out)
  g.click('#ytn');h=g.eval_on_selector_all('.ytf a','L=>L.map(a=>a.href)');ck('searches for the original, acoustic and live',len(h)==3 and all('Amazing%20Grace' in x for x in h) and h[1].endswith('acoustic') and h[2].endswith('live'),h);g.screenshot(path='shots/yt1.png')
  E("navigator.clipboard.writeText('not a link')");g.click('#ytp');ck('a wrong link is refused',g.is_visible('#ytg') and not E("cur.yt"));E("t=>navigator.clipboard.writeText(t)",A);g.click('#ytp');g.wait_for_selector('#yt iframe');g.wait_for_timeout(400)
  ck('Paste saves it, plays from the right place, and learns the length',E("i=>Store.get(i).yt",sid)=={'v':'dQw4w9WgXcQ','t':83,'d':243} and 'start=83' in out[-1] and 'autoplay=1' in out[-1],out[-1:]);ck('big enough for YouTube',g.locator('#yt iframe').bounding_box()['height']>=200);g.screenshot(path='shots/yt2.png')
  fr=next(f for f in g.frames if '/embed/' in f.url);g.click('#yts');g.click('#ytr');g.wait_for_timeout(200);r=[(m['func'],m['args']) for m in fr.evaluate('got') if m.get('func')];ck('speed and back 5 seconds',('setPlaybackRate',[.75]) in r and ('seekTo',[37,True]) in r and g.inner_text('#yts')=='75%',r)
  x=g.locator('.ytb .grow').bounding_box();X,Y=x['x']+x['width']/2,x['y']+x['height']/2;g.mouse.move(X,Y);g.mouse.down();g.mouse.move(X-300,Y-200,steps=4);g.mouse.move(-900,-900,steps=4);g.mouse.up();q=g.locator('#yt').bounding_box();k=g.locator('#bk').bounding_box();ck('drags, stays on the screen and off the top buttons',0<=q['x']<20 and k['y']+k['height']<=q['y']<140,(q,k))
  fr.evaluate("parent.postMessage(JSON.stringify({event:'onError',info:150}),'*')");g.wait_for_timeout(150);ck('says when a video can’t play here',g.is_visible('#yte'))
  # the page's own scrolling
  dist=E("$('play').scrollHeight-$('play').clientHeight");E("$('play').scrollTop=0");ck('Scroll starts at 100% of the video',g.inner_text('.spn')=='100%',g.inner_text('.spn'));g.click('#t1')
  def rate():
    a=E("()=>new Promise(r=>requestAnimationFrame(t=>r([t,$('play').scrollTop])))");g.wait_for_timeout(2500);b=E("()=>new Promise(r=>requestAnimationFrame(t=>r([t,$('play').scrollTop])))");return (b[1]-a[1])/(b[0]-a[0])*1000
  v=rate();ck('it would reach the bottom as the video ends',abs(v-dist/160)<max(.5,dist/160*.12),(v,dist/160,dist));[g.keyboard.press('+') for _ in range(20)];ck('plus speeds it up',g.inner_text('#t3')=='Speed 200%' and E("Tube.of(cur).p")==2,g.inner_text('#t3'));w=rate();ck('  for real',1.6<w/v<2.4,(v,w))
  [g.keyboard.press('-') for _ in range(24)];ck('minus slows it down',g.inner_text('#t3')=='Speed 80%',g.inner_text('#t3'));g.click('#t4');ck('and so do the buttons',g.inner_text('#t3')=='Speed 85%');g.click('#t1');ck('kept with the song',g.inner_text('.spn')=='85%' and E("i=>Store.get(i).yt.p",sid)==.85);g.keyboard.press('Control+=');ck('zooming the browser is left alone',E("Tube.of(cur).p")==.85)
  # another version
  g.click('#ytc');ck('Change shows the link it has','dQw4w9WgXcQ' in g.input_value('#yti'));g.fill('#yti',B);g.click('#ytp');g.wait_for_timeout(400);ck('a live version replaces it, back at 100%',E("i=>[Store.get(i).yt.v,Store.get(i).yt.p||1]",sid)==['abcdefghijk',1] and 'abcdefghijk' in g.get_attribute('#yt iframe','src'))
  g.click('#fav');ck('starring the song keeps the video',E("i=>Store.get(i).yt?.v",sid)=='abcdefghijk');g.click('#bk');ck('leaving the song stops it',g.locator('#yt').count()==0)
  E("i=>openSong(i)",sid);g.click('#ytn');g.wait_for_selector('#yt iframe');ck('next time it just plays','abcdefghijk' in g.get_attribute('#yt iframe','src'));g.click('#ytn');ck('the button also closes it',g.locator('#yt').count()==0)
  g.click('#mor');g.click('#m15');g.click('#ytx');ck('removed',not E("i=>Store.get(i).yt",sid));E("document.querySelector('#toast button').click()");ck('undo',E("i=>Store.get(i).yt?.v",sid)=='abcdefghijk')
  o=E("i=>Store.songs().find(s=>s.id!==i).id",sid);g.click('#ytn');g.wait_for_selector('#yt');E("i=>openSong(i)",o);ck('another song stops it',g.locator('#yt').count()==0)
  ck('a song without a video keeps its plain speed',g.inner_text('.spn')=='8');g.keyboard.press('+');ck('  and plus works there too',g.inner_text('.spn')=='9' and E('cur.speed')==9)
  g.set_viewport_size({'width':375,'height':812});E("i=>openSong(i)",sid);g.click('#ytn');g.wait_for_selector('#yt');g.wait_for_timeout(300);q=g.locator('#yt').bounding_box();m=g.locator('#mor').bounding_box();ck('fits a phone',q['x']>=0 and q['x']+q['width']<=375 and m['x']+m['width']<=375 and E("document.documentElement.scrollWidth")<=375,(q,m));g.screenshot(path='shots/yt3.png')
  E("i=>openSong(i,{ids:Store.songs().filter(s=>Store.secOf(s)===Store.secOf(Store.get(i))).map(s=>s.id),f:null,sec:'g'})",sid);g.wait_for_timeout(300);m=g.locator('#mor').bounding_box();k=g.locator('#bk').bounding_box();ck('the top still fits in a folder',m['x']+m['width']<=375 and k['x']>=0 and k['x']+k['width']<=g.locator('#ta').bounding_box()['x']+1,(m,k));g.screenshot(path='shots/yt4.png')
finally: srv.terminate()
