# The key of a tab, worked out from its fret numbers. The tunes are old and in the public domain, and their keys are known.
from common import *
import subprocess,time
srv=subprocess.Popen([sys.executable,os.path.join(HERE,'server.py'),'8421',ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
from playwright.sync_api import sync_playwright
def ck(n,ok,x=''): print('PASS' if ok else 'FAIL',n,x if not ok else '')
OPEN=[64,59,55,50,45,40];LAB='eBGDAE'
def tab(notes,opens=OPEN,lab=LAB,down=0): # each note on the highest string that reaches it
  L=[l+'|' for l in lab]
  for m in notes:
    i=next(i for i,o in enumerate(opens) if m-down>=o-down and m>=o);f=str(m-opens[i])
    for j in range(6): L[j]+='-'+(f if j==i else '-'*len(f))+'-'
  return '\n'.join(l+'|' for l in L)
T={'Twinkle':('C',[60,60,67,67,69,69,67,65,65,64,64,62,62,60,67,67,65,65,64,64,62,67,67,65,65,64,64,62,60,60,67,67,69,69,67,65,65,64,64,62,62,60]),
 'Ode to Joy':('G',[59,59,60,62,62,60,59,57,55,55,57,59,59,57,57,59,59,60,62,62,60,59,57,55,55,57,59,57,55,55]),
 'Amazing Grace':('G',[50,55,59,55,59,57,55,52,50,50,55,59,55,59,57,62,59,62,59,55,50,52,55,55,52,50,50,55,59,55,59,57,55]),
 'Greensleeves':('Am',[57,60,62,64,65,64,62,59,55,57,59,60,57,57,56,57,59,56,52,57,60,62,64,65,64,62,59,55,57,59,60,59,57,56,54,56,57,57]),
 'When the Saints':('C',[60,64,65,67,60,64,65,67,60,64,65,67,64,60,64,62,64,64,62,60,60,64,67,67,65,64,65,67,64,60,62,60]),
 'Drunken Sailor':('Dm',[57,57,57,57,57,57,57,50,53,57,55,55,55,55,55,55,55,48,52,55,57,57,57,57,57,57,57,59,60,62,60,57,55,52,50,50])}
try:
 with sync_playwright() as p:
  b=p.chromium.launch();g=b.new_context(viewport={'width':1180,'height':820},service_workers='block').new_page();g.set_default_timeout(8000);g.on('pageerror',lambda e:print('ERR',str(e)[:300]) if 'sandboxed' not in str(e) else None);g.goto('http://localhost:8421/');g.wait_for_timeout(1000);E=g.evaluate
  K="t=>{const k=Mu.keyOf(t);return k?Mu.rootName(k.root,!!k.mode)+k.mode:''}";N=['C','C#','D','Eb','E','F','F#','G','Ab','A','Bb','B']
  pc=lambda k:({'C':0,'G':7,'A':9,'D':2}[k[0]],k[1:])
  for n,(k,m) in T.items():
    got=[E("t=>{const k=Mu.keyOf(t);return k&&[k.root,k.mode]}",tab([x+d for x in m])) for d in range(0,6)];r,mode=pc(k);ck(f'{n} in {k}, and five keys up',got==[[(r+d)%12,mode] for d in range(0,6)],got)
  rise=E("async()=>{const t=await(await fetch('tests/songs.js')).text();const w=window.STARTERS;(0,eval)(t);const o={r:STARTERS.find(s=>s.id==='st-rising-pick').body};window.STARTERS=w;return o.r}");ck('Rising Sun picking is Am',E(K,'\n'.join(l for l in rise.split('\n') if not l.startswith('[')))=='Am',E(K,rise))
  ode=T['Ode to Joy'][1];low=[o-1 for o in OPEN]
  ck('tuned down a half step',E(K,'Tuning: Eb Ab Db Gb Bb Eb\n\n'+tab(ode))==E(K,tab([x-1 for x in ode],low,['Eb','Bb','Gb','Db','Ab','Eb'])) in('F#','Gb'),E(K,'Tuning: Eb Ab Db Gb Bb Eb\n\n'+tab(ode)))
  ck('repeats like x2 are not notes',E(K,'\n'.join(l+'x2' for l in tab(ode).split('\n')))=='G');ck('too little to tell',E(K,tab([55,57]))=='');ck('drum tabs get none',E(K,'HH|x-x-x-x-x-x-x-x-|\nSD|----o-------o---|\nBD|o-------o-------|')=='')
  ck('chords still decide for chord sheets',E(K,'[Verse]\nG      C      D      G\nla la la la la la la la\nEm     C      D      G\nla la la la la la la la\n'+tab(T['Twinkle'][1][:14]))=='G')
  E("t=>{Store.merge({id:'stab1',kind:'chords',sec:'g',title:'Tab one',artist:'',body:t,capo:2,tempo:0,added:1,updated:1});dispatchEvent(new Event('library'));go('songs')}",tab(ode));g.wait_for_timeout(400);ck('shown in the song list, with the capo counted','A' in g.inner_text('#list .k'),g.inner_text('#list .k'))
  E("openSong('stab1')");g.wait_for_timeout(300);ck('shown on the song',g.inner_text('.hd').find('Key A')>=0,g.inner_text('.hd'));g.click('#t6');g.wait_for_timeout(200);ck('says where it came from','notes' in g.inner_text('#pop'),g.inner_text('#pop'));g.screenshot(path='shots/key1.png')
  E("unpop();patch({tr:3});chordView()");g.wait_for_timeout(200);ck('moving chords does not move a tab',g.inner_text('.hd').find('Key A')>=0 and E("Art.print(cur).key")=='A',g.inner_text('.hd'))
  k=g.evaluate("['Aminor','C','G','Eminor','Bb'].map((k,i)=>Art.print({id:'ks'+i,kind:'score',sec:'p',title:'K',tex:'\\\\track \"Piano\" \\\\ts 4 4 \\\\ks '+k+'\\ng4.4 b4 d5 g5'}).key)");print('PASS' if k==['Am','C','G','Em','Bb'] else 'FAIL','a score that names its key',k)
finally: srv.terminate()
