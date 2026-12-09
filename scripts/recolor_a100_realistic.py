#!/usr/bin/env python3
"""
Re-render all 90 Dongling 3D terrain textures on 231 A100 FLUX.1-dev using the
photorealistic misty-mountain satellite palette (deep olive-green foothills +
weathered dark-brown rocky eroded ridges + turquoise valley streams), preserving
all 90 existing 16-bit heightmaps (assets/terrain3d/dl_*_h.png).

Usage:
  python3 scripts/recolor_a100_realistic.py --only dl_woxue   # 1-model quick preview
  python3 scripts/recolor_a100_realistic.py                 # full 90-model batch
"""
import argparse, json, os, sys, time, paramiko

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_DIR = os.path.join(ROOT, "assets", "terrain3d")
DATA_JS = os.path.join(ROOT, "data", "terrain3d.js")

REMOTE_SCRIPT = r'''#!/usr/bin/env python3
import json, math, os, shutil, subprocess, sys, time, urllib.request
import numpy as np
from PIL import Image

ONLY = set(sys.argv[1:])
H_DIR = "/tmp/dl3d/assets/terrain3d"
OUT_DIR = "/tmp/dl3d_real/assets/terrain3d"
TMP_DIR = "/tmp/dl3d_real/base"
os.makedirs(OUT_DIR, exist_ok=True)
os.makedirs(TMP_DIR, exist_ok=True)

with open("/tmp/dl3d_real/models.json", "r", encoding="utf-8") as f:
    models = json.load(f)

N = 256
lin = np.linspace(-1.0, 1.0, N)
X, Y = np.meshgrid(lin, lin)

def dist_poly(pts):
    best = np.full((N, N), 1e9, dtype=np.float64)
    for i in range(len(pts) - 1):
        x1, y1 = pts[i]; x2, y2 = pts[i + 1]
        vx, vy = x2 - x1, y2 - y1
        l2 = vx * vx + vy * vy + 1e-9
        t = np.clip(((X - x1) * vx + (Y - y1) * vy) / l2, 0.0, 1.0)
        d = np.hypot(X - (x1 + t * vx), Y - (y1 + t * vy))
        best = np.minimum(best, d)
    return best

def build_realistic_base(m):
    hp = os.path.join(H_DIR, f"{m['id']}_h.png")
    im = np.array(Image.open(hp).convert("RGB"), dtype=np.uint16)
    q16 = (im[:, :, 0] << 8) | im[:, :, 1]
    norm = q16.astype(np.float64) / 65535.0
    minH, maxH = float(m.get("minH", 0.0)), float(m.get("maxH", 200.0))
    relief = max(25.0, maxH - minH)
    H = minH + norm * relief

    spanM = float(m.get("spanM", 1000.0))
    gy, gx = np.gradient(H, spanM / (N - 1))
    slope = np.hypot(gx, gy)
    lx, ly, lz = -0.58, -0.55, 0.60
    inv = 1.0 / np.sqrt(gx * gx + gy * gy + 1.0)
    shade = np.clip(0.50 + 0.65 * np.maximum(0.0, (-gx * lx - gy * ly + lz) * inv), 0.34, 1.16)

    # Exact 3b248a9 palette: olive-moss forested foothills -> weathered dark-brown rocky ridges
    t = norm
    s_clip = np.clip(slope * 1.45, 0.0, 1.0)
    rgb = np.zeros((N, N, 3), dtype=np.float64)
    rgb[:, :, 0] = 52 + 78 * t + 36 * s_clip
    rgb[:, :, 1] = 88 + 44 * t - 16 * np.clip(slope * 1.25, 0.0, 1.0)
    rgb[:, :, 2] = 58 + 24 * t + 14 * s_clip

    # Paint realistic turquoise streams/pools along waterLines
    wlines = m.get("waterLines") or []
    for wl in wlines:
        if len(wl) >= 2:
            d = dist_poly(wl)
            rm = np.exp(-(d / 0.026) ** 2)
            for c, wc in enumerate([44, 122, 152]):
                rgb[:, :, c] = rgb[:, :, c] * (1 - rm * 0.88) + wc * (rm * 0.88)

    rgb = np.clip(rgb * shade[:, :, None], 0, 255).astype(np.uint8)
    guide = Image.fromarray(rgb, mode="RGB").resize((1024, 1024), Image.BICUBIC)
    g_path = os.path.join(TMP_DIR, f"{m['id']}_base.png")
    guide.save(g_path)
    return g_path, len(wlines) > 0

PORT = 8188
for p in (8188, 18188):
    try:
        with urllib.request.urlopen(f"http://127.0.0.1:{p}/system_stats", timeout=4) as r:
            if r.status == 200:
                PORT = p; break
    except Exception:
        pass
print("ComfyUI port:", PORT, flush=True)

def gpu_temp():
    out = subprocess.check_output(["nvidia-smi", "--query-gpu=temperature.gpu", "--format=csv,noheader"]).decode().strip()
    return int(out.splitlines()[0])

def submit_flux(in_name, prompt_txt, seed, denoise=0.45):
    wf = {
        "1": {"class_type": "CheckpointLoaderSimple", "inputs": {"ckpt_name": "flux1-dev-fp8.safetensors"}},
        "2": {"class_type": "CLIPTextEncode", "inputs": {"text": prompt_txt, "clip": ["1", 1]}},
        "3": {"class_type": "CLIPTextEncode", "inputs": {"text": "blurry, cartoon, anime, painting, watermark, text, labels, clouds, fog, lowres, plastic, cgi, bright yellow plain, neon green", "clip": ["1", 1]}},
        "4": {"class_type": "LoadImage", "inputs": {"image": in_name}},
        "5": {"class_type": "VAEEncode", "inputs": {"pixels": ["4", 0], "vae": ["1", 2]}},
        "6": {"class_type": "FluxGuidance", "inputs": {"guidance": 3.5, "conditioning": ["2", 0]}},
        "7": {"class_type": "KSampler", "inputs": {
            "seed": seed, "steps": 20, "cfg": 1.0,
            "sampler_name": "euler", "scheduler": "simple", "denoise": denoise,
            "model": ["1", 0], "positive": ["6", 0], "negative": ["3", 0], "latent_image": ["5", 0]
        }},
        "8": {"class_type": "VAEDecode", "inputs": {"samples": ["7", 0], "vae": ["1", 2]}},
        "9": {"class_type": "SaveImage", "inputs": {"filename_prefix": f"dlreal_{seed}", "images": ["8", 0]}}
    }
    data = json.dumps({"prompt": wf}).encode("utf-8")
    req = urllib.request.Request(f"http://127.0.0.1:{PORT}/prompt", data=data, headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=20) as r:
        pid = json.loads(r.read().decode())["prompt_id"]
    t0 = time.time()
    while True:
        time.sleep(1.5)
        with urllib.request.urlopen(f"http://127.0.0.1:{PORT}/history/{pid}", timeout=10) as r:
            hist = json.loads(r.read().decode())
        if pid in hist:
            st = hist[pid].get("status", {})
            if st.get("status_str") == "error":
                raise RuntimeError("ComfyUI error: " + json.dumps(st, ensure_ascii=False))
            fn = hist[pid]["outputs"]["9"]["images"][0]["filename"]
            print(f"  Generated {fn} in {time.time()-t0:.1f}s (GPU {gpu_temp()}C)", flush=True)
            return fn
        if time.time() - t0 > 180:
            raise TimeoutError("Timed out")

done_cnt = 0
for idx, m in enumerate(models):
    mid = m["id"]
    if ONLY and mid not in ONLY:
        continue
    dest_webp = os.path.join(OUT_DIR, f"{mid}_tex.webp")
    if not ONLY and os.path.exists(dest_webp) and os.path.getsize(dest_webp) > 8000:
        print(f"[{idx+1}/{len(models)}] SKIP existing realistic {mid}", flush=True)
        continue
    temp = gpu_temp()
    print(f"[{idx+1}/{len(models)}] {mid} ({m['name']}) | GPU={temp}C", flush=True)
    if temp >= 72:
        print("  Cooling 20s...", flush=True)
        time.sleep(20)

    g_path, has_water = build_realistic_base(m)
    in_name = f"dlreal_{mid}_base.png"
    shutil.copy(g_path, f"/data/aigc/comfyui/input/{in_name}")
    water_phrase = ", winding clear turquoise river stream and reflective mountain pool in the valley floor" if has_water else ", verdant mossy valley floor"
    prompt = (
        "photorealistic ultra high resolution vertical top-down satellite drone photograph of "
        "southern China mountain terrain, deep olive-green forested foothills and valley meadows, "
        "natural weathered dark-brown rocky mountain ridges with realistic vertical erosion striations and gullies"
        + water_phrase +
        ", sunlit slopes from northwest, realistic Google Earth Pro aerial imagery, no text, no labels, no clouds, 8k"
    )
    out_fn = submit_flux(in_name, prompt, seed=20261299 + idx * 41, denoise=0.45)
    out_png = f"/data/aigc/comfyui/output/{out_fn}"
    Image.open(out_png).convert("RGB").save(dest_webp, "WEBP", quality=86, method=5)
    print(f"  Saved {dest_webp} ({os.path.getsize(dest_webp)}B)", flush=True)
    done_cnt += 1
    if not ONLY:
        time.sleep(4)

print(f"ALL_DONE (recolored {done_cnt})", flush=True)
'''

