"""Generate icon-192.png and icon-512.png — Starlink X logo on black circle."""
import struct, zlib, math, os

# ── SVG geometry (designed for 200×200 viewBox) ──────────────────────────────
# These polygon points and the bezier control points match the SVG exactly.
# All coordinates are in the 200×200 coordinate system.

# Scaled polygons (defined once; scale to any size)
BAR1_POLY  = [(37,179),(21,163),(163,21),(179,37)]          # "/" bar
BAR2A_POLY = [(21,37),(37,21),(108,92),(92,108)]            # "\" top-left arm
BAR2B_POLY = [(92,108),(108,92),(179,163),(163,179)]        # "\" bottom-right arm

# Cubic bezier control points for swoosh (M163,22 C193,5 202,52 184,88)
BEZIER_PTS = [(163,22),(193,5),(202,52),(184,88)]
SWOOSH_R   = 10  # half-width (in 200×200 units)

def _sign(ax, ay, bx, by, cx, cy):
    return (ax - cx) * (by - cy) - (bx - cx) * (ay - cy)

def _in_triangle(px, py, ax, ay, bx, by, cx, cy):
    d1 = _sign(px, py, ax, ay, bx, by)
    d2 = _sign(px, py, bx, by, cx, cy)
    d3 = _sign(px, py, cx, cy, ax, ay)
    has_neg = (d1 < 0) or (d2 < 0) or (d3 < 0)
    has_pos = (d1 > 0) or (d2 > 0) or (d3 > 0)
    return not (has_neg and has_pos)

def in_quad(px, py, poly):
    """Convex quad: split into two triangles."""
    a, b, c, d = poly
    return (_in_triangle(px, py, *a, *b, *c) or
            _in_triangle(px, py, *a, *c, *d))

def bezier(t, pts):
    """Cubic bezier point at parameter t."""
    p0, p1, p2, p3 = pts
    mt = 1 - t
    x = mt**3*p0[0] + 3*mt**2*t*p1[0] + 3*mt*t**2*p2[0] + t**3*p3[0]
    y = mt**3*p0[1] + 3*mt**2*t*p1[1] + 3*mt*t**2*p2[1] + t**3*p3[1]
    return x, y

# Pre-sample the bezier at 500 points for fast distance testing
BEZIER_SAMPLES = [bezier(i/499, BEZIER_PTS) for i in range(500)]

def near_swoosh(px, py, r):
    for bx, by in BEZIER_SAMPLES:
        if (px - bx)**2 + (py - by)**2 < r*r:
            return True
    return False

# ─────────────────────────────────────────────────────────────────────────────

def make_pixel(ix, iy, size):
    """Returns (R, G, B) for a pixel at grid position (ix, iy) in an icon of `size`."""
    scale = 200 / size  # scale from icon pixels → 200×200 SVG space
    px = (ix + 0.5) * scale
    py = (iy + 0.5) * scale

    # Circle clip
    dx, dy = px - 100, py - 100
    if dx*dx + dy*dy > 100*100:
        return (0, 0, 0)   # black outside

    if (in_quad(px, py, BAR1_POLY)
            or in_quad(px, py, BAR2A_POLY)
            or in_quad(px, py, BAR2B_POLY)
            or near_swoosh(px, py, SWOOSH_R)):
        return (255, 255, 255)

    return (0, 0, 0)

def write_png(path, size):
    rows = bytearray()
    for y in range(size):
        rows.append(0)   # filter=None per row
        for x in range(size):
            rows.extend(make_pixel(x, y, size))
    raw = zlib.compress(bytes(rows), 9)

    def chunk(t, d):
        crc = zlib.crc32(t + d) & 0xffffffff
        return struct.pack('>I', len(d)) + t + d + struct.pack('>I', crc)

    ihdr = struct.pack('>IIBBBBB', size, size, 8, 2, 0, 0, 0)   # 8-bit RGB
    data = (b'\x89PNG\r\n\x1a\n'
            + chunk(b'IHDR', ihdr)
            + chunk(b'IDAT', raw)
            + chunk(b'IEND', b''))
    with open(path, 'wb') as f:
        f.write(data)
    print(f'  wrote {path}  ({len(data):,} bytes)')

