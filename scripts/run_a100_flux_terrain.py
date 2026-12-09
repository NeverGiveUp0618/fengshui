#!/usr/bin/env python3
"""
Upload gen_terrain3d.py to 231 A100 server, run hydraulic erosion + 1024x1024 base guides,
synthesize photorealistic aerial textures via local ComfyUI FLUX.1-dev (with GPU temp guard <78C),
compress to crisp WebP, and download assets/terrain3d/* + data/terrain3d.js locally.
"""
import json, os, time, paramiko

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_DIR = os.path.join(ROOT, "assets", "terrain3d")
os.makedirs(OUT_DIR, exist_ok=True)

REMOTE_RUNNER = r'''#!/usr/bin/env python3
import json, os, shutil, subprocess, time, urllib.request
from PIL import Image

os.makedirs("/tmp/fs3d/assets/terrain3d", exist_ok=True)
os.makedirs("/tmp/fs3d/data", exist_ok=True)

# 1. Run hydraulic erosion & base guides
subprocess.run(["/opt/environments/python/comfyui/bin/python3", "/tmp/fs3d/scripts/gen_terrain3d.py"], check=True)

# Detect which ComfyUI python/port is listening
PORT = None
for p in (18188, 8188):
    try:
        with urllib.request.urlopen(f"http://127.0.0.1:{p}/system_stats", timeout=4) as r:
            if r.status == 200:
                PORT = p
                break
    except Exception:
        pass
if not PORT:
    raise RuntimeError("ComfyUI API not reachable on 18188 or 8188")
print("Using ComfyUI on port:", PORT)

def gpu_temp():
    out = subprocess.check_output(["nvidia-smi", "--query-gpu=temperature.gpu", "--format=csv,noheader"]).decode().strip()
    return int(out.splitlines()[0])

def submit_flux_img2img(in_name, prompt_txt, seed, denoise=0.45):
    wf = {
        "1": {"class_type": "CheckpointLoaderSimple", "inputs": {"ckpt_name": "flux1-dev-fp8.safetensors"}},
        "2": {"class_type": "CLIPTextEncode", "inputs": {"text": prompt_txt, "clip": ["1", 1]}},
        "3": {"class_type": "CLIPTextEncode", "inputs": {"text": "blurry, cartoon, anime, painting, watermark, text, labels, clouds, fog, lowres, plastic, cgi", "clip": ["1", 1]}},
        "4": {"class_type": "LoadImage", "inputs": {"image": in_name}},
        "5": {"class_type": "VAEEncode", "inputs": {"pixels": ["4", 0], "vae": ["1", 2]}},
        "6": {"class_type": "FluxGuidance", "inputs": {"guidance": 3.5, "conditioning": ["2", 0]}},
        "7": {"class_type": "KSampler", "inputs": {
            "seed": seed, "steps": 22, "cfg": 1.0,
            "sampler_name": "euler", "scheduler": "simple", "denoise": denoise,
            "model": ["1", 0], "positive": ["6", 0], "negative": ["3", 0], "latent_image": ["5", 0]
        }},
        "8": {"class_type": "VAEDecode", "inputs": {"samples": ["7", 0], "vae": ["1", 2]}},
        "9": {"class_type": "SaveImage", "inputs": {"filename_prefix": f"fs3d_{seed}", "images": ["8", 0]}}
    }
    data = json.dumps({"prompt": wf}).encode("utf-8")
    req = urllib.request.Request(f"http://127.0.0.1:{PORT}/prompt", data=data, headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=20) as r:
        pid = json.loads(r.read().decode())["prompt_id"]
    t0 = time.time()
    while True:
        time.sleep(2)
        with urllib.request.urlopen(f"http://127.0.0.1:{PORT}/history/{pid}", timeout=10) as r:
            hist = json.loads(r.read().decode())
        if pid in hist:
            st = hist[pid].get("status", {})
            if st.get("status_str") == "error":
                raise RuntimeError("ComfyUI error: " + json.dumps(st, ensure_ascii=False))
            imgs = hist[pid]["outputs"]["9"]["images"]
            fn = imgs[0]["filename"]
            print(f"  Generated {fn} in {time.time()-t0:.1f}s (GPU {gpu_temp()}C)")
            return fn
        if time.time() - t0 > 180:
            raise TimeoutError("ComfyUI generation timed out")

with open("/tmp/terrain3d/jobs.json", "r", encoding="utf-8") as f:
    jobs = json.load(f)

for idx, job in enumerate(jobs):
    temp = gpu_temp()
    print(f"[{idx+1}/{len(jobs)}] {job['id']} ({job['name']}) | GPU={temp}C")
    if temp >= 76:
        print("  Cooling down...")
        time.sleep(20)
    src_base = f"/tmp/terrain3d/{job['id']}_base.png"
    in_name = f"fs3d_{job['id']}_base.png"
    shutil.copy(src_base, f"/data/aigc/comfyui/input/{in_name}")
    out_fn = submit_flux_img2img(in_name, job["prompt"], seed=20260900 + idx * 17, denoise=0.45)
    out_png = f"/data/aigc/comfyui/output/{out_fn}"
    dest_webp = f"/tmp/fs3d/assets/terrain3d/{job['id']}_tex.webp"
    Image.open(out_png).convert("RGB").save(dest_webp, "WEBP", quality=86, method=5)
    print(f"  Saved {dest_webp} ({os.path.getsize(dest_webp)} bytes)")
    if idx < len(jobs) - 1:
        time.sleep(8)
print("ALL_DONE")
'''

