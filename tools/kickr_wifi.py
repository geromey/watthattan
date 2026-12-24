#!/usr/bin/env python3
"""Listens to a Wahoo smart trainer over Wi-Fi (Direct Connect, TCP 36866).

kickr_wifi.py HOST list           waits for the bike, then lists its services
kickr_wifi.py HOST listen SECONDS prints notifications that change
"""
import socket, struct, sys, time

PORT = 36866
BASE = "-0000-1000-8000-00805f9b34fb"
NAMES = {"1826": "FTMS", "2ad2": "bike data", "2ad9": "FTMS control", "2ada": "FTMS status", "1818": "power", "2a63": "power measurement"}


def name(raw):
    h = raw.hex()
    u = f"{h[:8]}-{h[8:12]}-{h[12:16]}-{h[16:20]}-{h[20:]}"
    short = u[4:8] if u.startswith("0000") and u.endswith(BASE) else u
    return f"{short} ({NAMES[short]})" if short in NAMES else short


class Kickr:
    def __init__(self, host, port=PORT):
        self.sock = socket.create_connection((host, port), timeout=3)
        self.seq, self.pending = 0, []

    def _exact(self, n):
        data = b""
        while len(data) < n:
            part = self.sock.recv(n - len(data))
            if not part:
                raise ConnectionError("connection closed by the bike")
            data += part
        return data

    def message(self, timeout):
        self.sock.settimeout(timeout)
        try:
            first = self.sock.recv(1)
        except socket.timeout:
            return None
        if not first:
            raise ConnectionError("connection closed by the bike")
        self.sock.settimeout(5)
        _, kind, seq, code, size = struct.unpack(">BBBBH", first + self._exact(5))
        return kind, seq, code, self._exact(size)

    def request(self, kind, body=b""):
        self.seq = self.seq % 255 + 1
        self.sock.sendall(struct.pack(">BBBBH", 1, kind, self.seq, 0, len(body)) + body)
        end = time.time() + 5
        while time.time() < end:
            m = self.message(1)
            if not m:
                continue
            if m[0] == 6:
                self.pending.append(m[3])
            elif m[0] == kind:
                if m[2]:
                    raise RuntimeError(f"request {kind} rejected, code {m[2]}")
                return m[3]
        raise TimeoutError(f"no reply to request {kind}")

    def tree(self):
        raw = self.request(1)
        for i in range(0, len(raw), 16):
            service = raw[i:i + 16]
            chars = self.request(2, service)[16:]
            yield service, [(chars[j:j + 16], chars[j + 16]) for j in range(0, len(chars), 17)]


def main():
    host, mode = sys.argv[1:3]
    host, _, port = host.partition(":")
    end = time.time() + 1700
    while True:
        try:
            k = Kickr(host, int(port or PORT))
            break
        except OSError as e:
            if mode != "list" or time.time() > end:
                sys.exit(f"bike unreachable: {e}")
            time.sleep(2)
    print("connected", flush=True)
    watched = []
    for service, chars in k.tree():
        print("service", name(service))
        for c, p in chars:
            print("   ", name(c), "+".join(t for b, t in ((1, "read"), (2, "write"), (4, "notify")) if p & b))
            if p & 4:
                watched.append(c)
    if mode == "list":
        return
    for c in watched:
        try:
            k.request(5, c + b"\x01")
        except (RuntimeError, TimeoutError) as e:
            print("cannot subscribe", name(c), e)
    start, last = time.time(), {}
    print("LISTENING", flush=True)
    while time.time() - start < float(sys.argv[3]):
        m = (6, 0, 0, k.pending.pop(0)) if k.pending else k.message(0.5)
        if m and m[0] == 6 and last.get(m[3][:16]) != m[3]:
            last[m[3][:16]] = m[3]
            print(f"{time.strftime('%H:%M:%S')} +{time.time() - start:6.2f} {name(m[3][:16])}: {m[3][16:].hex(' ')}", flush=True)


main()
