# Runs every test and says which ones broke.  python tests/run.py  (or name some: python tests/run.py loops drums)
import os, re, subprocess, sys
here = os.path.dirname(os.path.abspath(__file__)); names = sys.argv[1:] or ['launchpad', 'loops', 'seam', 'drums', 'grooves', 'gear', 'match', 'autoamp', 'intune', 'learn', 'todo', 'library', 'window', 'stand', 'adder', 'keys', 'plays', 'swipe', 'sync', 'nosw', 'delay', 'record', 'extras', 'tube', 'rehearse']; bad = []
for n in names:
    r = subprocess.run([sys.executable, os.path.join(here, n + '.py')], capture_output=True, text=True, encoding='utf8', errors='replace', timeout=300)
    out = r.stdout + r.stderr; hits = [l for l in out.splitlines() if re.search(r'^(ERR|FAIL)|Traceback', l) and 'sandboxed' not in l]
    ok = r.returncode == 0 and not hits; print('ok  ' if ok else 'BAD ', n, flush=True)
    if not ok: bad.append(n); print(out[-3000:])
sys.exit(bool(bad))