def main():
    c = paramiko.SSHClient()
    c.set_missing_host_key_policy(paramiko.AutoAddPolicy())
    c.connect("192.168.3.231", username="zgadmin", password="aasszz12#", timeout=15)
    sftp = c.open_sftp()

    # Ensure remote dirs
    c.exec_command("mkdir -p /tmp/fs3d/scripts /tmp/fs3d/assets/terrain3d /tmp/fs3d/data")
    time.sleep(0.5)

    sftp.put(os.path.join(ROOT, "scripts", "gen_terrain3d.py"), "/tmp/fs3d/scripts/gen_terrain3d.py")
    with sftp.open("/tmp/fs3d/run_all.py", "w") as f:
        f.write(REMOTE_RUNNER)

    # Check python path on 231 (outside docker vs inside docker)
    _, out, err = c.exec_command("which python3 && python3 -c 'import numpy, PIL; print(\"HOST_OK\")' 2>&1 || true")
    host_chk = out.read().decode()
    print("Host python check:", host_chk.strip())
    py_cmd = "python3" if "HOST_OK" in host_chk else "/data/aigc/miniconda3/envs/cosyvoice/bin/python"
    c.exec_command(f"sed -i 's|/opt/environments/python/comfyui/bin/python3|{py_cmd}|g' /tmp/fs3d/run_all.py")
    time.sleep(0.3)

    print("Running erosion + A100 FLUX.1-dev synthesis on 231...")
    _, out, err = c.exec_command(f"{py_cmd} /tmp/fs3d/run_all.py", timeout=300)
    stdout = out.read().decode()
    stderr = err.read().decode()
    print(stdout)
    if stderr:
        print("STDERR:", stderr)
    if "ALL_DONE" not in stdout:
        raise RuntimeError("Remote FLUX run did not complete")

    # Download generated heightmaps, FLUX WebP textures, and data/terrain3d.js
    sftp.get("/tmp/fs3d/data/terrain3d.js", os.path.join(ROOT, "data", "terrain3d.js"))
    for mid in ("guoxia", "jinxing_wo", "yangwa_tuxing"):
        for suf in ("_h.png", "_tex.webp"):
            rpath = f"/tmp/fs3d/assets/terrain3d/{mid}{suf}"
            lpath = os.path.join(OUT_DIR, f"{mid}{suf}")
            sftp.get(rpath, lpath)
            print("Downloaded:", lpath, os.path.getsize(lpath), "bytes")

    sftp.close()
    c.close()

if __name__ == "__main__":
    main()
