# The web server the tests use. Python's own one only lets 5 connections wait, so with several tests at once some of the app's files failed to load.
import sys, functools
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
class S(ThreadingHTTPServer): request_queue_size = 128
S(('', int(sys.argv[1])), functools.partial(SimpleHTTPRequestHandler, directory=sys.argv[2])).serve_forever()
