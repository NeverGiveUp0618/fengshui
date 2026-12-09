#!/usr/bin/env python3
"""
Generate 3 high-precision hydraulically eroded 256x256 heightmaps + 1024x1024 top-down
satellite base guides for A100 FLUX img2img photorealistic aerial texture synthesis.
"""
import math, os, json, numpy as np
from PIL import Image, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_DIR = os.path.join(ROOT, "assets", "terrain3d")
TMP_DIR = "/tmp/terrain3d"
os.makedirs(OUT_DIR, exist_ok=True)
os.makedirs(TMP_DIR, exist_ok=True)

N = 256
ys, xs = np.mgrid[0:N, 0:N]
X = -1.0 + 2.0 * xs / (N - 1)
Y = -1.0 + 2.0 * ys / (N - 1)

def fbm(x, y, seed=0, octaves=5):
    rng = np.random.default_rng(seed)
    out = np.zeros_like(x, dtype=np.float64)
    amp, freq = 0.5, 2.2
    for _ in range(octaves):
        # smooth value noise via coarse random grid + bilinear interp
        g = int(max(4, round(freq * 4)))
        grid = rng.random((g + 2, g + 2))
        u = (x + 1.0) * 0.5 * g
        v = (y + 1.0) * 0.5 * g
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

def flat_top(cx, cy, h, rx, ry=None):
    ry = ry or rx
    d2 = ((X - cx) / rx) ** 2 + ((Y - cy) / ry) ** 2
    return h * np.exp(-(d2 ** 2.1))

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
        val = h * np.exp(-d2)
        best = np.maximum(best, val)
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

def hydraulic_erosion(h, droplets=22000, seed=42):
    """Lightweight droplet hydraulic erosion for realistic natural gullies & mountain ridges."""
    H = h.copy().astype(np.float64)
    rng = np.random.default_rng(seed)
    hmin, hmax = H.min(), H.max()
    H = (H - hmin) / max(1e-6, hmax - hmin)

    inertia = 0.25
    cap_factor = 4.0
    erode_rate = 0.22
    deposit_rate = 0.22
    evap = 0.04
    gravity = 4.0

    for _ in range(droplets):
        px = rng.uniform(2, N - 3)
        py = rng.uniform(2, N - 3)
        dx, dy = 0.0, 0.0
        speed, water, sed = 1.0, 1.0, 0.0
        for _step in range(36):
            ix, iy = int(px), int(py)
            if ix < 1 or iy < 1 or ix >= N - 2 or iy >= N - 2:
                break
            fx, fy = px - ix, py - iy
            h00, h10 = H[iy, ix], H[iy, ix + 1]
            h01, h11 = H[iy + 1, ix], H[iy + 1, ix + 1]
            gx = (h10 - h00) * (1 - fy) + (h11 - h01) * fy
            gy = (h01 - h00) * (1 - fx) + (h11 - h10) * fx
            cur_h = (h00 * (1 - fx) + h10 * fx) * (1 - fy) + (h01 * (1 - fx) + h11 * fx) * fy

            dx = dx * inertia - gx * (1 - inertia)
            dy = dy * inertia - gy * (1 - inertia)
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
            cap = max(-dh * speed * water * cap_factor, 0.005)
            if sed > cap or dh > 0:
                dep = min(dh, sed) if dh > 0 else (sed - cap) * deposit_rate
                sed -= dep
                H[iy, ix] += dep * (1 - fx) * (1 - fy)
                H[iy, ix + 1] += dep * fx * (1 - fy)
                H[iy + 1, ix] += dep * (1 - fx) * fy
                H[iy + 1, ix + 1] += dep * fx * fy
            else:
                er = min((cap - sed) * erode_rate, -dh)
                sed += er
                H[iy, ix] -= er * (1 - fx) * (1 - fy)
                H[iy, ix + 1] -= er * fx * (1 - fy)
                H[iy + 1, ix] -= er * (1 - fx) * fy
                H[iy + 1, ix + 1] -= er * fx * fy
            speed = math.sqrt(max(0.01, speed * speed + max(0.0, -dh) * gravity))
            water *= (1 - evap)
            px, py = nx, ny

    return hmin + H * (hmax - hmin)

