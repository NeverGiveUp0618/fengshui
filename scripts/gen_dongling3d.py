#!/usr/bin/env python3
"""
Generate 6 exact 1:1 3D terrain heightmaps + lush-green-on-warm-gold top-down base guides
matching the two Dongling Fengshui ebooks:
  Book 1: 《东灵天星风水·峦头卷 流星赶穴法卷》
  Book 2: 《东灵天星风水·峦头卷 天机阴阳定穴法》
Edges smoothly blend to y=0 so the mountain rises seamlessly from an infinite sunlit plain.
"""
import json, math, os, numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_DIR = os.path.join(ROOT, "assets", "terrain3d")
TMP_DIR = "/tmp/dongling3d"
os.makedirs(OUT_DIR, exist_ok=True)
os.makedirs(TMP_DIR, exist_ok=True)

N = 256
ys, xs = np.mgrid[0:N, 0:N]
X = -1.0 + 2.0 * xs / (N - 1)
Y = -1.0 + 2.0 * ys / (N - 1)

# Smooth radial/edge falloff so borders blend cleanly into flat ground (y=0)
edge_x = np.clip((1.0 - np.abs(X)) / 0.14, 0.0, 1.0)
edge_y = np.clip((1.0 - np.abs(Y)) / 0.14, 0.0, 1.0)
EDGE_MASK = (edge_x * edge_x * (3 - 2 * edge_x)) * (edge_y * edge_y * (3 - 2 * edge_y))

def fbm(seed=0, octaves=5):
    rng = np.random.default_rng(seed)
    out = np.zeros_like(X, dtype=np.float64)
    amp, freq = 0.5, 2.4
    for _ in range(octaves):
        g = int(max(4, round(freq * 4)))
        grid = rng.random((g + 2, g + 2))
        u = (X + 1.0) * 0.5 * g
        v = (Y + 1.0) * 0.5 * g
        iu = np.clip(u.astype(int), 0, g)
        iv = np.clip(v.astype(int), 0, g)
        fu = u - iu; fv = v - iv
        su = fu * fu * (3 - 2 * fu); sv = fv * fv * (3 - 2 * fv)
        n00 = grid[iv, iu]; n10 = grid[iv, iu + 1]
        n01 = grid[iv + 1, iu]; n11 = grid[iv + 1, iu + 1]
        val = (n00 * (1 - su) + n10 * su) * (1 - sv) + (n01 * (1 - su) + n11 * su) * sv
        out += amp * (val - 0.5) * 2.0
        freq *= 2.05; amp *= 0.5
    return out

def peak(cx, cy, h, rx, ry=None, rot=0.0):
    ry = ry or rx
    dx = X - cx; dy = Y - cy
    if rot:
        c, s = math.cos(rot), math.sin(rot)
        dx, dy = dx * c - dy * s, dx * s + dy * c
    return h * np.exp(-((dx / rx) ** 2 + (dy / ry) ** 2))

def flat_top(cx, cy, h, rx, ry=None, power=2.4, rot=0.0):
    ry = ry or rx
    dx = X - cx; dy = Y - cy
    if rot:
        c, s = math.cos(rot), math.sin(rot)
        dx, dy = dx * c - dy * s, dx * s + dy * c
    d2 = (dx / rx) ** 2 + (dy / ry) ** 2
    return h * np.exp(-(d2 ** power))

def ridge(pts):
    best = np.zeros_like(X, dtype=np.float64)
    for i in range(len(pts) - 1):
        x1, y1, h1, w1 = pts[i]
        x2, y2, h2, w2 = pts[i + 1]
        vx, vy = x2 - x1, y2 - y1
        l2 = vx * vx + vy * vy + 1e-8
        t = np.clip(((X - x1) * vx + (Y - y1) * vy) / l2, 0.0, 1.0)
        px = x1 + vx * t; py = y1 + vy * t
        h = h1 + (h2 - h1) * t; w = w1 + (w2 - w1) * t
        d2 = ((X - px) ** 2 + (Y - py) ** 2) / (w * w)
        best = np.maximum(best, h * np.exp(-d2))
    return best

