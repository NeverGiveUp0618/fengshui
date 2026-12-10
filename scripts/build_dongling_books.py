#!/usr/bin/env python3
"""
Build cleanly typeset Dongling Fengshui textbook reading data (data/dongling_books.js)
from the 281-page Apple Silicon Vision OCR output (/tmp/dl_full_ocr.json).
Strips ad watermarks, merges PDF hard-wrapped lines into natural paragraphs,
preserves subheadings and verse/口诀 blocks, and keeps exact original page numbers.
"""
import json, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OCR_JSON = "/tmp/dl_full_ocr.json"
OUT_JS = os.path.join(ROOT, "data", "dongling_books.js")

BOOK_SPECS = [
    {
        "id": "book1",
        "bi": 1,
        "vol": "书一·流星赶穴",
        "short": "书一 · 流星赶穴法卷",
        "title": "《东灵天星风水 · 峦头卷 流星赶穴法卷》",
        "pages": 160,
        "chapters": [
            ("b1_c01", "一、认识风水与识星辰", 3, 19),
            ("b1_c02", "二、辨龙格（上）：少祖山・开帐・贵人峰", 20, 33),
            ("b1_c03", "二、辨龙格（中）：枝脚龙格与平洋龙", 34, 44),
            ("b1_c04", "二、辨龙格（下）：父母山胎息与龙脉剥换", 45, 53),
            ("b1_c05", "二、过峡・骑龙斩关・横龙鬼乐与官鬼禽曜", 54, 75),
            ("b1_c06", "三、赶真龙（上）：秘法四要与阴阳化气", 76, 97),
            ("b1_c07", "三、赶真龙（中）：水口城门与五星水局", 98, 116),
            ("b1_c08", "三、赶真龙（下）：明堂与朝案吉凶诸格", 117, 134),
            ("b1_c09", "三、平洋龙法・剪水成局与赶真龙总结", 135, 145),
            ("b1_c10", "四、明龙势", 146, 153),
            ("b1_c11", "五、附加：芦鞭袅・龙脉生克・公位房份", 154, 160),
        ]
    },
    {
        "id": "book2",
        "bi": 2,
        "vol": "书二·阴阳定穴",
        "short": "书二 · 天机阴阳定穴法",
        "title": "《东灵天星风水 · 峦头卷 天机阴阳定穴法》",
        "pages": 121,
        "chapters": [
            ("b2_c01", "一、天机阴阳定穴法总论", 5, 8),
            ("b2_c02", "二、点穴须明四落四势", 9, 9),
            ("b2_c03", "三、坐立眠三势与天地人三停", 10, 12),
            ("b2_c04", "四、四煞及龙虎饶减定穴", 13, 16),
            ("b2_c05", "五、穴星的基本认识", 17, 19),
            ("b2_c06", "六、天机九星与九星九变", 20, 43),
            ("b2_c07", "七、穴星十四病（附三十六绝穴）", 44, 51),
            ("b2_c08", "八、窝钳乳突四大穴形综述", 52, 60),
            ("b2_c09", "九、五星乘气取穴法与龙虎取用", 61, 75),
            ("b2_c10", "十、天机阴阳定穴法（太极晕・阴阳两片・十六葬法）", 76, 114),
            ("b2_c11", "十一、证穴十法・喝形及奇龙怪穴", 115, 121),
        ]
    }
]

AD_PAT = re.compile(r"(获取更多易学|加微信|18139878273|heluoyishi|更多新课程|扫码|公众号|QQ群|微信号|长按识别)", re.I)
HEAD_PAT = re.compile(r"^([一二三四五六七八九十百]+[、．.]|\d+[、．.]|（[一二三四五六七八九十\d]+）|\([一二三四五六七八九十\d]+\))")
END_PUNCT = set("。！？；：”’）】》!?;:")

def clean_line(s):
    s = s.strip()
    if not s or AD_PAT.search(s):
        return ""
    # Pure page numbers or tiny stray OCR artifacts
    if re.fullmatch(r"[-—·•\d\s]{1,6}", s):
        return ""
    if s in ("流星赶穴法", "天机阴阳定穴法", "目录"):
        return ""
    # Fix most frequent safe OCR confusion: 辦 -> 辨 in fengshui terms
    s = re.sub(r"辦(龙|别|明|析|真|穴)", r"辨\1", s)
    s = re.sub(r"分辦", "分辨", s)
    return s

