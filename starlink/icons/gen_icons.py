"""Generate icon-192.png and icon-512.png — Starlink orbital rings logo."""
import struct, zlib, math, os

OUTER = dict(rx=74, ry=55, angle=-25, sw=9)
INNER = dict(rx=43, ry=33, angle=65,  sw=9)
DOT_R = 11
CX, CY = 100, 100

def near_ellipse(px, py, rx, ry, angle_deg, stroke_half):
    a = math.radians(angle_deg)
    cos_a, sin_a = math.cos(a), math.sin(a)
    dx, dy = px - CX, py - CY
    lx =  dx * cos_a + dy * sin_a
    ly = -dx * sin_a + dy * cos_a
    val = (lx / rx) ** 2 + (ly / ry) ** 2
    if val < 1e-10: return False
    gx = 2 * lx / rx**2
    gy = 2 * ly / ry**2
    grad = math.sqrt(gx**2 + gy**2)
    if grad < 1e-10: return False
    return abs(val - 1.0) / grad < stroke_half

def make_pixel(x, y, size):
    scale = 200 / size
    px = (x + 0.5) * scale
    py = (y + 0.5) * scale
    if (px - CX)**2 + (py - CY)**2 > CX**2:
        return (0, 0, 0)
    if (px - CX)**2 + (py - CY)**2 <= DOT_R**2:
        return (255, 255, 255)
    if (near_ellipse(px, py, OUTER["rx"], OUTER["ry"], OUTER["angle"], OUTER["sw"]/2)
            or near_ellipse(px, py, INNER["rx"], INNER["ry"], INNER["angle"], INNER["sw"]/2)):
        return (255, 255, 255)
    return (0, 0, 0)

def write_png(path, size):
    rows = bytearray()
    for y in range(size):
        rows.append(0)
        for x in range(size):
            rows.extend(make_pixel(x, y, size))
    raw = zlib.compress(bytes(rows), 9)
    def chunk(t, d):
        return struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t+d)&0xffffffff)
    ihdr = struct.pack(">IIBBBBB", size, size, 8, 2, 0, 0, 0)
    data = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR",ihdr) + chunk(b"IDAT",raw) + chunk(b"IEND",b"")
    with open(path,"wb") as f: f.write(data)
    print(f"  {path}  ({len(data):,} bytes)")

out = os.path.dirname(os.path.abspath(__file__))
for sz in (192, 512):
    print(f"Generating {sz}x{sz}...")
    write_png(os.path.join(out, f"icon-{sz}.png"), sz)
print("Done.")
