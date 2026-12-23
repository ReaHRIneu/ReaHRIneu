"""마스코트를 로고 시트에서 다시 따서 투명 그림을 만든다.

사용법: python tools/cut-mascot.py <로고 시트 png>   (Pillow, numpy 필요)
결과: assets/mascot.webp(2배 크기), assets/logo.png(144x144)

캐릭터는 어두운 윤곽선 바깥을 모두 지운다. 경계 화소는 윤곽선 색으로 바꿔 밝은 배경색이 남지 않게 한다.
별과 꼬리는 윤곽선이 없으므로 색이 진한 부분만 남긴다.
"""
import sys
from collections import deque
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

ASSETS = Path(__file__).resolve().parents[1] / 'assets'
BOX = (30, 20, 510, 500)
RING = (117, 256)  # 등불 고리 안쪽(뚫려야 하는 곳)
GAP = ((160, 380), (176, 394))  # 등불과 몸 사이: 여기서 막아 안쪽 그림이 지워지지 않게 한다
SPARK = (45, 125, 95, 175)  # 검은 별: 빛 번짐 대신 고른 연두 테두리를 두른다
RIM = (178, 232, 130)
STEPS = ((1, 0), (-1, 0), (0, 1), (0, -1))


def flood(mask, seeds):
    seen = np.zeros_like(mask)
    q = deque(seeds)
    while q:
        y, x = q.popleft()
        if 0 <= y < mask.shape[0] and 0 <= x < mask.shape[1] and mask[y, x] and not seen[y, x]:
            seen[y, x] = True
            q.extend((y + a, x + b) for a, b in STEPS)
    return seen


def bleed(rgb, solid, times):
    """불투명한 화소의 색을 바깥으로 번지게 한다."""
    rgb, solid = rgb.copy(), solid.copy()
    for _ in range(times):
        total, count = np.zeros_like(rgb), np.zeros(solid.shape)
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                s = np.roll(solid, (dy, dx), (0, 1))
                total += np.roll(rgb, (dy, dx), (0, 1)) * s[..., None]
                count += s
        new = ~solid & (count > 0)
        rgb[new] = total[new] / count[new][:, None]
        solid |= new
    return rgb


def step(x, lo, hi):
    t = np.clip((x - lo) / (hi - lo), 0, 1)
    return t * t * (3 - 2 * t)


rgb = np.asarray(Image.open(sys.argv[1]).convert('RGB').crop(BOX)).astype(float)
h, w, _ = rgb.shape
lum = rgb @ (.299, .587, .114)
chroma = rgb.max(2) - rgb.min(2)
border = [(y, x) for y in range(h) for x in (0, w - 1)] + [(y, x) for x in range(w) for y in (0, h - 1)]

open_ = lum > 95
for t in np.linspace(0, 1, 40):
    (x0, y0), (x1, y1) = GAP
    y, x = round(y0 + (y1 - y0) * t), round(x0 + (x1 - x0) * t)
    open_[y - 1:y + 2, x - 1:x + 2] = False
outside = flood(open_, border + [RING[::-1]])
# 윤곽선으로 둘러싸인 가장 큰 덩어리 = 캐릭터
body = flood(~outside, [(h // 2, w // 2)])
near = np.asarray(Image.fromarray((body * 255).astype('uint8')).filter(ImageFilter.MaxFilter(3))) > 0
alpha = np.where(body, 1.0, np.where(near, step((243 - lum) / 200, .12, .8), 0))
inner = np.asarray(Image.fromarray((body * 255).astype('uint8')).filter(ImageFilter.MinFilter(3))) > 0
color = np.where((near & ~inner & (lum > 60))[..., None], bleed(rgb, body & (lum < 60), 4), rgb)

# 별과 꼬리: 배경보다 색이 진한 덩어리
far = ~(np.asarray(Image.fromarray((body * 255).astype('uint8')).filter(ImageFilter.MaxFilter(7))) > 0)
vivid = far & ((chroma > 62) | (lum < 110))
x0, y0, x1, y1 = SPARK
core = np.zeros_like(far)
core[y0:y1, x0:x1] = lum[y0:y1, x0:x1] < 110
vivid[y0:y1, x0:x1] = False
left, seen = vivid.copy(), np.zeros_like(vivid)
for y, x in zip(*np.nonzero(vivid)):
    if left[y, x]:
        part = flood(left, [(y, x)])
        left &= ~part
        if part.sum() >= 150 and not (x > 45 and y > 300):  # 작은 조각과 등불 옆 번짐은 버린다
            seen |= part
soft = np.asarray(Image.fromarray((seen * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(2))) / 255
soft = np.where(far, step(soft, .36, .66), 0)
color = np.where((soft > alpha)[..., None], bleed(rgb, seen & ((chroma > 66) | (lum < 110)), 6), color)
alpha = np.maximum(alpha, soft)
blur = lambda m, r: np.asarray(Image.fromarray((m * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(r))) / 255
rim, fill = step(blur(core, 1.6), .06, .2), step(blur(core, .7), .3, .7)
mixed = np.array(RIM) * (1 - fill[..., None]) + np.array((21, 20, 38)) * fill[..., None]
color = np.where((rim > 0)[..., None], mixed, color)
alpha = np.maximum(alpha, rim)

ys, xs = np.nonzero(alpha > .05)
cut = slice(ys.min(), ys.max() + 1), slice(xs.min(), xs.max() + 1)
alpha, color = np.pad(alpha[cut], 4), np.pad(color[cut], ((4, 4), (4, 4), (0, 0)))

color = bleed(color, alpha > .6, 6)  # 투명한 쪽에도 그림 색을 채워 두면 키울 때 검은 테가 생기지 않는다


def resize(scale=None, size=None):
    size = size or (alpha.shape[1] * scale, alpha.shape[0] * scale)
    f = lambda c: np.asarray(Image.fromarray(c.astype('float32')).resize(size, Image.BICUBIC if scale else Image.LANCZOS))
    a = f(alpha)
    out = np.dstack([f(color[..., i]) for i in range(3)])
    if scale:  # 윤곽선의 톱니를 고르게 편다
        a = np.asarray(Image.fromarray((a.clip(0, 1) * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(2))) / 255
        a = step(a, .3, .7)
    return Image.fromarray(np.dstack([out, a * 255]).clip(0, 255).round().astype('uint8'), 'RGBA')


big = resize(scale=2)
big.save(ASSETS / 'mascot.webp', quality=92, method=6, exact=True)
k = 144 / max(alpha.shape)
small = resize(size=(round(alpha.shape[1] * k), round(alpha.shape[0] * k)))
logo = Image.new('RGBA', (144, 144))
logo.paste(small, ((144 - small.width) // 2, (144 - small.height) // 2))
logo.save(ASSETS / 'logo.png', optimize=True)
print('mascot', big.size)