def is_heading(line):
    if len(line) <= 28 and HEAD_PAT.match(line) and not line.endswith(("。", "，", "、", "；")):
        return True
    if len(line) <= 18 and re.match(r"^(附|论|歌曰|诗曰|要领|总结|总论)", line):
        return True
    return False

def is_verse_line(line):
    # Classic 5/7-char fengshui verse lines
    clean = re.sub(r"[，。、；！？\s]", "", line)
    if 6 <= len(clean) <= 16 and ("，" in line or "。" in line) and len(line) <= 20:
        parts = [p for p in re.split(r"[，。；！？]", line) if p.strip()]
        if len(parts) == 2 and abs(len(parts[0]) - len(parts[1])) <= 1 and 4 <= len(parts[0]) <= 8:
            return True
    return False

def typeset_page(raw_text):
    raw_lines = [clean_line(l) for l in raw_text.splitlines()]
    lines = [l for l in raw_lines if l]
    if not lines:
        return []

    blocks = []
    buf = []
    vbuf = []

    def flush_p():
        nonlocal buf
        if not buf:
            return
        text = ""
        for seg in buf:
            if not text:
                text = seg
            elif text[-1] in END_PUNCT and len(seg) > 2:
                # Keep together in same paragraph if flowing prose, only split if clearly new sentence & long
                if len(text) > 130:
                    blocks.append({"t": "p", "v": text})
                    text = seg
                else:
                    text += seg
            else:
                text += seg
        if text:
            blocks.append({"t": "p", "v": text})
        buf = []

    def flush_v():
        nonlocal vbuf
        if not vbuf:
            return
        if len(vbuf) >= 2:
            blocks.append({"t": "v", "v": "\n".join(vbuf)})
        else:
            buf.extend(vbuf)
        vbuf = []

    for line in lines:
        if is_heading(line):
            flush_v()
            flush_p()
            blocks.append({"t": "h", "v": line})
        elif is_verse_line(line):
            flush_p()
            vbuf.append(line)
        else:
            flush_v()
            buf.append(line)
    flush_v()
    flush_p()
    return blocks

def main():
    ocr = json.load(open(OCR_JSON, "r", encoding="utf-8"))
    books_out = []
    total_chars = 0
    for spec in BOOK_SPECS:
        chapters_out = []
        for cid, ctitle, ps, pe in spec["chapters"]:
            pages_out = []
            c_chars = 0
            for p in range(ps, pe + 1):
                key = f"b{spec['bi']}_p{p:03d}.jpg"
                blocks = typeset_page(ocr.get(key, ""))
                if blocks:
                    pages_out.append({"p": p, "blocks": blocks})
                    c_chars += sum(len(b["v"]) for b in blocks)
            total_chars += c_chars
            chapters_out.append({
                "id": cid,
                "title": ctitle,
                "pStart": ps,
                "pEnd": pe,
                "chars": c_chars,
                "pages": pages_out
            })
        books_out.append({
            "id": spec["id"],
            "vol": spec["vol"],
            "short": spec["short"],
            "title": spec["title"],
            "pages": spec["pages"],
            "chapters": chapters_out
        })

    with open(OUT_JS, "w", encoding="utf-8") as f:
        f.write("// 东灵天星风水两卷原版精排教材（由 scripts/build_dongling_books.py 自动生成，勿手改）\n")
        f.write("const DONGLING_BOOKS = ")
        json.dump(books_out, f, ensure_ascii=False, separators=(",", ":"))
        f.write(";\n")
        f.write("if (typeof module !== 'undefined') module.exports = { DONGLING_BOOKS };\n")

    print(f"Wrote {OUT_JS} ({os.path.getsize(OUT_JS)}B, {total_chars} chars across {sum(len(b['chapters']) for b in books_out)} chapters)")

if __name__ == "__main__":
    main()
