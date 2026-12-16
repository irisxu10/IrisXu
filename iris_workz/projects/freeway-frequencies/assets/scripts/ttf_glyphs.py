"""Extract glyph outlines from TrueType (glyf) fonts into a compact JS module.

Why: exported SVG/PNG artwork must not depend on fonts installed on the
viewer's machine. Text in the artwork is drawn as vector outlines built from
these glyphs. Fonts are SIL Open Font License 1.1 (see ../fonts/*OFL*.txt),
which permits embedding and redistribution with the licence.

Usage:
    python3 -I ttf_glyphs.py OUT.js VARNAME key=path/to/font.ttf [key=...]

Output: window.VARNAME = { key: { upm, asc, desc, g: { char: [advance, "svg path d"] } } }
Path coordinates are in font units with y pointing DOWN (already flipped),
baseline at y = 0.
"""
import json
import struct
import sys

CHARS = ''.join(chr(c) for c in range(32, 127)) + '·—–’‘“”°×→←↑↓′″…'


class TTF:
    def __init__(self, path):
        self.b = open(path, 'rb').read()
        n = struct.unpack('>H', self.b[4:6])[0]
        self.t = {}
        for i in range(n):
            tag, _, off, ln = struct.unpack('>4sIII', self.b[12 + 16 * i:28 + 16 * i])
            self.t[tag.decode()] = (off, ln)
        o = self.t['head'][0]
        self.upm = struct.unpack('>H', self.b[o + 18:o + 20])[0]
        self.locfmt = struct.unpack('>h', self.b[o + 50:o + 52])[0]
        o = self.t['hhea'][0]
        self.asc, self.desc = struct.unpack('>hh', self.b[o + 4:o + 8])
        self.nhm = struct.unpack('>H', self.b[o + 34:o + 36])[0]
        o = self.t['maxp'][0]
        self.ng = struct.unpack('>H', self.b[o + 4:o + 6])[0]
        self._cmap()
        self._loca()

    def u16(self, o):
        return struct.unpack('>H', self.b[o:o + 2])[0]

    def i16(self, o):
        return struct.unpack('>h', self.b[o:o + 2])[0]

    def _cmap(self):
        o = self.t['cmap'][0]
        n = self.u16(o + 2)
        best = None
        for i in range(n):
            pid, eid, off = struct.unpack('>HHI', self.b[o + 4 + 8 * i:o + 12 + 8 * i])
            fmt = self.u16(o + off)
            if fmt == 4 and (pid, eid) in ((3, 1), (0, 3), (0, 4)):
                best = o + off
        self.map = {}
        s = best
        segx2 = self.u16(s + 6)
        ends = s + 14
        starts = ends + segx2 + 2
        deltas = starts + segx2
        ranges = deltas + segx2
        for i in range(segx2 // 2):
            end = self.u16(ends + 2 * i)
            start = self.u16(starts + 2 * i)
            delta = self.i16(deltas + 2 * i)
            ro = self.u16(ranges + 2 * i)
            for c in range(start, end + 1):
                if c == 0xFFFF:
                    continue
                if ro == 0:
                    g = (c + delta) & 0xFFFF
                else:
                    ga = ranges + 2 * i + ro + 2 * (c - start)
                    g = self.u16(ga)
                    if g:
                        g = (g + delta) & 0xFFFF
                self.map[c] = g

    def _loca(self):
        o = self.t['loca'][0]
        if self.locfmt == 0:
            self.loca = [self.u16(o + 2 * i) * 2 for i in range(self.ng + 1)]
        else:
            self.loca = [struct.unpack('>I', self.b[o + 4 * i:o + 4 * i + 4])[0] for i in range(self.ng + 1)]

    def advance(self, g):
        o = self.t['hmtx'][0]
        i = min(g, self.nhm - 1)
        return self.u16(o + 4 * i)

    def contours(self, g, depth=0):
        go = self.t['glyf'][0]
        a, b = self.loca[g], self.loca[g + 1]
        if a == b:
            return []
        o = go + a
        nc = self.i16(o)
        if nc >= 0:
            p = o + 10
            ends = [self.u16(p + 2 * i) for i in range(nc)]
            p += 2 * nc
            il = self.u16(p)
            p += 2 + il
            npts = ends[-1] + 1 if ends else 0
            flags = []
            while len(flags) < npts:
                f = self.b[p]
                p += 1
                flags.append(f)
                if f & 8:
                    r = self.b[p]
                    p += 1
                    flags += [f] * r
            xs, ys = [], []
            v = 0
            for f in flags:
                if f & 2:
                    d = self.b[p]
                    p += 1
                    v += d if f & 16 else -d
                elif not f & 16:
                    v += self.i16(p)
                    p += 2
                xs.append(v)
            v = 0
            for f in flags:
                if f & 4:
                    d = self.b[p]
                    p += 1
                    v += d if f & 32 else -d
                elif not f & 32:
                    v += self.i16(p)
                    p += 2
                ys.append(v)
            out, s = [], 0
            for e in ends:
                out.append([(xs[k], ys[k], bool(flags[k] & 1)) for k in range(s, e + 1)])
                s = e + 1
            return out
        # composite
        p = o + 10
        out = []
        while True:
            fl = self.u16(p)
            gi = self.u16(p + 2)
            p += 4
            if fl & 1:
                dx, dy = struct.unpack('>hh', self.b[p:p + 4])
                p += 4
            else:
                dx, dy = struct.unpack('>bb', self.b[p:p + 2])
                p += 2
            sx = sy = 1.0
            s01 = s10 = 0.0
            if fl & 8:
                sx = sy = self.i16(p) / 16384.0
                p += 2
            elif fl & 0x40:
                sx, sy = self.i16(p) / 16384.0, self.i16(p + 2) / 16384.0
                p += 4
            elif fl & 0x80:
                sx, s01, s10, sy = [self.i16(p + 2 * k) / 16384.0 for k in range(4)]
                p += 8
            for c in self.contours(gi, depth + 1):
                out.append([(x * sx + y * s10 + dx, x * s01 + y * sy + dy, on) for x, y, on in c])
            if not fl & 0x20:
                break
        return out

    def path(self, g):
        d = []

        def f(v):
            return ('%d' % v) if v == int(v) else ('%.1f' % v)
        for c in self.contours(g):
            if not c:
                continue
            pts = [(x, -y, on) for x, y, on in c]
            # start at an on-curve point (or a midpoint)
            k = next((i for i, p in enumerate(pts) if p[2]), None)
            if k is None:
                a, b = pts[0], pts[1]
                pts = [((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, True)] + pts[1:] + pts[:1]
                k = 0
            pts = pts[k:] + pts[:k]
            d.append('M%s %s' % (f(pts[0][0]), f(pts[0][1])))
            i = 1
            n = len(pts)
            prev_off = None
            seq = pts[1:] + [pts[0]]
            for x, y, on in seq:
                if on:
                    if prev_off is None:
                        d.append('L%s %s' % (f(x), f(y)))
                    else:
                        d.append('Q%s %s %s %s' % (f(prev_off[0]), f(prev_off[1]), f(x), f(y)))
                        prev_off = None
                else:
                    if prev_off is not None:
                        mx, my = (prev_off[0] + x) / 2, (prev_off[1] + y) / 2
                        d.append('Q%s %s %s %s' % (f(prev_off[0]), f(prev_off[1]), f(mx), f(my)))
                    prev_off = (x, y)
            if prev_off is not None:
                d.append('Q%s %s %s %s' % (f(prev_off[0]), f(prev_off[1]), f(pts[0][0]), f(pts[0][1])))
            d.append('Z')
        return ''.join(d)


def main():
    out, var = sys.argv[1], sys.argv[2]
    res = {}
    for arg in sys.argv[3:]:
        key, path = arg.split('=', 1)
        chars = CHARS
        if key.endswith('+latin'):  # also Latin-1 Supplement and Latin Extended-A (accented letters)
            key = key[:-6]
            chars = CHARS + ''.join(chr(c) for c in range(0xA1, 0x180) if c != 0xAD)
        t = TTF(path)
        g = {}
        for ch in chars:
            gi = t.map.get(ord(ch))
            if gi is None:
                continue
            g[ch] = [t.advance(gi), t.path(gi)]
        res[key] = {'upm': t.upm, 'asc': t.asc, 'desc': t.desc, 'g': g}
        print(key, path.split('/')[-1], 'glyphs', len(g), 'missing', len([c for c in chars if c not in g]))
    with open(out, 'w') as fh:
        fh.write('/* Generated by scripts/ttf_glyphs.py from SIL OFL 1.1 fonts (see fonts/). Glyph outlines only. */\n')
        fh.write('window.%s=' % var)
        json.dump(res, fh, separators=(',', ':'), ensure_ascii=False)
        fh.write(';\n')


if __name__ == '__main__':
    main()
