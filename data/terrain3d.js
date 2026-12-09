// 东灵峦头 3D 地形模型数据（依两本电子书 1:1 复刻 + 231 A100 FLUX 渲染纹理）
const TERRAIN3D = [
  {
    "id": "dl_fumu",
    "book": "流星赶穴法卷",
    "page": "p45",
    "name": "父母山入首与胎息孕育",
    "cat": "书一 · 辨龙格",
    "sub": "父母山(胎) → 束气(息) → 玄武脑(孕) → 乳突(育)",
    "lec": "B4",
    "src": "《流星赶穴法卷》p45｜对应精讲 B4/B6",
    "spanM": 1000,
    "minH": 0.0,
    "maxH": 295.0,
    "teach": "玄武顶后一节之山名曰「父母山」，要合吉星、张得两翅。父母之下落脉处为「胎」，其下束气细处为「息」，再起星面玄武顶为「孕」，前垂融结乳突处为「育」。古语云「未论千里来龙，且看到头融结」。",
    "defaultCam": {
      "yaw": -0.55,
      "pitch": 0.48,
      "dist": 21.5
    },
    "defaultPoint": [
      0.46,
      0.42
    ],
    "defaultBearing": 135,
    "defaultProfile": [
      -0.36,
      -0.4,
      0.62,
      0.58
    ],
    "ridgeLines": [
      [
        [
          -0.28,
          -0.34
        ],
        [
          -0.08,
          -0.18
        ],
        [
          0.02,
          -0.1
        ],
        [
          0.16,
          0.08
        ],
        [
          0.46,
          0.42
        ]
      ]
    ],
    "xueDots": [
      {
        "x": 0.46,
        "y": 0.42,
        "r": 0.06,
        "label": "乳突(育)"
      }
    ],
    "waterLines": [],
    "markers": [
      {
        "x": -0.28,
        "y": -0.34,
        "label": "父母山【入首】",
        "kind": "long"
      },
      {
        "x": 0.02,
        "y": -0.1,
        "label": "束气(胎息)",
        "kind": "guoxia"
      },
      {
        "x": 0.16,
        "y": 0.08,
        "label": "玄武脑(穴星顶)",
        "kind": "long"
      },
      {
        "x": 0.46,
        "y": 0.42,
        "label": "乳突(结穴处)",
        "kind": "xue"
      }
    ],
    "heightImg": "assets/terrain3d/dl_fumu_h.png",
    "texImg": "assets/terrain3d/dl_fumu_tex.webp"
  },
  {
    "id": "dl_henglong",
    "book": "流星赶穴法卷",
    "page": "p70",
    "name": "横龙入首与鬼山乐山",
    "cat": "书一 · 辨龙格",
    "sub": "横脉侧身结穴 · 穴后拖鬼山 · 远枕特乐山",
    "lec": "C9",
    "src": "《流星赶穴法卷》p70｜对应精讲 C8/C9",
    "spanM": 1300,
    "minH": 0.0,
    "maxH": 246.9,
    "teach": "横龙结穴是龙脉侧身入首，没有正后方直来星顶，故必以「鬼山、乐山」作后靠佐证：穴后拖出之短山为鬼山（不能太长太大，否则为鬼劫）；后方挺然枕托之山为乐山（分特乐、借乐、虚乐）。无鬼无乐多为假穴。",
    "defaultCam": {
      "yaw": 0.18,
      "pitch": 0.52,
      "dist": 22.0
    },
    "defaultPoint": [
      0.22,
      0.34
    ],
    "defaultBearing": 180,
    "defaultProfile": [
      0.22,
      -0.7,
      0.22,
      0.65
    ],
    "ridgeLines": [
      [
        [
          -0.8,
          0.1
        ],
        [
          -0.52,
          0.18
        ],
        [
          -0.22,
          0.14
        ],
        [
          0.08,
          0.18
        ],
        [
          0.4,
          0.22
        ],
        [
          0.72,
          0.28
        ]
      ],
      [
        [
          0.22,
          0.18
        ],
        [
          0.22,
          -0.22
        ]
      ]
    ],
    "xueDots": [
      {
        "x": 0.22,
        "y": 0.36,
        "r": 0.08,
        "label": "横龙穴场"
      },
      {
        "x": 0.22,
        "y": -0.6,
        "r": 0.05,
        "label": "特乐山"
      }
    ],
    "waterLines": [],
    "markers": [
      {
        "x": -0.52,
        "y": 0.18,
        "label": "横来主龙",
        "kind": "long"
      },
      {
        "x": 0.22,
        "y": 0.36,
        "label": "横龙结穴(侧身开面)",
        "kind": "xue"
      },
      {
        "x": 0.22,
        "y": -0.14,
        "label": "鬼山(穴后撑托)",
        "kind": "sha"
      },
      {
        "x": 0.22,
        "y": -0.6,
        "label": "特乐山(后枕)",
        "kind": "sha"
      }
    ],
    "heightImg": "assets/terrain3d/dl_henglong_h.png",
    "texImg": "assets/terrain3d/dl_henglong_tex.webp"
  },
  {
    "id": "dl_tiancai",
    "book": "天机阴阳定穴法",
    "page": "p25",
    "name": "正体平脑天财（玉屏土星）",
    "cat": "书二 · 天机九星",
    "sub": "正面方平如玉屏 · 侧看舒缓开面垂珠",
    "lec": "C11",
    "src": "《天机阴阳定穴法》p25｜对应精讲 C11/B11",
    "spanM": 900,
    "minH": 0.0,
    "maxH": 266.2,
    "teach": "土若屏风四角方，面平脚窄更端庄。平脑土星名【玉屏】，正面看顶平如屏风，转到侧面看可见前坡舒缓开面、倒气垂珠始堪扦。书里需截正、侧两张图，此处可 360° 自由旋转对照正面与侧看开面！",
    "defaultCam": {
      "yaw": 0.62,
      "pitch": 0.34,
      "dist": 20.5
    },
    "defaultPoint": [
      0.0,
      0.3
    ],
    "defaultBearing": 180,
    "defaultProfile": [
      0.0,
      -0.58,
      0.0,
      0.72
    ],
    "ridgeLines": [
      [
        [
          -0.44,
          -0.18
        ],
        [
          -0.26,
          -0.18
        ],
        [
          0.26,
          -0.18
        ],
        [
          0.44,
          -0.18
        ]
      ]
    ],
    "xueDots": [
      {
        "x": 0.0,
        "y": 0.3,
        "r": 0.1,
        "label": "侧看开面穴晕"
      }
    ],
    "waterLines": [],
    "markers": [
      {
        "x": -0.24,
        "y": -0.18,
        "label": "左脑",
        "kind": "long"
      },
      {
        "x": 0.24,
        "y": -0.18,
        "label": "右脑(平顶玉屏)",
        "kind": "long"
      },
      {
        "x": 0.0,
        "y": 0.3,
        "label": "侧看开面(垂珠穴晕)",
        "kind": "xue"
      }
    ],
    "heightImg": "assets/terrain3d/dl_tiancai_h.png",
    "texImg": "assets/terrain3d/dl_tiancai_tex.webp"
  },
  {
    "id": "dl_mianti",
    "book": "天机阴阳定穴法",
    "page": "p12",
    "name": "眠体星峰 · 地穴",
    "cat": "书二 · 三势三停",
    "sub": "山势低伏如卧 · 四应皆低 · 多结地穴",
    "lec": "C11",
    "src": "《天机阴阳定穴法》p12（坐立眠三势）",
    "spanM": 1000,
    "minH": 0.0,
    "maxH": 66.2,
    "teach": "星体分坐、立、眠三势。眠体星峰山势平缓低伏如人仰卧，高而不陡、四面微环，穴多结在低平舒展之处（地穴，四应皆低），取其平夷藏聚之气。",
    "defaultCam": {
      "yaw": 0.0,
      "pitch": 0.56,
      "dist": 21.0
    },
    "defaultPoint": [
      0.0,
      0.02
    ],
    "defaultBearing": 180,
    "defaultProfile": [
      -0.72,
      0.02,
      0.72,
      0.02
    ],
    "ridgeLines": [
      [
        [
          -0.45,
          0.02
        ],
        [
          0.45,
          0.02
        ]
      ]
    ],
    "xueDots": [
      {
        "x": 0.0,
        "y": 0.02,
        "r": 0.09,
        "label": "地穴(四应皆低)"
      }
    ],
    "waterLines": [],
    "markers": [
      {
        "x": 0.0,
        "y": 0.02,
        "label": "地穴(四应皆低)",
        "kind": "xue"
      },
      {
        "x": 0.0,
        "y": 0.48,
        "label": "眠体星峰(山势如卧)",
        "kind": "long"
      }
    ],
    "heightImg": "assets/terrain3d/dl_mianti_h.png",
    "texImg": "assets/terrain3d/dl_mianti_tex.webp"
  },
  {
    "id": "dl_baihu",
    "book": "天机阴阳定穴法",
    "page": "p45",
    "name": "白虎入堂（凶局对照）",
    "cat": "书二 · 穴星十四病",
    "sub": "白虎高昂横穿明堂 · 配合来去水辨吉凶",
    "lec": "C19",
    "src": "《天机阴阳定穴法》p45｜对应精讲 C19",
    "spanM": 1100,
    "minH": 0.0,
    "maxH": 213.1,
    "teach": "书云：「白虎入明堂，儿孙主少亡。盖虎山高昂，谓之啣尸；又入明堂，谓之拭泪，俱大凶。若水倒右，白虎宜强，不以此拘。」转到高空俯视可清楚看到白虎长臂横扫堂前与水流走向。",
    "defaultCam": {
      "yaw": 0.06,
      "pitch": 0.62,
      "dist": 22.0
    },
    "defaultPoint": [
      0.0,
      -0.06
    ],
    "defaultBearing": 180,
    "defaultProfile": [
      0.0,
      -0.58,
      0.0,
      0.68
    ],
    "ridgeLines": [
      [
        [
          0.0,
          -0.44
        ],
        [
          0.54,
          -0.06
        ],
        [
          0.38,
          0.18
        ]
      ],
      [
        [
          0.0,
          -0.44
        ],
        [
          -0.58,
          -0.06
        ],
        [
          -0.56,
          0.28
        ],
        [
          -0.14,
          0.46
        ],
        [
          0.46,
          0.48
        ]
      ]
    ],
    "xueDots": [],
    "waterLines": [
      [
        [
          -0.74,
          -0.2
        ],
        [
          -0.78,
          0.16
        ],
        [
          -0.64,
          0.56
        ],
        [
          -0.08,
          0.72
        ],
        [
          0.66,
          0.68
        ],
        [
          0.84,
          0.54
        ]
      ]
    ],
    "markers": [
      {
        "x": 0.0,
        "y": -0.44,
        "label": "穴星",
        "kind": "long"
      },
      {
        "x": 0.46,
        "y": -0.04,
        "label": "青龙砂",
        "kind": "sha"
      },
      {
        "x": -0.14,
        "y": 0.46,
        "label": "白虎入堂(凶)",
        "kind": "xiong"
      },
      {
        "x": -0.74,
        "y": -0.12,
        "label": "水来",
        "kind": "shui"
      },
      {
        "x": 0.74,
        "y": 0.6,
        "label": "水去",
        "kind": "shui"
      }
    ],
    "heightImg": "assets/terrain3d/dl_baihu_h.png",
    "texImg": "assets/terrain3d/dl_baihu_tex.webp"
  },
  {
    "id": "dl_yangwa",
    "book": "天机阴阳定穴法",
    "page": "p45",
    "name": "仰瓦绝（凶穴）",
    "cat": "书二 · 穴星十四病",
    "sub": "两肩高起中间仰凹 · 气散不融结",
    "lec": "C19",
    "src": "《天机阴阳定穴法》p45｜对应精讲 C19",
    "spanM": 1000,
    "minH": 0.0,
    "maxH": 297.1,
    "teach": "《雪心赋》云：「穴后须防仰瓦。」盖后宫仰瓦如一片仰放的瓦槽，雨水直泻、生气不融结，何得有地？切一下横剖面可一眼看清中间深陷的凹槽（惟天财穴又喜微仰瓦，需辨星体）。",
    "defaultCam": {
      "yaw": -0.14,
      "pitch": 0.36,
      "dist": 20.5
    },
    "defaultPoint": [
      0.0,
      0.18
    ],
    "defaultBearing": 180,
    "defaultProfile": [
      -0.66,
      0.18,
      0.66,
      0.18
    ],
    "ridgeLines": [
      [
        [
          -0.54,
          -0.12
        ],
        [
          -0.32,
          -0.26
        ],
        [
          0.0,
          -0.28
        ],
        [
          0.32,
          -0.24
        ],
        [
          0.52,
          -0.1
        ]
      ]
    ],
    "xueDots": [],
    "waterLines": [],
    "markers": [
      {
        "x": 0.0,
        "y": -0.26,
        "label": "穴星凹顶",
        "kind": "long"
      },
      {
        "x": 0.0,
        "y": 0.26,
        "label": "仰瓦绝(深凹泄气)",
        "kind": "xiong"
      }
    ],
    "heightImg": "assets/terrain3d/dl_yangwa_h.png",
    "texImg": "assets/terrain3d/dl_yangwa_tex.webp"
  }
];
if (typeof module !== 'undefined') module.exports = { TERRAIN3D };
