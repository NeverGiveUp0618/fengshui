#!/usr/bin/env python3
"""
Download real SRTM elevation patches from public AWS Terrain Tiles (Terrarium PNG)
and package 6 classic Chinese fengshui terrain sites into data/shapan-real.js.
Each site is a 65x65 grid of real elevations (meters), compactly encoded.
"""
import json, math, os, subprocess, tempfile
from PIL import Image

SITES = [
    {
        "id": "real_sanliao",
        "name": "江西兴国 · 三僚村盆地",
        "sub": "杨公三僚一脉发源地 · 曾氏总祠周边",
        "lat": 26.326,
        "lon": 115.545,
        "zoom": 13,
        "span_km": 4.2,
        "lec": "H11",
        "src": "中级 p210（曾氏总祠）",
        "note": "三僚村四面群山环抱成天然太极盆地，教材载曾氏总祠申龙入首、辛山乙向、走寅水合串珠理。可开启「龙脉/水路」观察真山来龙与出水口，再点盆地中央叠罗盘验申龙与寅口一线。",
        "poi": [
            {"name": "三僚村盆地(曾氏总祠一带)", "x": 0.50, "y": 0.50, "kind": "xue"},
        ]
    },
    {
        "id": "real_meijiao",
        "name": "江西兴国 · 三僚外围大干龙",
        "sub": "10公里大局 · 看干龙剥换与总水口",
        "lat": 26.332,
        "lon": 115.535,
        "zoom": 12,
        "span_km": 10.0,
        "lec": "B4",
        "src": "初级 p17–24（剥换过峡）",
        "note": "拉远到方圆十公里看三僚外围大局：先开启「水路」找最低谷的总出水口，再顺水倒推主山脊来龙，体会教材所言「龙随水走，入山观水口」。",
        "poi": [
            {"name": "三僚盆地中心", "x": 0.55, "y": 0.53, "kind": "xue"},
        ]
    },
    {
        "id": "real_shisanling",
        "name": "北京昌平 · 明十三陵盆地",
        "sub": "天寿山三面环抱 · 大干龙开帐实景",
        "lat": 40.258,
        "lon": 116.224,
        "zoom": 12,
        "span_km": 11.0,
        "lec": "B23",
        "src": "初级 p336,353（开帐与十三陵）",
        "note": "天寿山北面高大开帐，东西龙虎两翼绵延环抱，南面大红门关栏水口。可从盆地中心往南北拉剖面线，直观感受大局「后靠厚实、明堂开阔、前有案朝」。",
        "poi": [
            {"name": "盆地中心明堂", "x": 0.50, "y": 0.52, "kind": "xue"},
        ]
    },
    {
        "id": "real_xiuning",
        "name": "安徽休宁 · 徽州山水格局",
        "sub": "戴东源故里 · 山水曲折实景",
        "lat": 29.788,
        "lon": 118.191,
        "zoom": 12,
        "span_km": 9.5,
        "lec": "H8",
        "src": "中级 p200（休宁戴东源案例）",
        "note": "徽州丘陵山地，溪流蜿蜒于山谷之间。适合练习在真实山水里分辨来水高方、去水低方，并架地盘检查向上前后一字（羊刃禄堂隔壁口）。",
        "poi": [
            {"name": "盆地观察点", "x": 0.50, "y": 0.50, "kind": "xue"},
        ]
    },
    {
        "id": "real_yongchun",
        "name": "福建永春 · 山谷与凹风地形",
        "sub": "闽南重山狭谷 · 练辨凹风与水口",
        "lat": 25.321,
        "lon": 118.294,
        "zoom": 12,
        "span_km": 9.0,
        "lec": "C19",
        "src": "中级 p55（永春宗祠凹风案例）",
        "note": "闽南山地沟谷纵横，山脊之间常有深切垭口。在谷地立极后打开「360°凹风环扫」，能一眼看出哪个方位山势缺口漏风。",
        "poi": [
            {"name": "山谷立极点", "x": 0.50, "y": 0.50, "kind": "xue"},
        ]
    },
    {
        "id": "real_hongcun",
        "name": "安徽黟县 · 宏村枕山环水",
        "sub": "背靠雷岗山 · 典型古村靠山堂局",
        "lat": 30.002,
        "lon": 117.986,
        "zoom": 13,
        "span_km": 4.8,
        "lec": "D2",
        "src": "初级 p98（四象与靠山明堂）",
        "note": "北枕雷岗山、南面开阔平畴与溪水，左右山脉环卫。可切换「站穴平视」体验背山面水的堂局比例。",
        "poi": [
            {"name": "宏村位置", "x": 0.50, "y": 0.50, "kind": "xue"},
        ]
    },
]

