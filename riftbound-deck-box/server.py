"""Start the deck builder and save its data to data.json in this folder."""
import json, os, re, shutil, threading, time, webbrowser
from urllib.request import Request, urlopen

import deckcode
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

FOLDER = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(FOLDER, "data.json")
PORT = 8765
HOSTS = {f"localhost:{PORT}", f"127.0.0.1:{PORT}"}


CARDDB = os.path.join(FOLDER, "carddb5.json")
API = "https://api.riftcodex.com/cards?size=100&page="


def code_key(text):
    """"ogn-007a-298" and "OGN-7a" both become "OGN-7A"."""
    match = re.match(r"([A-Za-z]+)-([A-Za-z]*?)0*(\d+)([A-Za-z*]?)", text)
    if not match:
        return ""
    set_id, prefix, number, variant = match.groups()
    return f"{set_id}-{prefix}{number}{variant.replace('*', 's')}".upper()


def download_cards():
    """Fetch names, pictures and card text from Riftcodex (an unofficial fan API)."""
    found, page, pages = [], 1, 1
    while page <= pages:
        request = Request(API + str(page), headers={"User-Agent": "DeckBox/1.0"})
        with urlopen(request, timeout=20) as response:
            result = json.load(response)
        found += result["items"]
        pages = result.get("pages") or (page + 1 if len(result["items"]) == 100 else page)
        page += 1
    # Regular printings first, so they win over alternate art.
    def special(card):
        meta = card.get("metadata") or {}
        return any(meta.get(k) for k in ("alternate_art", "overnumbered", "signature"))
    return [{"name": c["name"],
             "code": code_key(c.get("riftbound_id") or c.get("public_code") or ""),
             "type": (c.get("classification") or {}).get("type", ""),
             "tags": c.get("tags") or [],
             "energy": (c.get("attributes") or {}).get("energy") or 0,
             "power": (c.get("attributes") or {}).get("power") or 0,
             "supertype": (c.get("classification") or {}).get("supertype") or "",
             "domains": (c.get("classification") or {}).get("domain") or [],
             "image": (c.get("media") or {}).get("image_url", ""),
             "text": (c.get("text") or {}).get("plain", "")}
            for c in sorted(found, key=special)]


def card_database():
    """The saved copy, refreshed once a day. An old copy is kept if the download fails."""
    fresh = os.path.exists(CARDDB) and time.time() - os.path.getmtime(CARDDB) < 86400
    if not fresh:
        try:
            cards = download_cards()
            with open(CARDDB, "w", encoding="utf-8") as f:
                json.dump(cards, f)
        except Exception as error:
            print("Card database download failed:", error)
    with open(CARDDB, "rb") as f:
        return f.read()


SETTING = os.path.join(FOLDER, "riftboundsim_path.txt")


def read_setting():
    """The path in riftboundsim_path.txt, or None if there is no such file."""
    for path in (SETTING, SETTING + ".txt"):
        if os.path.exists(path):
            with open(path, "rb") as f:
                raw = f.read()
            # PowerShell's ">" writes UTF-16.
            utf16 = raw[:2] in (b"\xff\xfe", b"\xfe\xff")
            return raw.decode("utf-16" if utf16 else "utf-8-sig", "replace").strip().strip('"')
    return None


def sim_folder():
    """Where riftboundsim was downloaded."""
    path = read_setting()
    # A path to decks or decks\meta works too: look upwards from it.
    for _ in range(3):
        if path and os.path.isdir(os.path.join(path, "decks")):
            return path
        path = os.path.dirname(path) if path else None
    home = os.path.expanduser("~")
    for base in (os.path.dirname(FOLDER), os.path.dirname(os.path.dirname(FOLDER)), home,
                 *(os.path.join(home, n) for n in ("Documents", "Downloads", "Desktop"))):
        for name in ("riftboundsim", "riftboundsim-main"):
            if os.path.isdir(os.path.join(base, name, "decks")):
                return os.path.join(base, name)
    return None


def coded_decks(value):
    """Every entry with a deck code, anywhere inside a JSON file."""
    if isinstance(value, dict):
        if isinstance(value.get("code"), str):
            yield value
        value = list(value.values())
    if isinstance(value, list):
        for item in value:
            yield from coded_decks(item)


def code_to_text(code, names):
    main, _ = deckcode.decode(code)
    lines = []
    for card, copies in main:
        key = code_key(card)
        # An unknown alternate printing falls back to the regular card.
        name = names.get(key) or names.get(key.rstrip("ABCS"))
        lines.append(f"{copies} {name}" if name else f"Unknown card {card}")
    return "\n".join(lines)


def meta_decks():
    """All deck lists that come with riftboundsim, as text."""
    folder, found = sim_folder(), []
    result = {"folder": folder, "decks": found, "setting": SETTING, "configured": read_setting()}
    if not folder:
        return result
    names = {c["code"]: c["name"] for c in json.loads(card_database())}
    decks = os.path.join(folder, "decks")
    for root, _, files in os.walk(decks):
        for name in sorted(files):
            path = os.path.join(root, name)
            label = os.path.relpath(path, decks).rsplit(".", 1)[0].replace(os.sep, " / ")
            if name.lower().endswith(".txt"):
                with open(path, encoding="utf-8-sig", errors="replace") as f:
                    found.append({"file": label, "text": f.read(20000)})
            elif name.lower().endswith(".json"):
                try:
                    with open(path, encoding="utf-8-sig") as f:
                        entries = list(coded_decks(json.load(f)))
                except ValueError:
                    continue
                for entry in entries:
                    try:
                        text = code_to_text(entry["code"], names)
                    except Exception:  # a code this decoder can't read
                        continue
                    title = " - ".join(str(entry[k]) for k in ("legend", "title", "event") if entry.get(k))
                    found.append({"file": f"{label}: {title}", "text": text})
    return result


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
        if self.path == "/metadecks":
            try:
                body = json.dumps(meta_decks()).encode()
            except OSError:  # no card list and no internet
                return self.send_error(502)
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            return self.wfile.write(body)
        if self.path == "/carddb":
            try:
                body = card_database()
            except OSError:
                return self.send_error(502)
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            return self.wfile.write(body)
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
    # Remove card lists left over from older versions of the app.
    for old in ("carddb.json", "carddb2.json", "carddb3.json", "carddb4.json"):
        path = os.path.join(FOLDER, old)
        if os.path.exists(path):
            os.remove(path)
    # Keep a copy of the data as it was before this session.
    if os.path.exists(DATA):
        shutil.copy(DATA, os.path.join(FOLDER, "data.backup.json"))
    print(f"Deck Box is running at {url}.")
    print("Close this window or the browser tab to stop it.")
    webbrowser.open(url)
    threading.Thread(target=stop_when_closed, args=(server,), daemon=True).start()
    server.serve_forever()
