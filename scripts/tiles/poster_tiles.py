# The "Official" base map: Rockstar's printable Leonida poster cut into map tiles (levels -2 to 3).
# The poster sits on the map at 12 px per map unit (found by matching its coast with data/land.json).
# The frame, legend, seal, title and grid are taken out and the sea is carried on past the poster's
# edge, so the map has no border. Usage:
#   python poster_tiles.py <poster sRGB png (poster.py)> <out dir, e.g. ../../public>
import os, sys, numpy as np, cv2
from PIL import Image
Image.MAX_IMAGE_PIXELS = None

SRC, OUT = sys.argv[1], sys.argv[2]
SCALE, CX, CY = 12.0, -1905.74, -1900.57          # poster px = SCALE * unit + C
U0, U1 = 128, 896                                  # map units the extended image covers
TILES = (160, 160, 832, 800)                       # minX, minY, maxX, maxY with tiles (src/map.ts)
P = cv2.cvtColor(cv2.imread(SRC, cv2.IMREAD_COLOR), cv2.COLOR_BGR2RGB)
H, W = P.shape[:2]

# 1. Grid lines, legend, seal and title out.
fx0, fy0, fx1, fy1 = 204, 204, 5571, 7693          # inside the frame
mask = np.zeros((H, W), np.uint8)
for x in range(786, fx1, 600): mask[fy0:fy1, x - 2:x + 3] = 255
for y in range(646, fy1, 600): mask[y - 2:y + 3, fx0:fx1] = 255
P = cv2.inpaint(P, mask, 4, cv2.INPAINT_TELEA)
for (x0, y0, x1, y1) in [(465, 410, 1325, 1505), (3925, 6140, 5260, 7370)]:
    m = 160
    crop = P[y0 - m:y1 + m, x0 - m:x1 + m]
    small = cv2.resize(crop, None, fx=0.125, fy=0.125, interpolation=cv2.INTER_AREA)
    sm = np.zeros(small.shape[:2], np.uint8); sm[m // 8:-m // 8, m // 8:-m // 8] = 255
    small = cv2.inpaint(small, sm, 8, cv2.INPAINT_TELEA)
    big = cv2.resize(small, (crop.shape[1], crop.shape[0]), interpolation=cv2.INTER_CUBIC)
    P[y0:y1, x0:x1] = big[m:-m, m:-m]

# 2. The sea past the frame: the frame's edge colours spread outwards and eased into one deep blue.
ox = int(round(SCALE * U0 + CX)); oy = int(round(SCALE * U0 + CY))   # poster px of the extended image's corner
N = int(SCALE * (U1 - U0))
D = 8
inner = P[fy0:fy1, fx0:fx1]
edge = np.concatenate([inner[:30].reshape(-1, 3), inner[-30:].reshape(-1, 3), inner[:, :30].reshape(-1, 3), inner[:, -30:].reshape(-1, 3)])
SEA = np.median(edge, axis=0).astype(np.float32)
print('sea', SEA)
small = np.zeros((N // D, N // D, 3), np.float32); have = np.zeros((N // D, N // D), np.float32)
sx0, sy0 = (fx0 - ox) // D, (fy0 - oy) // D
si = cv2.resize(inner, (inner.shape[1] // D, inner.shape[0] // D), interpolation=cv2.INTER_AREA).astype(np.float32)
small[sy0:sy0 + si.shape[0], sx0:sx0 + si.shape[1]] = si
have[sy0:sy0 + si.shape[0], sx0:sx0 + si.shape[1]] = 1
num = cv2.GaussianBlur(small * have[..., None], (0, 0), 40); den = cv2.GaussianBlur(have, (0, 0), 40)[..., None]
spread = num / np.maximum(den, 1e-4)
dist = cv2.distanceTransform((1 - have).astype(np.uint8), cv2.DIST_L2, 5)
t = np.clip(dist / 60, 0, 1)[..., None]
fill = spread * (1 - t) + SEA * t
fill = np.where(den > 1e-3, fill, SEA)
E = cv2.resize(fill.astype(np.uint8), (N, N), interpolation=cv2.INTER_CUBIC)
# Feather the poster into it over 40 px.
f = 40
hh, ww = inner.shape[:2]
rx = np.minimum(np.arange(ww) + 1, ww - np.arange(ww))[None, :]
ry = np.minimum(np.arange(hh) + 1, hh - np.arange(hh))[:, None]
ramp = np.minimum(rx, ry) / f
a = np.clip(ramp, 0, 1)[..., None]
ex, ey = fx0 - ox, fy0 - oy
reg = E[ey:ey + inner.shape[0], ex:ex + inner.shape[1]].astype(np.float32)
E[ey:ey + inner.shape[0], ex:ex + inner.shape[1]] = (inner * a + reg * (1 - a)).astype(np.uint8)
del P, inner, reg

# 3. Tiles: 1024 px, level f covers 256 / 2^f units each.
def tile(f, ty, tx):
    u = 256 / 2 ** f
    ux, uy = tx * u, ty * u
    x0 = (ux - U0) * SCALE; y0 = (uy - U0) * SCALE; s = u * SCALE
    M = np.array([[s / 1024, 0, x0], [0, s / 1024, y0]], np.float32)
    if s > 1024:   # shrinking: average first so it doesn't shimmer
        k = s / 1024
        crop = E[max(int(y0), 0):int(y0 + s) + 1, max(int(x0), 0):int(x0 + s) + 1]
        im = cv2.resize(crop, (max(1, int(round(crop.shape[1] / k))), max(1, int(round(crop.shape[0] / k)))), interpolation=cv2.INTER_AREA)
        canvas = np.empty((1024, 1024, 3), np.uint8); canvas[:] = SEA.astype(np.uint8)
        px, py = int(round((max(x0, 0) - x0) / k)), int(round((max(y0, 0) - y0) / k))
        h, w = min(im.shape[0], 1024 - py), min(im.shape[1], 1024 - px)
        canvas[py:py + h, px:px + w] = im[:h, :w]
        return canvas
    im = cv2.warpAffine(E, M, (1024, 1024), flags=cv2.INTER_LANCZOS4 | cv2.WARP_INVERSE_MAP,
                        borderMode=cv2.BORDER_CONSTANT, borderValue=tuple(int(v) for v in SEA))
    if s < 700:    # enlarged a lot: a little sharpening keeps lines and lettering crisp
        blur = cv2.GaussianBlur(im, (0, 0), 1.6)
        im = cv2.addWeighted(im, 1.45, blur, -0.45, 0)
    return im

count = 0
for f in range(-2, 4):
    u = 256 / 2 ** f
    n = int(1024 / u)
    root = f'{OUT}/{"tiles-low" if f < 0 else "tiles"}/oficial/{f}'
    os.makedirs(root, exist_ok=True)
    for ty in range(n):
        for tx in range(n):
            if (tx + 1) * u <= TILES[0] or tx * u >= TILES[2] or (ty + 1) * u <= TILES[1] or ty * u >= TILES[3]:
                continue
            Image.fromarray(tile(f, ty, tx)).save(f'{root}/{f},{ty},{tx}.webp', quality=82, method=4)
            count += 1
    print('level', f, 'done', flush=True)
print(count, 'tiles')
