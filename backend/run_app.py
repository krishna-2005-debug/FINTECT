import os
import sys
import time
import subprocess
import threading
import http.server
import urllib.request
import urllib.error

# Port allocated by Render (external traffic)
PORT = int(os.environ.get("PORT", 8080))
# Internal port for Streamlit
STREAMLIT_PORT = 8599

def start_streamlit():
    print(f"Starting Streamlit on port {STREAMLIT_PORT}...")
    # Run streamlit app.py on port 8501
    subprocess.Popen([
        sys.executable, "-m", "streamlit", "run", "app.py",
        "--server.port", str(STREAMLIT_PORT),
        "--server.address", "127.0.0.1",
        "--server.headless", "true"
    ])

class ProxyHandler(http.server.BaseHTTPRequestHandler):
    def log_message(self, format, *args):
        # Suppress standard logging to prevent cluttering container logs
        pass

    def do_GET(self):
        if self.path in ['/health', '/healthz', '/health-check']:
            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.send_header('Access-Control-Allow-Origin', '*')
            self.end_headers()
            self.wfile.write(b'{"status": "healthy", "service": "AI FinInsight Backend"}')
            return

        # Forward all other requests to Streamlit
        url = f"http://127.0.0.1:{STREAMLIT_PORT}{self.path}"
        req = urllib.request.Request(url, method="GET")
        
        # Copy headers from client request
        for header, val in self.headers.items():
            if header.lower() not in ['host', 'connection']:
                req.add_header(header, val)

        try:
            with urllib.request.urlopen(req, timeout=10) as response:
                self.send_response(response.status)
                for header, val in response.headers.items():
                    self.send_header(header, val)
                self.end_headers()
                self.wfile.write(response.read())
        except urllib.error.HTTPError as e:
            self.send_response(e.code)
            for header, val in e.headers.items():
                self.send_header(header, val)
            self.end_headers()
            self.wfile.write(e.read())
        except Exception as e:
            self.send_response(503)
            self.end_headers()
            self.wfile.write(str(e).encode('utf-8'))

    def do_POST(self):
        # Read post body content
        content_length = int(self.headers.get('Content-Length', 0))
        post_data = self.rfile.read(content_length) if content_length > 0 else None

        url = f"http://127.0.0.1:{STREAMLIT_PORT}{self.path}"
        req = urllib.request.Request(url, data=post_data, method="POST")

        # Copy headers
        for header, val in self.headers.items():
            if header.lower() not in ['host', 'connection']:
                req.add_header(header, val)

        try:
            with urllib.request.urlopen(req, timeout=10) as response:
                self.send_response(response.status)
                for header, val in response.headers.items():
                    self.send_header(header, val)
                self.end_headers()
                self.wfile.write(response.read())
        except urllib.error.HTTPError as e:
            self.send_response(e.code)
            for header, val in e.headers.items():
                self.send_header(header, val)
            self.end_headers()
            self.wfile.write(e.read())
        except Exception as e:
            self.send_response(503)
            self.end_headers()
            self.wfile.write(str(e).encode('utf-8'))

def run_proxy():
    server_address = ('0.0.0.0', PORT)
    httpd = http.server.HTTPServer(server_address, ProxyHandler)
    print(f"Proxy server running on port {PORT}...")
    httpd.serve_forever()

if __name__ == "__main__":
    # Start Streamlit in a background thread
    t = threading.Thread(target=start_streamlit, daemon=True)
    t.start()
    
    # Wait for Streamlit server to boot
    time.sleep(3)
    
    # Start the proxy server on the main thread
    run_proxy()
