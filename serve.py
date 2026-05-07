#!/usr/bin/env python3
"""Quick dev server for Gear Perks: Echoes Beyond"""
import http.server, socketserver, os, webbrowser
PORT = 8080
os.chdir(os.path.dirname(os.path.abspath(__file__)))
handler = http.server.SimpleHTTPRequestHandler
handler.extensions_map['.js'] = 'application/javascript'
with socketserver.TCPServer(("", PORT), handler) as httpd:
    print(f"🎮 Gear Perks: Echoes Beyond")
    print(f"   Serving at http://localhost:{PORT}")
    print(f"   Press Ctrl+C to stop\n")
    webbrowser.open(f"http://localhost:{PORT}")
    httpd.serve_forever()
