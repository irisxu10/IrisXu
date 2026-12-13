"""Minimal, dependency-free ESRI Shapefile + dBASE reader (Python 3 stdlib only).

Reads the subset of the format used by US Census TIGER/Line files:
  shape type 3 (PolyLine) and 5 (Polygon), plus .dbf attribute records.
Coordinates are returned exactly as stored (TIGER/Line: NAD83 lon/lat, EPSG:4269).

Usage:
    from shp import read_shapefile
    for rec, parts, bbox in read_shapefile('tl_2026_06037_roads'):  # path without extension
        ...
"""
import struct


def _read_dbf(path):
    with open(path, 'rb') as f:
        header = f.read(32)
        nrec = struct.unpack('<I', header[4:8])[0]
        hlen, rlen = struct.unpack('<HH', header[8:12])
        fields = []
        while True:
            d = f.read(32)
            if d[0] == 0x0D:
                break
            name = d[:11].split(b'\x00')[0].decode('ascii')
            ftype = chr(d[11])
            flen = d[16]
            fields.append((name, ftype, flen))
        f.seek(hlen)
        for _ in range(nrec):
            raw = f.read(rlen)
            rec = {}
            pos = 1  # skip deletion flag
            for name, ftype, flen in fields:
                val = raw[pos:pos + flen].decode('utf-8', errors='replace').strip()
                pos += flen
                if ftype in 'NF':
                    if val == '':
                        val = None
                    else:
                        try:
                            val = int(val) if '.' not in val else float(val)
                        except ValueError:
                            val = None
                rec[name] = val
            yield rec


def _read_shp(path, bbox_filter=None):
    """Yield (parts, bbox) per record. bbox_filter=(minx,miny,maxx,maxy) skips
    parsing records whose bbox does not intersect it (returns None instead)."""
    with open(path, 'rb') as f:
        f.read(100)
        while True:
            head = f.read(8)
            if len(head) < 8:
                break
            _, clen = struct.unpack('>II', head)
            content = f.read(clen * 2)
            stype = struct.unpack('<i', content[:4])[0]
            if stype == 0:
                yield None, None
                continue
            if stype == 1:  # point (e.g. TIGER point landmarks): one part, one coordinate
                x, y = struct.unpack('<2d', content[4:20])
                bbox = (x, y, x, y)
                if bbox_filter is not None:
                    fx0, fy0, fx1, fy1 = bbox_filter
                    if x < fx0 or x > fx1 or y < fy0 or y > fy1:
                        yield None, bbox
                        continue
                yield [[(x, y)]], bbox
                continue
            if stype not in (3, 5):
                raise ValueError('Unsupported shape type %d' % stype)
            bbox = struct.unpack('<4d', content[4:36])
            if bbox_filter is not None:
                fx0, fy0, fx1, fy1 = bbox_filter
                if bbox[2] < fx0 or bbox[0] > fx1 or bbox[3] < fy0 or bbox[1] > fy1:
                    yield None, bbox
                    continue
            nparts, npts = struct.unpack('<ii', content[36:44])
            starts = struct.unpack('<%di' % nparts, content[44:44 + 4 * nparts])
            off = 44 + 4 * nparts
            pts = struct.unpack('<%dd' % (2 * npts), content[off:off + 16 * npts])
            coords = [(pts[2 * i], pts[2 * i + 1]) for i in range(npts)]
            parts = []
            for i, s in enumerate(starts):
                e = starts[i + 1] if i + 1 < nparts else npts
                parts.append(coords[s:e])
            yield parts, bbox


def read_shapefile(base, bbox_filter=None):
    """Yield (attributes, parts, bbox). parts is None when filtered out."""
    for rec, (parts, bbox) in zip(_read_dbf(base + '.dbf'), _read_shp(base + '.shp', bbox_filter)):
        yield rec, parts, bbox
