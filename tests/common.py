# Shared by every test: run from this folder, and find the app one folder up.
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
os.chdir(HERE); os.makedirs('shots', exist_ok=True)
sys.stdout.reconfigure(encoding='utf8')