out_dir = os.path.dirname(os.path.abspath(__file__))
for size in (192, 512):
    print(f'Generating {size}×{size}…')
    write_png(os.path.join(out_dir, f'icon-{size}.png'), size)

print('Done.')


def write_png(path, size, pixel_fn):
    rows = bytearray()
    for y in range(size):
        rows.append(0)  # filter=None
        for x in range(size):
            rows.extend(pixel_fn(x, y, size))
    raw = zlib.compress(bytes(rows), 9)

    def chunk(t, d):
        crc = zlib.crc32(t + d) & 0xffffffff
        return struct.pack('>I', len(d)) + t + d + struct.pack('>I', crc)

    ihdr = struct.pack('>IIBBBBB', size, size, 8, 2, 0, 0, 0)  # 8-bit RGB
    data = b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', ihdr) + chunk(b'IDAT', raw) + chunk(b'IEND', b'')
    with open(path, 'wb') as f:
        f.write(data)
    print(f'  wrote {path}  ({len(data):,} bytes)')

def make_pixel(x, y, size):
    """Returns (R, G, B) for the Starlink logo pixel."""
    cx = cy = size / 2
    dx, dy = x - cx + 0.5, y - cy + 0.5
    dist = math.sqrt(dx*dx + dy*dy)
    radius = size / 2

    # Outside circle → black background (transparent-safe)
    if dist > radius:
        return (0, 0, 0)

    # Normalise to [0, 1] coordinate system (origin at top-left)
    nx = x / size
    ny = y / size

    bw = 0.082          # bar half-width in normalised units
    sw = 0.075          # swoosh half-width

    # Bar 1 "/" — diagonal from (0.12, 0.88) to (0.88, 0.12)
    # Line: nx + ny = 1.0 → d = |nx + ny - 1| / sqrt(2)
    d_bar1 = abs(nx + ny - 1.0) * 0.7071
    in_bar1 = d_bar1 < bw

    # Bar 2 "\" — two arms (skip the area taken by the swoosh tail)
    # Line: ny = nx → d = |nx - ny| / sqrt(2)
    d_bar2 = abs(nx - ny) * 0.7071
    # Top-left arm: nx < 0.5 and ny < 0.5
    in_tl_arm = d_bar2 < bw and nx < 0.52 and ny < 0.52
    # Bottom-right arm: nx > 0.5 and ny > 0.5
    in_br_arm = d_bar2 < bw and nx > 0.48 and ny > 0.48

    # Swoosh — curved arc starting near (0.82, 0.18) sweeping right/down
    # Approximate as a thick arc: distance from arc center minus arc radius
    # Arc center at (1.02, 0.12), radius ~0.24
    arc_cx, arc_cy, arc_r = 1.02, 0.12, 0.24
    arc_dist = math.sqrt((nx - arc_cx)**2 + (ny - arc_cy)**2)
    # Only draw the portion of the arc that's in the right region
    angle = math.atan2(ny - arc_cy, nx - arc_cx)  # angle from arc center
    # Draw arc from about 150° to 240° (in standard math coords, measuring from center)
    in_swoosh = (abs(arc_dist - arc_r) < sw
                 and math.pi * 0.75 < angle < math.pi * 1.35
                 and nx > 0.70)

    if in_bar1 or in_tl_arm or in_br_arm or in_swoosh:
        return (255, 255, 255)  # white logo mark
    return (0, 0, 0)            # black background

out_dir = os.path.dirname(__file__)
for size in (192, 512):
    write_png(os.path.join(out_dir, f'icon-{size}.png'), size, make_pixel)

print('Done.')