def build_models():
    models = []

    # 1. 蜂腰鹤膝过峡
    r1 = [[-0.92,-0.36],[-0.55,-0.22],[-0.26,-0.02],[-0.34,0.44],[-0.04,0.62],[0.38,0.92]]
    r2 = [[0.92,-0.32],[0.52,-0.18],[0.27,0.02],[0.34,0.46],[0.02,0.62]]
    h = 26 + 18 * fbm(X, Y, seed=11, octaves=5)
    h += peak(0.0, -0.66, 210, 0.40, 0.30)
    h += ridge([[0.0,-0.62,155,0.22],[0.0,-0.18,62,0.085],[0.0,0.24,132,0.22]])
    h += peak(0.0, 0.24, 52, 0.24, 0.20)
    h += ridge([[0.0,0.25,84,0.13],[-0.36,0.44,68,0.13],[-0.26,0.64,46,0.12]])
    h += ridge([[0.0,0.25,84,0.13],[0.36,0.44,68,0.13],[0.26,0.64,46,0.12]])
    h += peak(-0.42, -0.20, 96, 0.18, 0.24, 0.22)
    h += peak(0.42, -0.18, 92, 0.18, 0.24, -0.22)
    h += peak(0.0, 0.84, 72, 0.44, 0.16)
    h += peak(-0.78, -0.78, 125, 0.28, 0.26) + peak(0.80, -0.75, 118, 0.28, 0.26)
    h = hydraulic_erosion(h, droplets=22000, seed=11)
    dr = np.minimum(dist_poly(r1), dist_poly(r2))
    h -= 32 * np.exp(-(dr / 0.068) ** 2)
    h = np.clip(h, 4, None)
    models.append({
        "id": "guoxia", "name": "蜂腰鹤膝过峡", "cat": "龙 · 寻龙过峡",
        "sub": "父母山 → 束气过峡(护峡砂) → 起星结穴",
        "lec": "B6", "src": "初级 p19–24（过峡与格龙）", "spanM": 1200, "waterLevel": 16,
        "teach": "过峡是龙脉「束气—吐气—起星」的咽喉：束得越细紧，前面吐起星体越大、龙力越足。看过峡三要素：①两边有迎送护卫砂；②成蜂腰鹤膝；③格龙必须站在过峡最低点往父母山方向测，不可站穴位瞄山顶。",
        "prompt": "photorealistic ultra high resolution vertical top-down satellite drone photograph of lush southern China Jiangxi mountains, dense dark emerald pine forests, natural rocky mountain ridges, terraced green valley floor, winding turquoise mountain creeks in the valleys, crisp morning sunlight from northwest, realistic Google Earth Pro aerial imagery, no text, no labels, no clouds, 8k",
        "rivers": [r1, r2],
        "defaultPoint": [0.0, -0.18], "defaultBearing": 180, "defaultProfile": [0.0, -0.78, 0.0, 0.72],
        "markers": [
            {"x": 0.0, "y": -0.66, "label": "父母山", "kind": "long"},
            {"x": 0.0, "y": -0.18, "label": "过峡最低点(格龙处)", "kind": "guoxia"},
            {"x": -0.40, "y": -0.20, "label": "左护峡砂", "kind": "sha"},
            {"x": 0.40, "y": -0.18, "label": "右护峡砂", "kind": "sha"},
            {"x": 0.0, "y": 0.24, "label": "穴星起星", "kind": "xue"},
            {"x": 0.0, "y": 0.80, "label": "前方案山", "kind": "sha"},
        ],
        "H": h
    })

    # 2. 金星开窝 · 窝中起泡
    rw = [[-0.92,0.54],[-0.45,0.44],[0.0,0.46],[0.45,0.44],[0.92,0.56]]
    h = 24 + 14 * fbm(X, Y, seed=22, octaves=5)
    h += peak(0.0, -0.46, 205, 0.48, 0.38)
    h += ridge([[-0.26,-0.26,128,0.18],[-0.54,0.08,104,0.16],[-0.40,0.42,68,0.14],[-0.16,0.54,36,0.11]])
    h += ridge([[0.26,-0.26,128,0.18],[0.54,0.08,104,0.16],[0.40,0.42,68,0.14],[0.16,0.54,36,0.11]])
    h += peak(0.0, 0.80, 76, 0.40, 0.16)
    h += peak(-0.82, -0.78, 115, 0.28, 0.26) + peak(0.82, -0.78, 110, 0.28, 0.26)
    h = hydraulic_erosion(h, droplets=20000, seed=22)
    # 精准保留金星开窝 + 窝中微凸起泡（侵蚀后再精细塑形，确保剖面清晰可见）
    h -= peak(0.0, 0.04, 34, 0.24, 0.20)
    h += peak(0.0, 0.02, 22, 0.095, 0.095)
    dr = dist_poly(rw)
    h -= 24 * np.exp(-(dr / 0.068) ** 2)
    h = np.clip(h, 4, None)
    models.append({
        "id": "jinxing_wo", "name": "金星开窝 · 窝中起泡", "cat": "穴 · 点穴总纲",
        "sub": "饱满金星靠山 · 怀抱开窝 · 穴心微凸起泡",
        "lec": "C17", "src": "中级 p31–33（金星开窝与挂角）", "spanM": 900, "waterLevel": 15,
        "teach": "「不管金木水火土，最后都要化成金星；金星开窝、窝中起泡才有地。」注意切横剖面看穴心：两边微拢成怀抱窝，最中心却微微隆起一个小泡（突脉），左右青龙白虎温柔环抱、明堂玉带水绕过，这才是真生气凝聚。",
        "prompt": "photorealistic ultra high resolution vertical top-down satellite drone photograph of a classic southern China fengshui mountain amphitheater, lush rounded dark green forested main peak, embracing left and right green mountain arms, fertile emerald terraced basin in center with small grassy knoll, winding clear blue-green river across front valley, crisp morning sunlight from northwest, realistic Google Earth Pro aerial imagery, no text, no labels, no clouds, 8k",
        "rivers": [rw],
        "defaultPoint": [0.0, 0.02], "defaultBearing": 180, "defaultProfile": [-0.48, 0.02, 0.48, 0.02],
        "markers": [
            {"x": 0.0, "y": -0.46, "label": "大金星主峰", "kind": "long"},
            {"x": 0.0, "y": 0.02, "label": "窝中起泡(真穴)", "kind": "xue"},
            {"x": -0.50, "y": 0.14, "label": "青龙环抱", "kind": "sha"},
            {"x": 0.50, "y": 0.14, "label": "白虎环抱", "kind": "sha"},
            {"x": 0.0, "y": 0.46, "label": "明堂玉带水", "kind": "shui"},
            {"x": 0.0, "y": 0.78, "label": "近案山", "kind": "sha"},
        ],
        "H": h
    })

    # 3. 仰瓦凶穴 vs 土星落脉
    rgou = [[-0.44,-0.34],[-0.44,0.12],[-0.44,0.68]]
    rfront = [[-0.95,0.70],[0.0,0.66],[0.95,0.70]]
    h = 26 + 15 * fbm(X, Y, seed=33, octaves=5)
    # 左山：仰瓦凶穴（山坡中央被深凹沟劈开）
    h += peak(-0.44, -0.32, 175, 0.36, 0.44)
    # 右山：土星方平，前坡中央明显鼓出落脉
    h += flat_top(0.44, -0.38, 168, 0.34, 0.28)
    h += ridge([[0.44,-0.24,132,0.16],[0.44,0.12,92,0.12],[0.44,0.38,52,0.10]])
    h += ridge([[0.18,-0.20,88,0.11],[0.16,0.26,56,0.10]])
    h += ridge([[0.70,-0.20,88,0.11],[0.72,0.26,56,0.10]])
    h = hydraulic_erosion(h, droplets=20000, seed=33)
    # 强化左山仰瓦深沟特征
    dg = dist_poly(rgou)
    h -= 56 * np.exp(-(dg / 0.088) ** 2) * np.clip((Y + 0.50) * 3.0, 0.0, 1.0)
    dr = dist_poly(rfront)
    h -= 24 * np.exp(-(dr / 0.075) ** 2)
    h = np.clip(h, 4, None)
    models.append({
        "id": "yangwa_tuxing", "name": "仰瓦凶穴 vs 土星落脉", "cat": "穴 · 真假正反对比",
        "sub": "左为凹沟仰瓦(凶) · 右为凸脊落脉(吉)",
        "lec": "C19", "src": "中级 p53（仰瓦窝煞与土星结穴）", "spanM": 1000, "waterLevel": 16,
        "teach": "新手最容易把「仰瓦/窝煞」误认成开窝！看剖面一眼分真假：左山中间是一条顺坡下泻的深凹沟（仰瓦，下雨顺沟冲刷，主凶）；右山土星方平、前坡正中微微鼓出一条落脉（吉），两侧微低分水。",
        "prompt": "photorealistic ultra high resolution vertical top-down satellite drone photograph of two adjacent southern China mountains, left mountain split by a deep rocky shaded erosion gully down the center, right flat-topped forested mountain with a smooth convex grassy central ridge descending forward, winding stream along bottom valley, lush dark pine trees and sunlit slopes from northwest, realistic Google Earth Pro aerial imagery, no text, no labels, no clouds, 8k",
        "rivers": [rgou, rfront],
        "defaultPoint": [0.44, 0.12], "defaultBearing": 180, "defaultProfile": [-0.78, 0.12, 0.78, 0.12],
        "markers": [
            {"x": -0.44, "y": 0.12, "label": "仰瓦凶穴(中间凹沟)", "kind": "xiong"},
            {"x": 0.44, "y": 0.12, "label": "土星落脉(中间凸脉)", "kind": "xue"},
        ],
        "H": h
    })

    return models