CACHE_DIR = os.path.join(tempfile.gettempdir(), "shapan_tiles")
os.makedirs(CACHE_DIR, exist_ok=True)

def latlon_to_frac_tile(lat, lon, z):
    n = 2 ** z
    fx = (lon + 180.0) / 360.0 * n
    lat_r = math.radians(lat)
    fy = (1.0 - math.asinh(math.tan(lat_r)) / math.pi) / 2.0 * n
    return fx, fy

def fetch_tile(z, x, y):
    path = os.path.join(CACHE_DIR, f"{z}_{x}_{y}.png")
    if not os.path.exists(path) or os.path.getsize(path) < 100:
        url = f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png"
        subprocess.run(["curl", "-s", "-f", url, "-o", path], check=True, timeout=25)
    return Image.open(path).convert("RGB")

def extract_patch(lat, lon, z, span_km, grid_n=65):
    fx, fy = latlon_to_frac_tile(lat, lon, z)
    # meters per pixel at this latitude & zoom
    m_per_px = 156543.03392 * math.cos(math.radians(lat)) / (2 ** z)
    half_px = (span_km * 1000.0 / 2.0) / m_per_px
    cx = fx * 256.0
    cy = fy * 256.0
    x0, x1 = cx - half_px, cx + half_px
    y0, y1 = cy - half_px, cy + half_px

    tx0, tx1 = int(math.floor(x0 / 256.0)), int(math.floor(x1 / 256.0))
    ty0, ty1 = int(math.floor(y0 / 256.0)), int(math.floor(y1 / 256.0))

    tiles = {}
    for ty in range(ty0, ty1 + 1):
        for tx in range(tx0, tx1 + 1):
            tiles[(tx, ty)] = fetch_tile(z, tx, ty)

    def sample_elev(px, py):
        tx = int(math.floor(px / 256.0))
        ty = int(math.floor(py / 256.0))
        lx = min(255, max(0, int(px - tx * 256)))
        ly = min(255, max(0, int(py - ty * 256)))
        r, g, b = tiles[(tx, ty)].getpixel((lx, ly))
        return (r * 256.0 + g + b / 256.0) - 32768.0

    # Sample grid_n x grid_n with slight 3x3 average for clean smooth relief
    grid = []
    for gy in range(grid_n):
        py = y0 + (y1 - y0) * (gy / (grid_n - 1))
        for gx in range(grid_n):
            px = x0 + (x1 - x0) * (gx / (grid_n - 1))
            e = sample_elev(px, py)
            grid.append(int(round(e)))

    mn, mx = min(grid), max(grid)
    # Encode relative to mn as uint8 or uint16 delta? Keep integer offsets in array
    # Actually quantized 0..255 with min/max gives ~1-3m precision and super tiny size,
    # OR keep exact rounded meters relative to min (delta array): 4225 ints ~ 14KB per site -> ~85KB total!
    # Wait: even better, base64 of uint16 (2 bytes per sample = 8.4KB binary -> 11KB base64, 1m exact precision!)
    import struct, base64
    buf = struct.pack("<" + "H" * len(grid), *[max(0, v - mn) for v in grid])
    b64 = base64.b64encode(buf).decode("ascii")
    return {
        "n": grid_n,
        "min": mn,
        "max": mx,
        "spanM": int(round(span_km * 1000)),
        "b64": b64,
    }

def main():
    out = []
    for s in SITES:
        print(f"Fetching {s['name']} ({s['lat']}, {s['lon']})...")
        patch = extract_patch(s["lat"], s["lon"], s["zoom"], s["span_km"], grid_n=65)
        item = dict(s)
        item.update(patch)
        print(f"  -> {patch['min']}m .. {patch['max']}m (relief {patch['max']-patch['min']}m), b64={len(patch['b64'])} chars")
        out.append(item)

    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    dest = os.path.join(root, "data", "shapan-real.js")
    with open(dest, "w", encoding="utf-8") as f:
        f.write("// 自动生成：真实卫星高程地形包（SRTM 公开海拔数据，勿手改）\n")
        f.write("const SHAPAN_REAL = ")
        json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
        f.write(";\n")
        f.write("if (typeof module !== 'undefined') module.exports = { SHAPAN_REAL };\n")
    print(f"Wrote {dest} ({os.path.getsize(dest)} bytes)")

if __name__ == "__main__":
    main()
