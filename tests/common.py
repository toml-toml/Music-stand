# Shared by every test: run from this folder, and find the app one folder up.
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
os.chdir(HERE); os.makedirs('shots', exist_ok=True)
sys.stdout.reconfigure(encoding='utf8')
# The app has no songs of its own, so tests that need some borrow these.
def samples(g): g.evaluate("t=>{(0,eval)(t);STARTERS.forEach((s,i)=>Store.merge({...s,artist:'',added:i+1,updated:1}));dispatchEvent(new Event('library'))}",open('songs.js',encoding='utf8').read());g.wait_for_timeout(300)