def save_height_and_guide(m):
    H = m["H"]
    hmin, hmax = float(H.min()), float(H.max())
    norm = np.clip((H - hmin) / max(1e-6, hmax - hmin), 0.0, 1.0)

    # 1. 保存 16-bit RG 编码高程 PNG（256x256，精确到毫米级，无台阶）
    q16 = np.round(norm * 65535.0).astype(np.uint16)
    rg = np.zeros((N, N, 3), dtype=np.uint8)
    rg[:, :, 0] = (q16 >> 8) & 255
    rg[:, :, 1] = q16 & 255
    rg[:, :, 2] = 0
    h_path = os.path.join(OUT_DIR, f"{m['id']}_h.png")
    Image.fromarray(rg, mode="RGB").save(h_path, optimize=True)

    # 2. 生成 1024x1024 高清俯视航拍底图（供 A100 FLUX img2img 参考，1:1 像素对齐）
    gy, gx = np.gradient(H, (m["spanM"] / (N - 1)))
    slope = np.hypot(gx, gy)
    lx, ly, lz = -0.58, -0.55, 0.60
    inv = 1.0 / np.sqrt(gx * gx + gy * gy + 1.0)
    shade = np.clip(0.50 + 0.65 * np.maximum(0.0, (-gx * lx - gy * ly + lz) * inv), 0.34, 1.15)

    rgb = np.zeros((N, N, 3), dtype=np.float64)
    # 谷底翠绿梯田 → 山坡深绿松林 → 陡坡岩石土色 → 山脊暖绿
    t = norm
    rgb[:, :, 0] = 52 + 78 * t + 34 * np.clip(slope * 1.4, 0, 1)
    rgb[:, :, 1] = 88 + 46 * t - 12 * np.clip(slope * 1.2, 0, 1)
    rgb[:, :, 2] = 58 + 26 * t + 14 * np.clip(slope * 1.4, 0, 1)
    # 水体区域
    wmask = H <= m["waterLevel"]
    rgb[wmask] = [38, 108, 134]
    for rv in m["rivers"]:
        d = dist_poly(rv)
        rm = np.exp(-(d / 0.024) ** 2)
        for c, wc in enumerate([44, 118, 146]):
            rgb[:, :, c] = rgb[:, :, c] * (1 - rm * 0.85) + wc * (rm * 0.85)

    rgb = np.clip(rgb * shade[:, :, None], 0, 255).astype(np.uint8)
    guide = Image.fromarray(rgb, mode="RGB").resize((1024, 1024), Image.BICUBIC)
    g_path = os.path.join(TMP_DIR, f"{m['id']}_base.png")
    guide.save(g_path)
    print(f"Built {m['id']}: {hmin:.1f}m..{hmax:.1f}m | height={os.path.getsize(h_path)}B | guide={g_path}")
    return {
        "id": m["id"], "name": m["name"], "cat": m["cat"], "sub": m["sub"],
        "lec": m["lec"], "src": m["src"], "spanM": m["spanM"], "waterLevel": m["waterLevel"],
        "minH": round(hmin, 1), "maxH": round(hmax, 1),
        "teach": m["teach"], "prompt": m["prompt"],
        "rivers": m["rivers"], "defaultPoint": m["defaultPoint"],
        "defaultBearing": m["defaultBearing"], "defaultProfile": m["defaultProfile"],
        "markers": m["markers"],
        "heightImg": f"assets/terrain3d/{m['id']}_h.png",
        "texImg": f"assets/terrain3d/{m['id']}_tex.webp",
    }

def main():
    meta = [save_height_and_guide(m) for m in build_models()]
    meta_path = os.path.join(ROOT, "data", "terrain3d.js")
    with open(meta_path, "w", encoding="utf-8") as f:
        f.write("// 观山写实 3D 地形数据（A100 FLUX 航拍实景贴图 + 水力侵蚀高程）\n")
        f.write("const TERRAIN3D = ")
        json.dump([{k: v for k, v in x.items() if k != "prompt"} for x in meta], f, ensure_ascii=False, indent=2)
        f.write(";\n")
        f.write("if (typeof module !== 'undefined') module.exports = { TERRAIN3D };\n")
    with open(os.path.join(TMP_DIR, "jobs.json"), "w", encoding="utf-8") as f:
        json.dump(meta, f, ensure_ascii=False, indent=2)
    print("Wrote", meta_path)

if __name__ == "__main__":
    main()
