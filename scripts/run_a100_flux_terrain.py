#!/usr/bin/env python3
"""
Batch-run all 90 Dongling 3D terrain models on 231 A100 FLUX.1-dev (skipping the 30 already generated),
with GPU temperature guard (<72C), then download all new heightmaps + WebP textures + data/terrain3d.js.
"""
import json, os, time, paramiko

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_DIR = os.path.join(ROOT, "assets", "terrain3d")
os.makedirs(OUT_DIR, exist_ok=True)

REMOTE_RUNNER = r'''#!/usr/bin/env python3
import json, os, shutil, subprocess, time, urllib.request
import numpy as np
from PIL import Image

os.makedirs("/tmp/dl3d/assets/terrain3d", exist_ok=True)
os.makedirs("/tmp/dl3d/data", exist_ok=True)

PY = "/data/aigc/miniconda3/envs/cosyvoice/bin/python"
subprocess.run([PY, "/tmp/dl3d/scripts/gen_dongling_full.py", "--skip-existing"], check=True)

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

def submit_flux(in_name, prompt_txt, seed, denoise=0.38):
    wf = {
        "1": {"class_type": "CheckpointLoaderSimple", "inputs": {"ckpt_name": "flux1-dev-fp8.safetensors"}},
        "2": {"class_type": "CLIPTextEncode", "inputs": {"text": prompt_txt, "clip": ["1", 1]}},
        "3": {"class_type": "CLIPTextEncode", "inputs": {"text": "brown volcano, barren rock, dark shadow, night, fog, clouds, buildings, houses, roads, text, watermark, cartoon, painting, black border", "clip": ["1", 1]}},
        "4": {"class_type": "LoadImage", "inputs": {"image": in_name}},
        "5": {"class_type": "VAEEncode", "inputs": {"pixels": ["4", 0], "vae": ["1", 2]}},
        "6": {"class_type": "FluxGuidance", "inputs": {"guidance": 3.2, "conditioning": ["2", 0]}},
        "7": {"class_type": "KSampler", "inputs": {
            "seed": seed, "steps": 20, "cfg": 1.0,
            "sampler_name": "euler", "scheduler": "simple", "denoise": denoise,
            "model": ["1", 0], "positive": ["6", 0], "negative": ["3", 0], "latent_image": ["5", 0]
        }},
        "8": {"class_type": "VAEDecode", "inputs": {"samples": ["7", 0], "vae": ["1", 2]}},
        "9": {"class_type": "SaveImage", "inputs": {"filename_prefix": f"dl3d_{seed}", "images": ["8", 0]}}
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

with open("/tmp/dongling3d/jobs.json", "r", encoding="utf-8") as f:
    jobs = json.load(f)

done_cnt = 0
for idx, job in enumerate(jobs):
    dest_webp = f"/tmp/dl3d/assets/terrain3d/{job['id']}_tex.webp"
    if os.path.exists(dest_webp) and os.path.getsize(dest_webp) > 5000:
        print(f"[{idx+1}/{len(jobs)}] SKIP existing {job['id']}", flush=True)
        continue
    temp = gpu_temp()
    print(f"[{idx+1}/{len(jobs)}] {job['id']} ({job['name']}) | GPU={temp}C", flush=True)
    if temp >= 72:
        print("  Cooling 20s...", flush=True)
        time.sleep(20)
    src_base = f"/tmp/dongling3d/{job['id']}_base.png"
    in_name = f"dl3d_{job['id']}_base.png"
    shutil.copy(src_base, f"/data/aigc/comfyui/input/{in_name}")
    out_fn = submit_flux(in_name, job["prompt"], seed=20261210 + idx * 37, denoise=0.38)
    out_png = f"/data/aigc/comfyui/output/{out_fn}"
    im = np.array(Image.open(out_png).convert("RGB"), dtype=np.float32)
    h_im, w_im, _ = im.shape
    yy, xx = np.mgrid[0:h_im, 0:w_im]
    nx = np.abs((xx / (w_im - 1)) * 2.0 - 1.0)
    ny = np.abs((yy / (h_im - 1)) * 2.0 - 1.0)
    b = np.clip((1.0 - np.maximum(nx, ny)) / 0.06, 0.0, 1.0)
    b = b * b * (3 - 2 * b)
    plain_col = np.array([196.0, 184.0, 102.0], dtype=np.float32)
    out_arr = np.clip(im * b[:, :, None] + plain_col[None, None, :] * (1.0 - b[:, :, None]), 0, 255).astype(np.uint8)
    Image.fromarray(out_arr, mode="RGB").save(dest_webp, "WEBP", quality=86, method=5)
    print(f"  Saved {dest_webp} ({os.path.getsize(dest_webp)}B)", flush=True)
    done_cnt += 1
    time.sleep(6)
print(f"ALL_DONE (newly generated {done_cnt})", flush=True)
'''

def main():
    c = paramiko.SSHClient()
    c.set_missing_host_key_policy(paramiko.AutoAddPolicy())
    c.connect("192.168.3.231", username="zgadmin", password="aasszz12#", timeout=15)
    sftp = c.open_sftp()
    c.exec_command("mkdir -p /tmp/dl3d/scripts /tmp/dl3d/assets/terrain3d /tmp/dl3d/data")
    time.sleep(0.3)
    sftp.put(os.path.join(ROOT, "scripts", "gen_dongling3d.py"), "/tmp/dl3d/scripts/gen_dongling3d.py")
    sftp.put(os.path.join(ROOT, "scripts", "gen_dongling_full.py"), "/tmp/dl3d/scripts/gen_dongling_full.py")
    with sftp.open("/tmp/dl3d/run_all.py", "w") as f:
        f.write(REMOTE_RUNNER)

    print("Running 60 new models on 231 A100 FLUX.1-dev...", flush=True)
    _, out, err = c.exec_command("/data/aigc/miniconda3/envs/cosyvoice/bin/python /tmp/dl3d/run_all.py", timeout=2400)
    stdout_lines = []
    for line in iter(out.readline, ""):
        print(line, end="", flush=True)
        stdout_lines.append(line)
    stdout = "".join(stdout_lines)
    stderr = err.read().decode()
    if stderr:
        print("STDERR:", stderr, flush=True)
    if "ALL_DONE" not in stdout:
        raise RuntimeError("Remote FLUX batch did not complete")

    sftp.get("/tmp/dl3d/data/terrain3d.js", os.path.join(ROOT, "data", "terrain3d.js"))
    # Read list of all 90 IDs from remote jobs.json
    with sftp.open("/tmp/dongling3d/jobs.json", "r") as f:
        jobs = json.loads(f.read().decode("utf-8"))
    for j in jobs:
        mid = j["id"]
        for suf in ("_h.png", "_tex.webp"):
            lpath = os.path.join(OUT_DIR, f"{mid}{suf}")
            if not os.path.exists(lpath) or os.path.getsize(lpath) < 4000:
                sftp.get(f"/tmp/dl3d/assets/terrain3d/{mid}{suf}", lpath)
                print("Downloaded:", mid + suf, os.path.getsize(lpath), "B", flush=True)
    sftp.close()
    c.close()

if __name__ == "__main__":
    main()