def dist_poly(pts):
    best = np.full_like(X, 1e9, dtype=np.float64)
    for i in range(len(pts) - 1):
        x1, y1 = pts[i]; x2, y2 = pts[i + 1]
        vx, vy = x2 - x1, y2 - y1
        l2 = vx * vx + vy * vy + 1e-8
        t = np.clip(((X - x1) * vx + (Y - y1) * vy) / l2, 0.0, 1.0)
        d = np.hypot(X - (x1 + vx * t), Y - (y1 + vy * t))
        best = np.minimum(best, d)
    return best

def gentle_erosion(h, droplets=12000, seed=42):
    """Gentle natural surface erosion keeping smooth grassy book-style mounds without harsh volcano jaggedness."""
    H = h.copy().astype(np.float64)
    rng = np.random.default_rng(seed)
    hmin, hmax = H.min(), H.max()
    if hmax - hmin < 1e-5:
        return H
    H = (H - hmin) / (hmax - hmin)
    for _ in range(droplets):
        px = rng.uniform(3, N - 4)
        py = rng.uniform(3, N - 4)
        dx, dy, speed, water, sed = 0.0, 0.0, 1.0, 1.0, 0.0
        for _step in range(28):
            ix, iy = int(px), int(py)
            if ix < 1 or iy < 1 or ix >= N - 2 or iy >= N - 2:
                break
            fx, fy = px - ix, py - iy
            h00, h10, h01, h11 = H[iy, ix], H[iy, ix + 1], H[iy + 1, ix], H[iy + 1, ix + 1]
            gx = (h10 - h00) * (1 - fy) + (h11 - h01) * fy
            gy = (h01 - h00) * (1 - fx) + (h11 - h10) * fx
            cur_h = (h00 * (1 - fx) + h10 * fx) * (1 - fy) + (h01 * (1 - fx) + h11 * fx) * fy
            dx = dx * 0.3 - gx * 0.7; dy = dy * 0.3 - gy * 0.7
            ln = math.hypot(dx, dy)
            if ln < 1e-6:
                break
            dx /= ln; dy /= ln
            nx, ny = px + dx, py + dy
            if nx < 1 or ny < 1 or nx >= N - 2 or ny >= N - 2:
                break
            nix, niy = int(nx), int(ny)
            nfx, nfy = nx - nix, ny - niy
            nh = (H[niy, nix] * (1 - nfx) + H[niy, nix + 1] * nfx) * (1 - nfy) + \
                 (H[niy + 1, nix] * (1 - nfx) + H[niy + 1, nix + 1] * nfx) * nfy
            dh = nh - cur_h
            cap = max(-dh * speed * water * 2.4, 0.003)
            if sed > cap or dh > 0:
                dep = min(dh, sed) if dh > 0 else (sed - cap) * 0.14
                sed -= dep
                H[iy, ix] += dep * (1 - fx) * (1 - fy); H[iy, ix + 1] += dep * fx * (1 - fy)
                H[iy + 1, ix] += dep * (1 - fx) * fy; H[iy + 1, ix + 1] += dep * fx * fy
            else:
                er = min((cap - sed) * 0.14, -dh)
                sed += er
                H[iy, ix] -= er * (1 - fx) * (1 - fy); H[iy, ix + 1] -= er * fx * (1 - fy)
                H[iy + 1, ix] -= er * (1 - fx) * fy; H[iy + 1, ix + 1] -= er * fx * fy
            speed = math.sqrt(max(0.01, speed * speed + max(0.0, -dh) * 3.5))
            water *= 0.96
            px, py = nx, ny
    return hmin + H * (hmax - hmin)

BASE_PROMPT = (
    "ultra crisp top-down vertical aerial 3D terrain texture map of lush velvety green grass-covered hills "
    "rising smoothly from a flat warm golden-ochre sandy earth plain, soft rich emerald and moss green grass canopy "
    "on rounded hill slopes, subtle warm tan-yellow exposed soil texture on steeper flanks, "
    "clean bright natural daylight, realistic 3D fengshui landform visualization style, "
    "no text, no labels, no arrows, no buildings, no clouds, no black border, 8k"
)

