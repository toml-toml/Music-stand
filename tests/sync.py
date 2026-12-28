from common import *
import subprocess,time,json,hashlib,base64,re
from playwright.sync_api import sync_playwright
srv=subprocess.Popen([sys.executable,os.path.join(HERE,'server.py'),'8271',ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
# a small stand-in for GitHub's git API
B={};T={};C={};G={'ref':None,'private':True,'key':'github_pat_good0123456789','log':[],'race':None}
h=lambda k,b:hashlib.sha1(k.encode()+b' %d\0'%len(b)+b).hexdigest()
def blob(b):s=h('blob',b);B[s]=b;return s
def mk(tree):s=h('tree',json.dumps(tree,sort_keys=True).encode());T[s]=tree;return s
def commit(t,p,m):s=h('commit',json.dumps([t,p,m,len(C)]).encode());C[s]=(t,p,m);return s
def gh(route):
 r=route.request;hd={'access-control-allow-origin':'*','access-control-allow-headers':'authorization,content-type','access-control-allow-methods':'*'}
 J=lambda c,o:route.fulfill(status=c,headers=hd,json=o)
 if r.method=='OPTIONS':return route.fulfill(status=204,headers=hd)
 p=re.sub(r'^https://api.github.com/repos/[^/]+/[^/?]+','',r.url);G['log'].append(r.method+' '+p[:30])
 if r.headers.get('authorization')!='Bearer '+G['key']:return J(401,{'message':'Bad credentials'})
 if 'missing' in r.url:return J(404,{'message':'Not Found'})
 d=json.loads(r.post_data) if r.post_data else {}
 if p=='':return J(200,{'private':G['private'],'default_branch':'main'})
 if p.startswith('/contents/'):t=mk({p[10:]:blob(base64.b64decode(d['content']))});G['ref']=commit(t,[],d['message']);return J(201,{})
 if not G['ref']:return J(409,{'message':'Git Repository is empty.'})
 if p=='/git/ref/heads/main':return J(200,{'object':{'sha':G['ref']}})
 if p.startswith('/git/commits/'):return J(200,{'tree':{'sha':C[p[13:]][0]}})
 if p.startswith('/git/trees/'):return J(200,{'tree':[{'path':k,'type':'blob','sha':v} for k,v in T[p[11:51]].items()]})
 if p=='/git/blobs':return J(201,{'sha':blob(base64.b64decode(d['content']))})
 if p.startswith('/git/blobs/'):return route.fulfill(status=200,headers=hd,body=B[p[11:]])
 if p=='/git/trees':
  t=dict(T[d['base_tree']])
  for e in d['tree']:
   if 'content' in e:t[e['path']]=blob(e['content'].encode())
   elif e['sha'] is None:
    if e['path'] not in t:return J(422,{'message':'GitRPC::BadObjectState'})
    del t[e['path']]
   else:assert e['sha'] in B;t[e['path']]=e['sha']
  return J(201,{'sha':mk(t)})
 if p=='/git/commits':return J(201,{'sha':commit(d['tree'],d['parents'],d['message'])})
 if p.startswith('/git/refs/'):
  if G['race']:f=G['race'];G['race']=None;f()
  if C[d['sha']][1]!=[G['ref']]:return J(422,{'message':'Update is not a fast forward'})
  G['ref']=d['sha'];return J(200,{})
 J(500,{'message':p})
try:
 with sync_playwright() as p:
  b=p.chromium.launch();W=[]
  def dev(n,w,hh):
   c=b.new_context(viewport={'width':w,'height':hh},reduced_motion='reduce',service_workers='block');c.route('https://api.github.com/**',gh);g=c.new_page();g.set_default_timeout(8000);g.on('pageerror',lambda e:print('ERR',n,str(e)[:200],(e.stack or '')[:200]));g.goto('http://localhost:8271/');g.wait_for_timeout(1800);return g
  def open_(g):g.evaluate("go('home')");g.click('#a5');g.click('#s4')
  def conn(g,key='good',repo='me/music-stand-library'):open_(g);key='github_pat_'+key+'0123456789';g.evaluate("ls.set('cstep','join');Cloud.panel();document.querySelector('.alt').open=true");g.fill('#ck',key);g.fill('#cr',repo);g.click('#cc');g.wait_for_timeout(1500)
  sy=lambda g:(g.evaluate('Cloud.sync()'),g.wait_for_timeout(250))
  mine="Store.songs().filter(s=>!s.id.startsWith('st-')).map(s=>s.title).sort()"
  pc=dev('pc',1280,800);pad=dev('pad',1180,820);ph=dev('phone',393,852)
  for i in range(30):pc.evaluate("i=>Store.save({id:'spc'+i,sec:'g',title:'PC '+i,artist:'',kind:'chords',body:'G C\\nla é ♭'})",i)
  pad.evaluate("Store.save({id:'st-ode',sec:'p',title:'Ode to Joy',artist:'',kind:'chords',body:'C'});Store.save({id:'spad1',sec:'p',title:'Pad song',artist:'',kind:'chords',body:'Am'});Store.addTo('Gig',['spad1','st-ode'])")
  open_(pc);pc.wait_for_timeout(300);pc.screenshot(path='shots/s0.png');pc.click('#ex');open_(ph);ph.wait_for_timeout(300);ph.screenshot(path='shots/s1.png');ph.click('#ex')
  conn(pc,'wrong');print('bad key  :',pc.inner_text('#ce'));pc.click('#ex');conn(pc,repo='me/missing');print('no repo  :',pc.inner_text('#ce'));pc.click('#ex');G['private']=False;conn(pc);print('public   :',pc.inner_text('#ce'));G['private']=True;pc.click('#ex')
  n=len(G['log']);conn(pc);print('connected:',pc.inner_text('#cst'),'| requests',len(G['log'])-n,'| commits',len(C));pc.screenshot(path='shots/s2.png');pc.click('#ex')
  conn(pad);pad.click('#ex');conn(ph);ph.click('#ex');sy(pc)
  print('counts',[len(g.evaluate(mine)) for g in (pc,pad,ph)],'| folders',[g.evaluate("Store.inFolder('Gig').map(s=>s.title)") for g in (pc,pad,ph)])
  n=len(G['log']);sy(pc);sy(pad);print('idle requests each',(len(G['log'])-n)/2,G['log'][n:])
  # add on the computer the normal way, with files, and wait for it to send itself
  pc.evaluate("go('songs')");pc.click('#a3');pc.set_input_files('#file',['files/r.gp','files/x.pdf']);pc.wait_for_timeout(5000);print('auto-sent:',C[G['ref']][2],[k for k in T[C[G['ref']][0]] if k.startswith('files')])
  pad.evaluate("dispatchEvent(new Event('online'))");pad.wait_for_timeout(2500);print('iPad got',[x for x in pad.evaluate(mine) if x in 'rx'],'files on device',pad.evaluate("Store.fileIds().then(x=>x.filter(k=>!k.startsWith('img:')).length)"))
  same="""async()=>{const o={};for(const s of Store.songs().filter(s=>s.parts))o[s.title]=(await Store.fileFor(s)).length+(await Store.fileFor(s)).slice(0,24);return JSON.stringify(o)}""";print('files identical',pc.evaluate(same)==pad.evaluate(same))
  pad.context.set_offline(True);pad.reload if 0 else None;pad.evaluate("openSong(Store.songs().find(s=>s.title==='r').id)");pad.wait_for_timeout(2500);print('opens offline',pad.evaluate("$('score').style.opacity"))
  pad.evaluate("go('home');Store.save({...Store.get('spc3'),title:'Edited offline'});Store.order('Gig',['st-ode','spad1'])");pad.wait_for_timeout(3000);print('offline status:',pad.evaluate('Cloud.status()'))
  pc.evaluate("Store.save({...Store.get('spc4'),deleted:true});Store.save({...Store.get(Store.songs().find(s=>s.title==='x').id),deleted:true})");sy(pc)
  pad.context.set_offline(False);pad.wait_for_timeout(2500);sy(pad);sy(pc);sy(ph)
  print('after offline',[g.evaluate("[Store.get('spc3').title,Store.get('spc4'),Store.songs().some(s=>s.title==='x'),Store.inFolder('Gig')[0].title]") for g in (pc,pad,ph)],'| pdf removed from repo',len([k for k in T[C[G['ref']][0]] if k.startswith('files')]))
  # two devices saving at the same instant
  def other():
   r=dict(T[C[G['ref']][0]]);r['songs/srace.json']=blob(json.dumps({'id':'srace','sec':'g','title':'Raced','kind':'chords','body':'E','updated':int(time.time()*1000)}).encode());G['ref']=commit(mk(r),[G['ref']],'other')
  G['race']=other;pc.evaluate("Store.save({...Store.get('spc5'),title:'Same moment'})");sy(pc);pc.wait_for_timeout(2500);sy(pad);print('collision',[g.evaluate("[Store.get('spc5').title,Store.get('srace')?.title]") for g in (pc,pad)])
  # lesson progress from two devices adds up, even when the one that is behind saved last
  pc.evaluate("prog={rh:12,keys:4};saveProg()");pad.evaluate("prog={rh:3,treble:5};saveProg()")
  for g in (pc,pad,pc,ph,pad):sy(g)
  L=[g.evaluate("[prog.keys,prog.rh,prog.treble]") for g in (pc,pad,ph)];print('PASS' if L==[[4,12,5]]*3 else 'FAIL','lesson progress adds up',L)
  G['key']='rotated';sy(pad);print('expired key:',pad.inner_text('#toast'),'| songs kept',len(pad.evaluate(mine)));G['key']='github_pat_good0123456789';sy(pad);print('recovers:',pad.evaluate('Cloud.status()'))
  G['key']='github_pat_good0123456789';k=json.dumps({x:B[x].decode('latin1') for x in B});print('key in repo:', 'github_pat' in ''.join(m[2] for m in C.values()) or 'ckey' in k)
  pc.evaluate("Store.save({...Store.get('spc6'),artist:'Nobody',art:{none:Date.now()}})");sy(pc);n0=len(C)
  for _ in range(4):
   for g in (pad,pc,ph):sy(g)
  print('no-cover loop, extra commits:',len(C)-n0,pad.evaluate("!!Store.get('spc6').art.none"))
  # the browser loses the songs but keeps its notes about them (MIDIWeb on the iPad), or goes back to an older copy: everything comes back, and nothing old is sent
  want=pc.evaluate(mine);ttl=pc.evaluate("Store.get('spc7').title");pad.evaluate("()=>new Promise(r=>{const q=indexedDB.open('music-stand',1);q.onsuccess=()=>{const t=q.result.transaction('songs','readwrite');t.objectStore('songs').clear();t.oncomplete=r}})");pad.reload();pad.wait_for_timeout(3500);print('PASS' if len(want)>20 and pad.evaluate(mine)==want else 'FAIL','lost songs come back',len(want),len(pad.evaluate(mine)))
  pc.evaluate("Store.save({...Store.get('spc7'),title:'Newer title'})");sy(pc);sy(pad);pad.evaluate("t=>new Promise(r=>{const o={...Store.get('spc7'),title:t,updated:5},q=indexedDB.open('music-stand',1);q.onsuccess=()=>{const x=q.result.transaction('songs','readwrite');x.objectStore('songs').put(o,'spc7');x.oncomplete=r}})",ttl);pad.reload();pad.wait_for_timeout(3500);sy(pc);r=[g.evaluate("Store.get('spc7').title") for g in (pc,pad)];print('PASS' if r==['Newer title']*2 else 'FAIL','an older copy never wins',r)
  # the sandbox: takes everything in, sends nothing out
  c=b.new_context(viewport={'width':1280,'height':800},reduced_motion='reduce',service_workers='block');c.add_init_script("try{localStorage.setItem('ms.cbox','true')}catch{}");SENT=[];c.route('https://api.github.com/**',lambda r:(SENT.append(r.request.method),gh(r)));bx=c.new_page();bx.set_default_timeout(8000);bx.on('pageerror',lambda e:print('ERR box',str(e)[:200]));bx.goto('http://localhost:8271/');bx.wait_for_timeout(1500);ck=lambda n,ok,x='':print('PASS' if ok else 'FAIL',n,x if not ok else '')
  n=len(G['log']);r0=G['ref'];open_(bx);bx.screenshot(path='shots/s5.png');bx.evaluate("document.querySelector('.alt').open=true");bx.fill('#ck','github_pat_good0123456789');bx.fill('#cr','me/music-stand-library');bx.click('#cc');bx.wait_for_timeout(2500);bx.screenshot(path='shots/s6.png');W0=pc.evaluate(mine);ck('sandbox gets every song',bx.evaluate(mine)==W0,[len(bx.evaluate(mine)),len(W0)]);bx.click('#ex')
  bx.evaluate("Store.save({id:'sboxed',sec:'g',title:'Only here',artist:'',kind:'chords',body:'C'});Store.save({...Store.get('spc8'),deleted:true});Store.save({...Store.get('spc9'),title:'Messed up'})");bx.wait_for_timeout(3200);sy(bx);pc.evaluate("Store.save({...Store.get('spc10'),title:'Real edit'})");sy(pc);r1=G['ref'];sy(bx);bx.reload();bx.wait_for_timeout(2500)
  ck('sandbox changes stay through a refresh',bx.evaluate("[!!Store.get('sboxed'),Store.get('spc8'),Store.get('spc9').title,Store.get('spc10').title]")==[True,None,'Messed up','Real edit']);ck('nothing left the sandbox',set(SENT)<={'GET','OPTIONS'},set(SENT));sy(pc);ck('the real library is as it was',pc.evaluate("[!!Store.get('spc8'),Store.get('spc9').title,Store.get('sboxed')]")==[True,'PC 9',None])
  c.set_offline(True);open_(bx);bx.click('#cv');bx.click('#vo');bx.wait_for_timeout(600);ck('starting over offline changes nothing',bx.evaluate("!!Store.get('sboxed')"));c.set_offline(False);bx.click('#cv');bx.click('#vo');bx.wait_for_timeout(4500);ck('starting over is an exact copy',bx.evaluate(mine)==pc.evaluate(mine) and bx.evaluate("Store.get('sboxed')") is None,[len(bx.evaluate(mine)),len(pc.evaluate(mine))]);ck('every request it ever made only read',len(SENT)>5 and set(SENT)<={'GET','OPTIONS'},[set(SENT),len(SENT),G['ref']==r1,C[G['ref']][2]]);print('  newest commit:',C[G['ref']][2],'| real library',pc.evaluate("[!!Store.get('spc8'),Store.get('spc9').title,Store.get('sboxed')]"))
  open_(ph);ph.click('#co');ph.wait_for_timeout(200);print('disconnect keeps',len(ph.evaluate(mine)),'key gone',ph.evaluate("ls.get('ckey')")=='')
finally: srv.terminate()