def parse_terrain3d():
    txt = open(DATA_JS, "r", encoding="utf-8").read()
    s = txt.find("[")
    e = txt.rfind("]") + 1
    return json.loads(txt[s:e])

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--only", nargs="*", default=[])
    args = ap.parse_args()

    models = parse_terrain3d()
    slim = [{
        "id": m["id"], "name": m["name"], "minH": m["minH"], "maxH": m["maxH"],
        "spanM": m.get("spanM", 1000), "waterLines": m.get("waterLines") or []
    } for m in models]

    c = paramiko.SSHClient()
    c.set_missing_host_key_policy(paramiko.AutoAddPolicy())
    c.connect("192.168.3.231", username="zgadmin", password="aasszz12#", timeout=15)
    sftp = c.open_sftp()
    c.exec_command("mkdir -p /tmp/dl3d_real/assets/terrain3d /tmp/dl3d_real/base")
    time.sleep(0.3)
    with sftp.open("/tmp/dl3d_real/models.json", "w") as f:
        f.write(json.dumps(slim, ensure_ascii=False))
    with sftp.open("/tmp/dl3d_real/run_recolor.py", "w") as f:
        f.write(REMOTE_SCRIPT)

    only_str = " ".join(args.only)
    cmd = f"/data/aigc/miniconda3/envs/cosyvoice/bin/python /tmp/dl3d_real/run_recolor.py {only_str}".strip()
    print("Running on 231 A100:", cmd, flush=True)
    _, out, err = c.exec_command(cmd, timeout=3600)
    lines = []
    for line in iter(out.readline, ""):
        print(line, end="", flush=True)
        lines.append(line)
    stdout = "".join(lines)
    stderr = err.read().decode()
    if stderr:
        print("STDERR:", stderr, flush=True)
    if "ALL_DONE" not in stdout:
        raise RuntimeError("Remote recolor failed")

    targets = [m["id"] for m in slim if (not args.only or m["id"] in args.only)]
    for mid in targets:
        rpath = f"/tmp/dl3d_real/assets/terrain3d/{mid}_tex.webp"
        lpath = os.path.join(OUT_DIR, f"{mid}_tex.webp")
        sftp.get(rpath, lpath)
        print("Downloaded:", mid + "_tex.webp", os.path.getsize(lpath), "B", flush=True)

    sftp.close()
    c.close()

if __name__ == "__main__":
    main()