def build_models():
    models = []

    # 1. 父母山入首与胎息孕育（书一 p45）
    n1 = fbm(seed=101, octaves=5)
    h = np.zeros_like(X)
    # 父母山（入首）在左上偏北，厚重开两翅
    h += peak(-0.28, -0.34, 155, 0.34, 0.26, -0.25)
    h += ridge([[-0.65, -0.10, 88, 0.18], [-0.28, -0.34, 142, 0.20], [0.02, -0.10, 62, 0.10], [0.16, 0.08, 108, 0.18], [0.46, 0.42, 46, 0.14]])
    # 玄武脑（穴星）与前垂乳突 + 两侧微抱
    h += peak(0.16, 0.08, 28, 0.20, 0.18)
    h += peak(0.46, 0.42, 18, 0.14, 0.14)
    h += ridge([[0.16, 0.08, 70, 0.14], [0.48, -0.14, 52, 0.14], [0.68, 0.18, 34, 0.12]])
    h += ridge([[0.16, 0.08, 70, 0.14], [-0.08, 0.38, 48, 0.14], [0.10, 0.64, 28, 0.12]])
    # 远后护山
    h += peak(0.56, -0.58, 76, 0.24, 0.18)
    h = (h + np.maximum(0, h / 120.0) * 14 * n1) * EDGE_MASK
    h = gentle_erosion(np.clip(h, 0, None), droplets=11000, seed=101) * EDGE_MASK
    models.append({
        "id": "dl_fumu", "book": "流星赶穴法卷", "page": "p45",
        "name": "父母山入首与胎息孕育", "cat": "书一 · 辨龙格",
        "sub": "父母山(胎) → 束气(息) → 玄武脑(孕) → 乳突(育)",
        "lec": "B4", "src": "《流星赶穴法卷》p45｜对应精讲 B4/B6", "spanM": 1000,
        "teach": "玄武顶后一节之山名曰「父母山」，要合吉星、张得两翅。父母之下落脉处为「胎」，其下束气细处为「息」，再起星面玄武顶为「孕」，前垂融结乳突处为「育」。古语云「未论千里来龙，且看到头融结」。",
        "defaultCam": {"yaw": -0.55, "pitch": 0.48, "dist": 21.5},
        "defaultPoint": [0.46, 0.42], "defaultBearing": 135, "defaultProfile": [-0.36, -0.40, 0.62, 0.58],
        "ridgeLines": [[[-0.28, -0.34], [-0.08, -0.18], [0.02, -0.10], [0.16, 0.08], [0.46, 0.42]]],
        "xueDots": [{"x": 0.46, "y": 0.42, "r": 0.06, "label": "乳突(育)"}],
        "waterLines": [],
        "markers": [
            {"x": -0.28, "y": -0.34, "label": "父母山【入首】", "kind": "long"},
            {"x": 0.02, "y": -0.10, "label": "束气(胎息)", "kind": "guoxia"},
            {"x": 0.16, "y": 0.08, "label": "玄武脑(穴星顶)", "kind": "long"},
            {"x": 0.46, "y": 0.42, "label": "乳突(结穴处)", "kind": "xue"},
        ],
        "H": h
    })

    # 2. 横龙入首与鬼山乐山（书一 p70）
    n2 = fbm(seed=202, octaves=5)
    h = np.zeros_like(X)
    # 东西向横来绵延龙脉，起伏顿跌
    h += ridge([
        [-0.82, 0.10, 96, 0.17], [-0.52, 0.18, 112, 0.16], [-0.22, 0.14, 98, 0.15],
        [0.08, 0.18, 118, 0.18], [0.40, 0.22, 108, 0.18], [0.74, 0.28, 84, 0.16]
    ])
    # 侧身开面小怀抱（穴场）
    h += ridge([[0.08, 0.18, 80, 0.12], [-0.04, 0.46, 54, 0.11]])
    h += ridge([[0.38, 0.22, 82, 0.12], [0.50, 0.48, 56, 0.11]])
    # 穴星背后拖出短小鬼山（支撑不长不劫气）
    h += ridge([[0.22, 0.18, 86, 0.12], [0.22, -0.14, 62, 0.10], [0.22, -0.26, 26, 0.07]])
    # 更后方独立特乐山（高峙枕托）
    h += peak(0.22, -0.60, 128, 0.26, 0.20)
    h += peak(-0.06, -0.58, 62, 0.16, 0.14) + peak(0.48, -0.56, 60, 0.16, 0.14)
    h = (h + np.maximum(0, h / 110.0) * 12 * n2) * EDGE_MASK
    h = gentle_erosion(np.clip(h, 0, None), droplets=11000, seed=202) * EDGE_MASK
    models.append({
        "id": "dl_henglong", "book": "流星赶穴法卷", "page": "p70",
        "name": "横龙入首与鬼山乐山", "cat": "书一 · 辨龙格",
        "sub": "横脉侧身结穴 · 穴后拖鬼山 · 远枕特乐山",
        "lec": "C9", "src": "《流星赶穴法卷》p70｜对应精讲 C8/C9", "spanM": 1300,
        "teach": "横龙结穴是龙脉侧身入首，没有正后方直来星顶，故必以「鬼山、乐山」作后靠佐证：穴后拖出之短山为鬼山（不能太长太大，否则为鬼劫）；后方挺然枕托之山为乐山（分特乐、借乐、虚乐）。无鬼无乐多为假穴。",
        "defaultCam": {"yaw": 0.18, "pitch": 0.52, "dist": 22.0},
        "defaultPoint": [0.22, 0.34], "defaultBearing": 180, "defaultProfile": [0.22, -0.70, 0.22, 0.65],
        "ridgeLines": [
            [[-0.80, 0.10], [-0.52, 0.18], [-0.22, 0.14], [0.08, 0.18], [0.40, 0.22], [0.72, 0.28]],
            [[0.22, 0.18], [0.22, -0.22]]
        ],
        "xueDots": [{"x": 0.22, "y": 0.36, "r": 0.08, "label": "横龙穴场"}, {"x": 0.22, "y": -0.60, "r": 0.05, "label": "特乐山"}],
        "waterLines": [],
        "markers": [
            {"x": -0.52, "y": 0.18, "label": "横来主龙", "kind": "long"},
            {"x": 0.22, "y": 0.36, "label": "横龙结穴(侧身开面)", "kind": "xue"},
            {"x": 0.22, "y": -0.14, "label": "鬼山(穴后撑托)", "kind": "sha"},
            {"x": 0.22, "y": -0.60, "label": "特乐山(后枕)", "kind": "sha"},
        ],
        "H": h
    })

    # 3. 正体平脑天财（书二 p25：正面玉屏方平，侧面舒缓开面）
    n3 = fbm(seed=303, octaves=5)
    h = np.zeros_like(X)
    # 端庄方平大土星玉屏（两肩微微饱满如双脑）
    h += flat_top(0.0, -0.18, 148, 0.44, 0.24, power=2.6)
    h += peak(-0.24, -0.18, 14, 0.16, 0.14) + peak(0.24, -0.18, 14, 0.16, 0.14)
    # 前坡舒缓向前展开「开面」与垂珠微突
    h += ridge([[0.0, -0.06, 118, 0.32], [0.0, 0.28, 56, 0.28], [0.0, 0.56, 22, 0.22]])
    h += peak(0.0, 0.30, 14, 0.13, 0.11)
    h = (h + np.maximum(0, h / 120.0) * 10 * n3) * EDGE_MASK
    h = gentle_erosion(np.clip(h, 0, None), droplets=10000, seed=303) * EDGE_MASK
    models.append({
        "id": "dl_tiancai", "book": "天机阴阳定穴法", "page": "p25",
        "name": "正体平脑天财（玉屏土星）", "cat": "书二 · 天机九星",
        "sub": "正面方平如玉屏 · 侧看舒缓开面垂珠",
        "lec": "C11", "src": "《天机阴阳定穴法》p25｜对应精讲 C11/B11", "spanM": 900,
        "teach": "土若屏风四角方，面平脚窄更端庄。平脑土星名【玉屏】，正面看顶平如屏风，转到侧面看可见前坡舒缓开面、倒气垂珠始堪扦。书里需截正、侧两张图，此处可 360° 自由旋转对照正面与侧看开面！",
        "defaultCam": {"yaw": 0.62, "pitch": 0.34, "dist": 20.5},
        "defaultPoint": [0.0, 0.30], "defaultBearing": 180, "defaultProfile": [0.0, -0.58, 0.0, 0.72],
        "ridgeLines": [[[-0.44, -0.18], [-0.26, -0.18], [0.26, -0.18], [0.44, -0.18]]],
        "xueDots": [{"x": 0.0, "y": 0.30, "r": 0.10, "label": "侧看开面穴晕"}],
        "waterLines": [],
        "markers": [
            {"x": -0.24, "y": -0.18, "label": "左脑", "kind": "long"},
            {"x": 0.24, "y": -0.18, "label": "右脑(平顶玉屏)", "kind": "long"},
            {"x": 0.0, "y": 0.30, "label": "侧看开面(垂珠穴晕)", "kind": "xue"},
        ],
        "H": h
    })

    # 4. 眠体星峰地穴（书二 p12）
    n4 = fbm(seed=404, octaves=5)
    h = np.zeros_like(X)
    # 整体宽阔低平如卧的圆形眠体山丘
    h += flat_top(0.0, 0.0, 74, 0.68, 0.62, power=2.0)
    # 顶部微微内敛成浅圆盘，中心微隆一小泡为地穴
    h -= peak(0.0, 0.02, 18, 0.36, 0.32)
    h += peak(0.0, 0.02, 10, 0.14, 0.12)
    h = (h + np.maximum(0, h / 70.0) * 6 * n4) * EDGE_MASK
    h = gentle_erosion(np.clip(h, 0, None), droplets=8000, seed=404) * EDGE_MASK
    models.append({
        "id": "dl_mianti", "book": "天机阴阳定穴法", "page": "p12",
        "name": "眠体星峰 · 地穴", "cat": "书二 · 三势三停",
        "sub": "山势低伏如卧 · 四应皆低 · 多结地穴",
        "lec": "C11", "src": "《天机阴阳定穴法》p12（坐立眠三势）", "spanM": 1000,
        "teach": "星体分坐、立、眠三势。眠体星峰山势平缓低伏如人仰卧，高而不陡、四面微环，穴多结在低平舒展之处（地穴，四应皆低），取其平夷藏聚之气。",
        "defaultCam": {"yaw": 0.0, "pitch": 0.56, "dist": 21.0},
        "defaultPoint": [0.0, 0.02], "defaultBearing": 180, "defaultProfile": [-0.72, 0.02, 0.72, 0.02],
        "ridgeLines": [[[-0.45, 0.02], [0.45, 0.02]]],
        "xueDots": [{"x": 0.0, "y": 0.02, "r": 0.09, "label": "地穴(四应皆低)"}],
        "waterLines": [],
        "markers": [
            {"x": 0.0, "y": 0.02, "label": "地穴(四应皆低)", "kind": "xue"},
            {"x": 0.0, "y": 0.48, "label": "眠体星峰(山势如卧)", "kind": "long"},
        ],
        "H": h
    })

    # 5. 白虎入堂（书二 p45：附三十六绝穴 / 穴星十四病）
    n5 = fbm(seed=505, octaves=5)
    h = np.zeros_like(X)
    # 后方圆尖穴星
    h += peak(0.0, -0.44, 152, 0.32, 0.26)
    # 右侧（青龙砂，书图视角从前看在右）短抱
    h += ridge([[0.18, -0.34, 108, 0.14], [0.54, -0.06, 74, 0.14], [0.38, 0.18, 48, 0.12]])
    # 左侧（白虎砂，书图视角在左前方）长而高昂，一路横穿拐入明堂正前！
    h += ridge([
        [-0.18, -0.34, 112, 0.14], [-0.58, -0.06, 92, 0.15],
        [-0.56, 0.28, 86, 0.15], [-0.14, 0.46, 82, 0.15], [0.46, 0.48, 72, 0.14]
    ])
    h = (h + np.maximum(0, h / 110.0) * 11 * n5) * EDGE_MASK
    h = gentle_erosion(np.clip(h, 0, None), droplets=11000, seed=505) * EDGE_MASK
    w_line = [[-0.74, -0.20], [-0.78, 0.16], [-0.64, 0.56], [-0.08, 0.72], [0.66, 0.68], [0.84, 0.54]]
    models.append({
        "id": "dl_baihu", "book": "天机阴阳定穴法", "page": "p45",
        "name": "白虎入堂（凶局对照）", "cat": "书二 · 穴星十四病",
        "sub": "白虎高昂横穿明堂 · 配合来去水辨吉凶",
        "lec": "C19", "src": "《天机阴阳定穴法》p45｜对应精讲 C19", "spanM": 1100,
        "teach": "书云：「白虎入明堂，儿孙主少亡。盖虎山高昂，谓之啣尸；又入明堂，谓之拭泪，俱大凶。若水倒右，白虎宜强，不以此拘。」转到高空俯视可清楚看到白虎长臂横扫堂前与水流走向。",
        "defaultCam": {"yaw": 0.06, "pitch": 0.62, "dist": 22.0},
        "defaultPoint": [0.0, -0.06], "defaultBearing": 180, "defaultProfile": [0.0, -0.58, 0.0, 0.68],
        "ridgeLines": [
            [[0.0, -0.44], [0.54, -0.06], [0.38, 0.18]],
            [[0.0, -0.44], [-0.58, -0.06], [-0.56, 0.28], [-0.14, 0.46], [0.46, 0.48]]
        ],
        "xueDots": [],
        "waterLines": [w_line],
        "markers": [
            {"x": 0.0, "y": -0.44, "label": "穴星", "kind": "long"},
            {"x": 0.46, "y": -0.04, "label": "青龙砂", "kind": "sha"},
            {"x": -0.14, "y": 0.46, "label": "白虎入堂(凶)", "kind": "xiong"},
            {"x": -0.74, "y": -0.12, "label": "水来", "kind": "shui"},
            {"x": 0.74, "y": 0.60, "label": "水去", "kind": "shui"},
        ],
        "H": h
    })

    # 6. 仰瓦绝（书二 p45）
    n6 = fbm(seed=606, octaves=5)
    h = np.zeros_like(X)
    # 宽阔高大穴星，两肩高耸如马鞍双峰，前坡中央深深凹陷成仰瓦敞口！
    h += peak(-0.34, -0.26, 152, 0.34, 0.34)
    h += peak(0.32, -0.24, 158, 0.34, 0.34)
    h += ridge([[-0.42, -0.16, 125, 0.18], [-0.58, 0.32, 96, 0.18], [-0.46, 0.62, 52, 0.15]])
    h += ridge([[0.40, -0.16, 128, 0.18], [0.56, 0.32, 98, 0.18], [0.44, 0.62, 54, 0.15]])
    # 中央连接脊略低，前坡大幅下凹成仰放的瓦片直泻平地
    h += peak(0.0, -0.28, 108, 0.26, 0.18)
    d_gou = dist_poly([[0.0, -0.18], [0.0, 0.24], [0.0, 0.78]])
    h -= 92 * np.exp(-(d_gou / 0.24) ** 2) * np.clip((Y + 0.32) * 2.4, 0.0, 1.0)
    h = (h + np.maximum(0, h / 110.0) * 11 * n6) * EDGE_MASK
    h = gentle_erosion(np.clip(h, 0, None), droplets=11000, seed=606) * EDGE_MASK
    models.append({
        "id": "dl_yangwa", "book": "天机阴阳定穴法", "page": "p45",
        "name": "仰瓦绝（凶穴）", "cat": "书二 · 穴星十四病",
        "sub": "两肩高起中间仰凹 · 气散不融结",
        "lec": "C19", "src": "《天机阴阳定穴法》p45｜对应精讲 C19", "spanM": 1000,
        "teach": "《雪心赋》云：「穴后须防仰瓦。」盖后宫仰瓦如一片仰放的瓦槽，雨水直泻、生气不融结，何得有地？切一下横剖面可一眼看清中间深陷的凹槽（惟天财穴又喜微仰瓦，需辨星体）。",
        "defaultCam": {"yaw": -0.14, "pitch": 0.36, "dist": 20.5},
        "defaultPoint": [0.0, 0.18], "defaultBearing": 180, "defaultProfile": [-0.66, 0.18, 0.66, 0.18],
        "ridgeLines": [[[-0.54, -0.12], [-0.32, -0.26], [0.0, -0.28], [0.32, -0.24], [0.52, -0.10]]],
        "xueDots": [],
        "waterLines": [],
        "markers": [
            {"x": 0.0, "y": -0.26, "label": "穴星凹顶", "kind": "long"},
            {"x": 0.0, "y": 0.26, "label": "仰瓦绝(深凹泄气)", "kind": "xiong"},
        ],
        "H": h
    })

    return models

