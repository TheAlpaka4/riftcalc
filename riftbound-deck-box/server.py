"""Start the deck builder and save its data to data.json in this folder."""
import json, os, shutil, threading, time, webbrowser
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

FOLDER = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(FOLDER, "data.json")
PORT = 8765
HOSTS = {f"localhost:{PORT}", f"127.0.0.1:{PORT}"}


# Each open Deck Box tab keeps one connection to /alive.
lock = threading.Lock()
tabs = 0
last_seen = time.time() + 60  # time the browser gets to open the first tab


class Server(ThreadingHTTPServer):
    # On Windows, reusing the address would let a second server start.
    allow_reuse_address = os.name != "nt"


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def do_GET(self):
        if self.path != "/alive":
            return super().do_GET()
        global tabs, last_seen
        self.send_response(200)
        self.send_header("Content-Type", "text/event-stream")
        self.end_headers()
        with lock:
            tabs += 1
        try:
            while True:
                self.wfile.write(b": alive\n\n")
                self.wfile.flush()
                time.sleep(1)
        except OSError:
            pass  # the tab was closed
        finally:
            with lock:
                tabs -= 1
                last_seen = time.time()

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def do_PUT(self):
        if self.path != "/data.json" or self.headers.get("Host") not in HOSTS:
            return self.send_error(403)
        body = self.rfile.read(int(self.headers.get("Content-Length", 0)))
        try:
            data = json.loads(body)
            data["decks"], data["cards"]
        except (ValueError, KeyError, TypeError):
            return self.send_error(400)
        with open(DATA + ".tmp", "wb") as f:
            f.write(body)
        os.replace(DATA + ".tmp", DATA)
        self.send_response(204)
        self.end_headers()


def stop_when_closed(server):
    # The short wait means reloading the page doesn't stop the server.
    while tabs or time.time() - last_seen < 3:
        time.sleep(1)
    server.shutdown()


if __name__ == "__main__":
    url = f"http://localhost:{PORT}"
    try:
        server = Server(("127.0.0.1", PORT), partial(Handler, directory=FOLDER))
    except OSError:
        webbrowser.open(url)  # already running
        raise SystemExit
    # Keep a copy of the data as it was before this session.
    if os.path.exists(DATA):
        shutil.copy(DATA, os.path.join(FOLDER, "data.backup.json"))
    print(f"Deck Box is running at {url}.")
    print("Close this window or the browser tab to stop it.")
    webbrowser.open(url)
    threading.Thread(target=stop_when_closed, args=(server,), daemon=True).start()
    server.serve_forever()
