# The owner's to-do list: add, move, edit, delete, paste a list, kept after a reload, and hidden from friends.
from common import *
import subprocess,time
srv=subprocess.Popen([sys.executable,os.path.join(HERE,'server.py'),'8417',ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
from playwright.sync_api import sync_playwright
def ck(n,ok,x=''): print('PASS' if ok else 'FAIL',n,x if not ok else '')
try:
 with sync_playwright() as p:
  b=p.chromium.launch();c=b.new_context(viewport={'width':390,'height':844},service_workers='block',reduced_motion='reduce');g=c.new_page();g.set_default_timeout(8000);g.on('pageerror',lambda e:print('ERR',str(e)[:300]) if 'sandboxed' not in str(e) else None);g.goto('http://localhost:8417/');g.wait_for_timeout(1500);E=g.evaluate
  n0=E("Store.songs().length");g.click('#a5');g.click('#s10');g.fill('#tdi','Reading practice');g.click('#tdf .cta');g.fill('#tdi','<b>Loop volume</b>');g.press('#tdi','Enter')
  ck('adds, in order, as plain text',E("[...document.querySelectorAll('#tdl [data-e]')].map(x=>x.textContent)")==['Reading practice','<b>Loop volume</b>'])
  E("()=>{const d=new DataTransfer();d.setData('text','- one\\n2. two\\n\\n• three');$('tdi').dispatchEvent(new ClipboardEvent('paste',{clipboardData:d,cancelable:true,bubbles:true}))}");ck('a pasted list becomes lines',E("Todo.at('add').map(r=>r.todo).slice(2)")==['one','two','three'],E("Todo.at('add').map(r=>r.todo)"))
  g.click('#tdt [data-v="bug"]');g.fill('#tdi','Notes double');g.press('#tdi','Enter');g.click('#tdl [data-m]');ck('a started bug moves and stays marked',E("[Todo.at('bug').length,Todo.at('now').map(r=>r.bug)]")==[0,[True]])
  g.click('#tdt [data-v="now"]');g.click('#tdl [data-m]');ck('then done',E("Todo.at('done').length")==1)
  g.click('#tdt [data-v="add"]');g.click('#tdl [data-e]');g.fill('#tde','Reading practice, one hand');g.click('#tdm [data-v="now"]');g.click('#tds');ck('edit and move',E("Todo.at('now').map(r=>r.todo)")==['Reading practice, one hand'])
  g.screenshot(path='shots/td1.png');g.click('#tdl [data-e]');g.click('#tdx');a=E("Todo.at('now').length");g.click('#toast button');ck('delete and undo',[a,E("Todo.at('now').length")]==[0,1])
  g.click('#tdt [data-v="add"]');g.wait_for_timeout(200);g.screenshot(path='shots/td2.png');ck('fits a phone',E("document.documentElement.scrollWidth")==390);ck('not mixed in with songs',E("Store.songs().length")==n0)
  ck('copies as text',E("Todo.text()").startswith('Ideas\n- <b>Loop volume</b>\n- one'),E("Todo.text()"))
  g.wait_for_timeout(300);g.reload();g.wait_for_timeout(1500);ck('kept after a reload',E("['add','now','bug','done'].map(s=>Todo.at(s).length)")==[4,1,0,1])
  E("be(join2('Jake'))");g.wait_for_timeout(300);g.click('#a5');ck('a friend never sees it',E("!$('s10')&&(Todo.show(),!$('tdb'))"))
finally: srv.terminate()