def save_height_and_guide(m):
    H = m["H"]
    hmin, hmax = 0.0, float(max(20.0, H.max()))
    norm = np.clip((H - hmin) / (hmax - hmin), 0.0, 1.0)

    # 16-bit RG encoded heightmap PNG
    q16 = np.round(norm * 65535.0).astype(np.uint16)
    rg = np.zeros((N, N, 3), dtype=np.uint8)
    rg[:, :, 0] = (q16 >> 8) & 255
    rg[:, :, 1] = q16 & 255
    h_path = os.path.join(OUT_DIR, f"{m['id']}_h.png")
    Image.fromarray(rg, mode="RGB").save(h_path, optimize=True)

    # Exact Dongling book palette base guide:
    # Flat plain (norm ~ 0) -> warm golden-ochre (#c8bb6a = 200, 187, 106)
    # Mountain slopes (norm > 0.06) -> lush velvety grass green (#447329 ~ #5b8b34)
    # Steep flanks -> subtle warm sandy earth (#9e9855) blending through grass
    gy, gx = np.gradient(H, (m["spanM"] / (N - 1)))
    slope = np.hypot(gx, gy)
    lx, ly, lz = -0.45, -0.50, 0.74
    inv = 1.0 / np.sqrt(gx * gx + gy * gy + 1.0)
    shade = np.clip(0.72 + 0.38 * np.maximum(0.0, (-gx * lx - gy * ly + lz) * inv), 0.52, 1.12)

    plain = np.array([202.0, 188.0, 104.0])
    grass_lo = np.array([64.0, 106.0, 38.0])
    grass_hi = np.array([92.0, 134.0, 48.0])
    earth = np.array([158.0, 146.0, 86.0])

    # Smooth transition from golden plain to lush green mountain
    g_mask = np.clip((norm - 0.025) / 0.14, 0.0, 1.0)
    g_mask = g_mask * g_mask * (3 - 2 * g_mask)
    s_mask = np.clip((slope - 0.32) / 0.45, 0.0, 0.55)

    grass = grass_lo[None, None, :] * (1 - norm[:, :, None] * 0.4) + grass_hi[None, None, :] * (norm[:, :, None] * 0.4)
    hill = grass * (1 - s_mask[:, :, None]) + earth[None, None, :] * s_mask[:, :, None]
    rgb = plain[None, None, :] * (1 - g_mask[:, :, None]) + hill * g_mask[:, :, None]
    rgb = np.clip(rgb * shade[:, :, None], 0, 255).astype(np.uint8)

    guide = Image.fromarray(rgb, mode="RGB").resize((1024, 1024), Image.BICUBIC)
    g_path = os.path.join(TMP_DIR, f"{m['id']}_base.png")
    guide.save(g_path)
    print(f"Built {m['id']}: 0..{hmax:.1f}m | h={os.path.getsize(h_path)}B")

    return {
        "id": m["id"], "book": m["book"], "page": m["page"],
        "name": m["name"], "cat": m["cat"], "sub": m["sub"],
        "lec": m["lec"], "src": m["src"], "spanM": m["spanM"],
        "minH": 0.0, "maxH": round(hmax, 1),
        "teach": m["teach"],
        "defaultCam": m["defaultCam"],
        "defaultPoint": m["defaultPoint"], "defaultBearing": m["defaultBearing"],
        "defaultProfile": m["defaultProfile"],
        "ridgeLines": m["ridgeLines"], "xueDots": m["xueDots"], "waterLines": m["waterLines"],
        "markers": m["markers"],
        "heightImg": f"assets/terrain3d/{m['id']}_h.png",
        "texImg": f"assets/terrain3d/{m['id']}_tex.webp",
        "prompt": BASE_PROMPT,
    }

def main():
    meta = [save_height_and_guide(m) for m in build_models()]
    meta_path = os.path.join(ROOT, "data", "terrain3d.js")
    with open(meta_path, "w", encoding="utf-8") as f:
        f.write("// 东灵峦头 3D 地形模型数据（依两本电子书 1:1 复刻 + 231 A100 FLUX 渲染纹理）\n")
        f.write("const TERRAIN3D = ")
        json.dump([{k: v for k, v in x.items() if k != "prompt"} for x in meta], f, ensure_ascii=False, indent=2)
        f.write(";\n")
        f.write("if (typeof module !== 'undefined') module.exports = { TERRAIN3D };\n")
    with open(os.path.join(TMP_DIR, "jobs.json"), "w", encoding="utf-8") as f:
        json.dump(meta, f, ensure_ascii=False, indent=2)
    print("Wrote", meta_path)

if __name__ == "__main__":
    main()
