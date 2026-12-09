// 东灵峦头 3D 地形馆全套 30 局模型数据（依两本电子书复刻 + 231 A100 FLUX 渲染纹理）
const TERRAIN3D = [
  {
    "id": "dl_fumu",
    "group": "龙脉过峡",
    "book": "流星赶穴法卷",
    "page": "p45",
    "name": "父母山入首与胎息孕育",
    "cat": "龙脉过峡",
    "sub": "父母山(胎)→束气(息)→玄武脑(孕)→乳突(育)",
    "lec": "B4",
    "src": "《流星赶穴法卷》p45｜精讲 B4/B6",
    "spanM": 1000,
    "minH": 0.0,
    "maxH": 295.8,
    "teach": "玄武顶后一节之山名曰「父母山」，要合吉星、张得两翅。父母之下落脉处为「胎」，其下束气细处为「息」，再起星面玄武顶为「孕」，前垂融结乳突处为「育」。",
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
        "r": 0.06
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
    "group": "龙脉过峡",
    "book": "流星赶穴法卷",
    "page": "p70",
    "name": "横龙入首与鬼山乐山",
    "cat": "龙脉过峡",
    "sub": "横脉侧身结穴 · 穴后拖鬼山 · 远枕特乐山",
    "lec": "C9",
    "src": "《流星赶穴法卷》p70｜精讲 C8/C9",
    "spanM": 1300,
    "minH": 0.0,
    "maxH": 241.0,
    "teach": "横龙结穴是龙脉侧身入首，没有正后方直来星顶，故必以「鬼山、乐山」作后靠佐证：穴后拖出之短山为鬼山（不能太长太大，否则为鬼劫）；后方挺然枕托之山为乐山。",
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
        "r": 0.08
      },
      {
        "x": 0.22,
        "y": -0.6,
        "r": 0.05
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
    "id": "dl_guoxia",
    "group": "龙脉过峡",
    "book": "流星赶穴法卷",
    "page": "p62",
    "name": "蜂腰鹤膝过峡",
    "cat": "龙脉过峡",
    "sub": "束气细紧 · 两边迎送护峡砂 · 起星结穴",
    "lec": "B6",
    "src": "《流星赶穴法卷》p54,62｜精讲 B6",
    "spanM": 1200,
    "minH": 0.0,
    "maxH": 275.7,
    "teach": "过峡最贵「蜂腰鹤膝」：中腰束细如蜂腰，过峡后顿起星峰如鹤膝；两边须有护峡砂迎送遮挡凹风。格龙应站过峡最低点往父母山方向测，不可站穴位瞄山顶。",
    "defaultCam": {
      "yaw": -0.48,
      "pitch": 0.52,
      "dist": 22.0
    },
    "defaultPoint": [
      0,
      -0.14
    ],
    "defaultBearing": 180,
    "defaultProfile": [
      0,
      -0.72,
      0,
      0.72
    ],
    "ridgeLines": [
      [
        [
          0,
          -0.62
        ],
        [
          0,
          -0.14
        ],
        [
          0,
          0.26
        ],
        [
          0,
          0.42
        ]
      ]
    ],
    "xueDots": [
      {
        "x": 0,
        "y": 0.38,
        "r": 0.07
      }
    ],
    "waterLines": [
      [
        [
          -0.68,
          -0.24
        ],
        [
          -0.24,
          -0.12
        ],
        [
          -0.26,
          0.52
        ],
        [
          0.02,
          0.64
        ],
        [
          0.52,
          0.82
        ]
      ]
    ],
    "markers": [
      {
        "x": 0,
        "y": -0.62,
        "label": "父母山",
        "kind": "long"
      },
      {
        "x": 0,
        "y": -0.14,
        "label": "蜂腰过峡(格龙处)",
        "kind": "guoxia"
      },
      {
        "x": -0.36,
        "y": -0.14,
        "label": "左护峡砂",
        "kind": "sha"
      },
      {
        "x": 0.36,
        "y": -0.14,
        "label": "右护峡砂",
        "kind": "sha"
      },
      {
        "x": 0,
        "y": 0.38,
        "label": "穴星结穴",
        "kind": "xue"
      }
    ],
    "heightImg": "assets/terrain3d/dl_guoxia_h.png",
    "texImg": "assets/terrain3d/dl_guoxia_tex.webp"
  },
  {
    "id": "dl_kaizhang",
    "group": "龙脉过峡",
    "book": "流星赶穴法卷",
    "page": "p28",
    "name": "龙脉重重开帐 · 穿心出",
    "cat": "龙脉过峡",
    "sub": "贵龙重重出入帐 · 穿心出脉结真穴",
    "lec": "B23",
    "src": "《流星赶穴法卷》p28｜精讲 B23",
    "spanM": 1500,
    "minH": 0.0,
    "maxH": 450.9,
    "teach": "《经》云：「贵龙重重出入帐，贱龙无帐空雄强。」祖山张开两翼如华盖帐幕，主脉从帐幕正中「穿心而出」，前去再开二层小帐护卫，帐脚长拖关栏水口，主大贵。",
    "defaultCam": {
      "yaw": 0.22,
      "pitch": 0.56,
      "dist": 22.5
    },
    "defaultPoint": [
      0,
      0.46
    ],
    "defaultBearing": 180,
    "defaultProfile": [
      0,
      -0.68,
      0,
      0.68
    ],
    "ridgeLines": [
      [
        [
          -0.7,
          -0.18
        ],
        [
          -0.36,
          -0.44
        ],
        [
          0,
          -0.62
        ],
        [
          0.36,
          -0.44
        ],
        [
          0.7,
          -0.18
        ]
      ],
      [
        [
          0,
          -0.62
        ],
        [
          0,
          -0.16
        ],
        [
          0,
          0.18
        ],
        [
          0,
          0.46
        ]
      ]
    ],
    "xueDots": [
      {
        "x": 0,
        "y": 0.46,
        "r": 0.07
      }
    ],
    "waterLines": [],
    "markers": [
      {
        "x": 0,
        "y": -0.62,
        "label": "少祖开大帐",
        "kind": "long"
      },
      {
        "x": -0.6,
        "y": -0.24,
        "label": "左帐脚",
        "kind": "sha"
      },
      {
        "x": 0.6,
        "y": -0.24,
        "label": "右帐脚",
        "kind": "sha"
      },
      {
        "x": 0,
        "y": -0.16,
        "label": "穿心出脉",
        "kind": "guoxia"
      },
      {
        "x": 0,
        "y": 0.46,
        "label": "帐下结穴",
        "kind": "xue"
      }
    ],
    "heightImg": "assets/terrain3d/dl_kaizhang_h.png",
    "texImg": "assets/terrain3d/dl_kaizhang_tex.webp"
  },
  {
    "id": "dl_qilong",
    "group": "龙脉过峡",
    "book": "流星赶穴法卷",
    "page": "p58",
    "name": "骑龙斩关穴",
    "cat": "龙脉过峡",
    "sub": "过峡中起泡结穴 · 前有大星作朝 · 左右夹护",
    "lec": "B6",
    "src": "《流星赶穴法卷》p58",
    "spanM": 1000,
    "minH": 0.0,
    "maxH": 134.8,
    "teach": "骑龙穴结在行龙过峡中间微起星泡处，切忌误把直奔无护的「过山」当骑龙！真骑龙必满足：①峡中停聚起泡开面；②左右有厚实护砂夹护；③前山高大回头作朝，两边随龙水交合。",
    "defaultCam": {
      "yaw": -0.62,
      "pitch": 0.46,
      "dist": 21.5
    },
    "defaultPoint": [
      0,
      0.02
    ],
    "defaultBearing": 180,
    "defaultProfile": [
      0,
      -0.78,
      0,
      0.74
    ],
    "ridgeLines": [
      [
        [
          0,
          -0.78
        ],
        [
          0,
          -0.32
        ],
        [
          0,
          0.02
        ],
        [
          0,
          0.34
        ],
        [
          0,
          0.74
        ]
      ]
    ],
    "xueDots": [
      {
        "x": 0,
        "y": 0.02,
        "r": 0.08
      }
    ],
    "waterLines": [
      [
        [
          -0.24,
          -0.66
        ],
        [
          -0.22,
          0.02
        ],
        [
          -0.24,
          0.62
        ]
      ],
      [
        [
          0.24,
          -0.66
        ],
        [
          0.22,
          0.02
        ],
        [
          0.24,
          0.62
        ]
      ]
    ],
    "markers": [
      {
        "x": 0,
        "y": -0.74,
        "label": "后龙父母山",
        "kind": "long"
      },
      {
        "x": 0,
        "y": 0.02,
        "label": "骑龙斩关穴",
        "kind": "xue"
      },
      {
        "x": -0.46,
        "y": 0.02,
        "label": "左夹护砂",
        "kind": "sha"
      },
      {
        "x": 0.46,
        "y": 0.02,
        "label": "右夹护砂",
        "kind": "sha"
      },
      {
        "x": 0,
        "y": 0.72,
        "label": "前星回头作朝",
        "kind": "sha"
      }
    ],
    "heightImg": "assets/terrain3d/dl_qilong_h.png",
    "texImg": "assets/terrain3d/dl_qilong_tex.webp"
  },
  {
    "id": "dl_paiya",
    "group": "龙脉过峡",
    "book": "天机阴阳定穴法",
    "page": "p70",
    "name": "龙虎排衙带曜带印",
    "cat": "龙脉过峡",
    "sub": "龙虎整齐拱卫 · 肘后带曜星 · 砂头带方印",
    "lec": "D8",
    "src": "《天机阴阳定穴法》p70｜精讲 D8",
    "spanM": 1000,
    "minH": 0.0,
    "maxH": 257.7,
    "teach": "龙虎两臂端正整齐环抱如古代官员排班（排衙），肘后生出秀丽小尖峰为「曜星」（龙虎有曜主出贵），砂头圆方端正为「带印」，主世代文武显贵。",
    "defaultCam": {
      "yaw": -0.38,
      "pitch": 0.52,
      "dist": 22.0
    },
    "defaultPoint": [
      0,
      0.1
    ],
    "defaultBearing": 180,
    "defaultProfile": [
      -0.72,
      0.1,
      0.72,
      0.1
    ],
    "ridgeLines": [
      [
        [
          -0.22,
          -0.24
        ],
        [
          -0.46,
          0.16
        ],
        [
          -0.34,
          0.54
        ]
      ],
      [
        [
          0.22,
          -0.24
        ],
        [
          0.46,
          0.16
        ],
        [
          0.34,
          0.54
        ]
      ]
    ],
    "xueDots": [
      {
        "x": 0,
        "y": 0.1,
        "r": 0.07
      }
    ],
    "waterLines": [],
    "markers": [
      {
        "x": 0,
        "y": -0.36,
        "label": "穴星主峰",
        "kind": "long"
      },
      {
        "x": 0,
        "y": 0.1,
        "label": "正结真穴",
        "kind": "xue"
      },
      {
        "x": 0.66,
        "y": 0.04,
        "label": "肘后曜星",
        "kind": "sha"
      },
      {
        "x": 0.24,
        "y": 0.64,
        "label": "带印方砂",
        "kind": "sha"
      }
    ],
    "heightImg": "assets/terrain3d/dl_paiya_h.png",
    "texImg": "assets/terrain3d/dl_paiya_tex.webp"
  },
  {
    "id": "dl_pingyang",
    "group": "龙脉过峡",
    "book": "流星赶穴法卷",
    "page": "p40",
    "name": "平洋龙 · 仙带脉",
    "cat": "龙脉过峡",
    "sub": "平地一突胜千峰 · 草蛇灰线隐隐隆起",
    "lec": "B2",
    "src": "《流星赶穴法卷》p40,135｜精讲 A/B",
    "spanM": 1400,
    "minH": 0.0,
    "maxH": 51.8,
    "teach": "平洋之地无高山大岭，全凭微茫起伏的「仙带脉（草蛇灰线）」辨龙：高一寸为山，低一寸为水。脉行曲折如仙女飘带，到头微微突泡、两边溪水交汇即结真穴。",
    "defaultCam": {
      "yaw": -0.45,
      "pitch": 0.58,
      "dist": 21.0
    },
    "defaultPoint": [
      0.02,
      -0.02
    ],
    "defaultBearing": 180,
    "defaultProfile": [
      -0.55,
      -0.02,
      0.55,
      -0.02
    ],
    "ridgeLines": [
      [
        [
          -0.74,
          -0.5
        ],
        [
          -0.34,
          -0.24
        ],
        [
          0.02,
          -0.02
        ],
        [
          0.36,
          0.22
        ],
        [
          0.7,
          0.44
        ]
      ]
    ],
    "xueDots": [
      {
        "x": 0.02,
        "y": -0.02,
        "r": 0.09
      }
    ],
    "waterLines": [
      [
        [
          -0.78,
          0.26
        ],
        [
          -0.18,
          0.28
        ],
        [
          0.18,
          0.22
        ],
        [
          0.78,
          -0.16
        ]
      ],
      [
        [
          -0.36,
          -0.78
        ],
        [
          0.18,
          -0.32
        ],
        [
          0.54,
          -0.22
        ],
        [
          0.78,
          -0.16
        ]
      ]
    ],
    "markers": [
      {
        "x": -0.34,
        "y": -0.24,
        "label": "仙带细脉",
        "kind": "long"
      },
      {
        "x": 0.02,
        "y": -0.02,
        "label": "平洋微突结穴",
        "kind": "xue"
      },
      {
        "x": 0.66,
        "y": -0.18,
        "label": "两水交汇",
        "kind": "shui"
      }
    ],
    "heightImg": "assets/terrain3d/dl_pingyang_h.png",
    "texImg": "assets/terrain3d/dl_pingyang_tex.webp"
  },
  {
    "id": "dl_taiyang",
    "group": "天机九星",
    "book": "天机阴阳定穴法",
    "page": "p19",
    "name": "太阳金星（高圆武曲）",
    "cat": "天机九星",
    "sub": "头圆身高如覆钟 · 穴结开窝或垂乳",
    "lec": "C11",
    "src": "《天机阴阳定穴法》p19｜精讲 C11",
    "spanM": 1000,
    "minH": 0.0,
    "maxH": 265.4,
    "teach": "太阳金星属武曲阳金，体势高大圆净如覆钟、如鹅头，端严饱满无破。点穴多在星体开面微窝或垂乳之处，主富贵双全、兼出武贵。",
    "defaultCam": {
      "yaw": 0.42,
      "pitch": 0.34,
      "dist": 20.5
    },
    "defaultPoint": [
      0,
      0.32
    ],
    "defaultBearing": 180,
    "defaultProfile": [
      0,
      -0.55,
      0,
      0.68
    ],
    "ridgeLines": [
      [
        [
          -0.34,
          -0.12
        ],
        [
          0,
          -0.12
        ],
        [
          0.34,
          -0.12
        ]
      ]
    ],
    "xueDots": [
      {
        "x": 0,
        "y": 0.32,
        "r": 0.09
      }
    ],
    "waterLines": [],
    "markers": [
      {
        "x": 0,
        "y": -0.12,
        "label": "太阳金顶(圆高)",
        "kind": "long"
      },
      {
        "x": 0,
        "y": 0.32,
        "label": "前坡开面穴晕",
        "kind": "xue"
      }
    ],
    "heightImg": "assets/terrain3d/dl_taiyang_h.png",
    "texImg": "assets/terrain3d/dl_taiyang_tex.webp"
  },
  {
    "id": "dl_taiyin",
    "group": "天机九星",
    "book": "天机阴阳定穴法",
    "page": "p21",
    "name": "太阴金星（低圆开窝）",
    "cat": "天机九星",
    "sub": "头圆身带方低平 · 窝中起泡最聚气",
    "lec": "C11",
    "src": "《天机阴阳定穴法》p21｜精讲 C11/C17",
    "spanM": 1000,
    "minH": 0.0,
    "maxH": 103.2,
    "teach": "太阴金星属阴金，形如覆釜低平圆润、略带宽阔，较太阳更为柔和静雅。多在前坡开出圆净阳窝，窝心微凸起泡，主大富、出秀女贤媳。",
    "defaultCam": {
      "yaw": -0.25,
      "pitch": 0.44,
      "dist": 20.5
    },
    "defaultPoint": [
      0,
      0.16
    ],
    "defaultBearing": 180,
    "defaultProfile": [
      -0.5,
      0.16,
      0.5,
      0.16
    ],
    "ridgeLines": [
      [
        [
          -0.38,
          -0.1
        ],
        [
          0,
          -0.1
        ],
        [
          0.38,
          -0.1
        ]
      ]
    ],
    "xueDots": [
      {
        "x": 0,
        "y": 0.16,
        "r": 0.1
      }
    ],
    "waterLines": [],
    "markers": [
      {
        "x": 0,
        "y": -0.12,
        "label": "太阴圆平顶",
        "kind": "long"
      },
      {
        "x": 0,
        "y": 0.16,
        "label": "金星开窝起泡",
        "kind": "xue"
      }
    ],
    "heightImg": "assets/terrain3d/dl_taiyin_h.png",
    "texImg": "assets/terrain3d/dl_taiyin_tex.webp"
  },
  {
    "id": "dl_jinshui",
    "group": "天机九星",
    "book": "天机阴阳定穴法",
    "page": "p23",
    "name": "金水星（三台展肩）",
    "cat": "天机九星",
    "sub": "头圆身曲如三台 · 金水相生秀丽多情",
    "lec": "C11",
    "src": "《天机阴阳定穴法》p23｜精讲 C11",
    "spanM": 1000,
    "minH": 0.0,
    "maxH": 236.9,
    "teach": "金水星乃武曲金与文曲水兼体，头圆而两肩舒展曲折，常呈三台品字或展翅之态，灵秀活泼，穴结中垂开面处，主文章科甲、清贵绵长。",
    "defaultCam": {
      "yaw": 0.18,
      "pitch": 0.42,
      "dist": 21.5
    },
    "defaultPoint": [
      0,
      0.28
    ],
    "defaultBearing": 180,
    "defaultProfile": [
      -0.62,
      0.02,
      0.62,
      0.02
    ],
    "ridgeLines": [
      [
        [
          -0.36,
          0.02
        ],
        [
          0,
          -0.34
        ],
        [
          0.36,
          0.02
        ]
      ],
      [
        [
          0,
          -0.34
        ],
        [
          0,
          0.28
        ]
      ]
    ],
    "xueDots": [
      {
        "x": 0,
        "y": 0.28,
        "r": 0.08
      }
    ],
    "waterLines": [],
    "markers": [
      {
        "x": 0,
        "y": -0.34,
        "label": "金水主峰",
        "kind": "long"
      },
      {
        "x": -0.36,
        "y": 0.02,
        "label": "左展肩",
        "kind": "sha"
      },
      {
        "x": 0.36,
        "y": 0.02,
        "label": "右展肩",
        "kind": "sha"
      },
      {
        "x": 0,
        "y": 0.28,
        "label": "中垂结穴",
        "kind": "xue"
      }
    ],
    "heightImg": "assets/terrain3d/dl_jinshui_h.png",
    "texImg": "assets/terrain3d/dl_jinshui_tex.webp"
  },
  {
    "id": "dl_tiancai",
    "group": "天机九星",
    "book": "天机阴阳定穴法",
    "page": "p25",
    "name": "正体平脑天财（玉屏土星）",
    "cat": "天机九星",
    "sub": "正面方平如玉屏 · 侧看舒缓开面垂珠",
    "lec": "C11",
    "src": "《天机阴阳定穴法》p25｜精讲 C11/B11",
    "spanM": 1000,
    "minH": 0.0,
    "maxH": 265.3,
    "teach": "土若屏风四角方，面平脚窄更端庄。平脑土星名【玉屏】，正面看顶平如屏风，转到侧面看可见前坡舒缓开面、倒气垂珠始堪扦。",
    "defaultCam": {
      "yaw": 0.62,
      "pitch": 0.34,
      "dist": 20.5
    },
    "defaultPoint": [
      0,
      0.3
    ],
    "defaultBearing": 180,
    "defaultProfile": [
      0,
      -0.58,
      0,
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
        "x": 0,
        "y": 0.3,
        "r": 0.1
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
        "x": 0,
        "y": 0.3,
        "label": "侧看开面(垂珠穴晕)",
        "kind": "xue"
      }
    ],
    "heightImg": "assets/terrain3d/dl_tiancai_h.png",
    "texImg": "assets/terrain3d/dl_tiancai_tex.webp"
  },
  {
    "id": "dl_ziqi",
    "group": "天机九星",
    "book": "天机阴阳定穴法",
    "page": "p27",
    "name": "紫气木星（贪狼葬节）",
    "cat": "天机九星",
    "sub": "身耸直如玉笋 · 木星垂芽生节结穴",
    "lec": "C11",
    "src": "《天机阴阳定穴法》p27｜精讲 C11/C14",
    "spanM": 1000,
    "minH": 0.0,
    "maxH": 319.7,
    "teach": "紫气即贪狼木星，体态耸拔端直如春笋、如文笔。木星本身陡直不可硬葬山腰，必待前坡伸出缓节、嫩芽或化出小金泡处「葬节、葬芽」，主大贵出高官才子。",
    "defaultCam": {
      "yaw": 0.52,
      "pitch": 0.32,
      "dist": 21.0
    },
    "defaultPoint": [
      0,
      0.22
    ],
    "defaultBearing": 180,
    "defaultProfile": [
      0,
      -0.52,
      0,
      0.68
    ],
    "ridgeLines": [
      [
        [
          0,
          -0.24
        ],
        [
          0,
          0.2
        ],
        [
          0,
          0.46
        ]
      ]
    ],
    "xueDots": [
      {
        "x": 0,
        "y": 0.22,
        "r": 0.08
      }
    ],
    "waterLines": [],
    "markers": [
      {
        "x": 0,
        "y": -0.24,
        "label": "紫气木星顶(耸直)",
        "kind": "long"
      },
      {
        "x": 0,
        "y": 0.22,
        "label": "垂芽生节(木星葬节)",
        "kind": "xue"
      }
    ],
    "heightImg": "assets/terrain3d/dl_ziqi_h.png",
    "texImg": "assets/terrain3d/dl_ziqi_tex.webp"
  },
  {
    "id": "dl_tiangang",
    "group": "天机九星",
    "book": "天机阴阳定穴法",
    "page": "p29",
    "name": "天罡星（破军凶体）",
    "cat": "天机九星",
    "sub": "头圆脚尖多飞枝 · 破碎不聚多主凶",
    "lec": "C11",
    "src": "《天机阴阳定穴法》p29｜精讲 B19/C11",
    "spanM": 1000,
    "minH": 0.0,
    "maxH": 595.3,
    "teach": "天罡对应破军星，虽头尚圆而山脚尖斜飞散如走旗、如拖枪，坡面碎裂多沟，生气外泄。原则上不可轻扦，须待剥换化出端正金土星体方可用。",
    "defaultCam": {
      "yaw": -0.28,
      "pitch": 0.44,
      "dist": 21.5
    },
    "defaultPoint": [
      0,
      0.18
    ],
    "defaultBearing": 180,
    "defaultProfile": [
      -0.64,
      0.22,
      0.64,
      0.22
    ],
    "ridgeLines": [
      [
        [
          0,
          -0.32
        ],
        [
          -0.52,
          0.4
        ]
      ],
      [
        [
          0,
          -0.32
        ],
        [
          -0.16,
          0.5
        ]
      ],
      [
        [
          0,
          -0.32
        ],
        [
          0.24,
          0.48
        ]
      ],
      [
        [
          0,
          -0.32
        ],
        [
          0.56,
          0.32
        ]
      ]
    ],
    "xueDots": [],
    "waterLines": [],
    "markers": [
      {
        "x": 0,
        "y": -0.32,
        "label": "天罡星顶",
        "kind": "long"
      },
      {
        "x": 0.04,
        "y": 0.26,
        "label": "脚尖破碎(破军凶体)",
        "kind": "xiong"
      }
    ],
    "heightImg": "assets/terrain3d/dl_tiangang_h.png",
    "texImg": "assets/terrain3d/dl_tiangang_tex.webp"
  },
  {
    "id": "dl_guyao",
    "group": "天机九星",
    "book": "天机阴阳定穴法",
    "page": "p30",
    "name": "孤曜星（禄存鹤爪）",
    "cat": "天机九星",
    "sub": "头圆带方脚直出 · 一条条沟下来即是禄存",
    "lec": "C11",
    "src": "《天机阴阳定穴法》p30｜精讲 B15/C11",
    "spanM": 1000,
    "minH": 0.0,
    "maxH": 242.6,
    "teach": "孤曜对应禄存凶星，山头似土金而下脚僵直分叉如鹤爪、耙齿，坡面被直沟切割成破体。教材强调「沟在哪边哪边有害」，非化气剥换不可点穴。",
    "defaultCam": {
      "yaw": 0.24,
      "pitch": 0.44,
      "dist": 21.5
    },
    "defaultPoint": [
      0,
      0.2
    ],
    "defaultBearing": 180,
    "defaultProfile": [
      -0.58,
      0.24,
      0.58,
      0.24
    ],
    "ridgeLines": [
      [
        [
          0,
          -0.24
        ],
        [
          -0.44,
          0.46
        ]
      ],
      [
        [
          0,
          -0.24
        ],
        [
          0,
          0.54
        ]
      ],
      [
        [
          0,
          -0.24
        ],
        [
          0.44,
          0.46
        ]
      ]
    ],
    "xueDots": [],
    "waterLines": [],
    "markers": [
      {
        "x": 0,
        "y": -0.26,
        "label": "孤曜主顶",
        "kind": "long"
      },
      {
        "x": -0.22,
        "y": 0.26,
        "label": "直沟破体(禄存)",
        "kind": "xiong"
      },
      {
        "x": 0.22,
        "y": 0.26,
        "label": "鹤爪直脚(凶)",
        "kind": "xiong"
      }
    ],
    "heightImg": "assets/terrain3d/dl_guyao_h.png",
    "texImg": "assets/terrain3d/dl_guyao_tex.webp"
  },
  {
    "id": "dl_zaohuo",
    "group": "天机九星",
    "book": "天机阴阳定穴法",
    "page": "p31",
    "name": "燥火星（廉贞 · 挨金剪火）",
    "cat": "天机九星",
    "sub": "火尖焰烈难直葬 · 须寻脚下化金小泡",
    "lec": "C15",
    "src": "《天机阴阳定穴法》p31｜精讲 C11/C15",
    "spanM": 1000,
    "minH": 0.0,
    "maxH": 207.6,
    "teach": "燥火对应廉贞火星，体势尖利如火焰焰头，煞气重，绝不可直葬尖峰之上！必须「挨金剪火」——在火星脚下褪卸化出圆润小金泡处点穴，方能化煞为权出大贵。",
    "defaultCam": {
      "yaw": 0.45,
      "pitch": 0.34,
      "dist": 21.5
    },
    "defaultPoint": [
      0,
      0.28
    ],
    "defaultBearing": 180,
    "defaultProfile": [
      0,
      -0.55,
      0,
      0.68
    ],
    "ridgeLines": [
      [
        [
          -0.28,
          -0.44
        ],
        [
          0,
          -0.34
        ],
        [
          0.28,
          -0.42
        ]
      ],
      [
        [
          0,
          -0.34
        ],
        [
          0,
          0.28
        ]
      ]
    ],
    "xueDots": [
      {
        "x": 0,
        "y": 0.28,
        "r": 0.08
      }
    ],
    "waterLines": [],
    "markers": [
      {
        "x": 0,
        "y": -0.34,
        "label": "燥火尖峰(不可直葬)",
        "kind": "xiong"
      },
      {
        "x": 0,
        "y": 0.28,
        "label": "化金小泡(挨金剪火)",
        "kind": "xue"
      }
    ],
    "heightImg": "assets/terrain3d/dl_zaohuo_h.png",
    "texImg": "assets/terrain3d/dl_zaohuo_tex.webp"
  },
  {
    "id": "dl_saodang",
    "group": "天机九星",
    "book": "天机阴阳定穴法",
    "page": "p32",
    "name": "扫荡星（文曲水星）",
    "cat": "天机九星",
    "sub": "身形屈曲如波浪 · 水星不能自结需换金",
    "lec": "C11",
    "src": "《天机阴阳定穴法》p32｜精讲 C11/C18",
    "spanM": 1000,
    "minH": 0.0,
    "maxH": 121.2,
    "teach": "扫荡对应文曲水星，起伏屈曲如水波游蛇，多作行龙过脉之态。水星本身荡散不能自结，须在曲抱之处化出小金星开窝或泡突方能结穴。",
    "defaultCam": {
      "yaw": -0.22,
      "pitch": 0.5,
      "dist": 22.0
    },
    "defaultPoint": [
      0.02,
      0.22
    ],
    "defaultBearing": 180,
    "defaultProfile": [
      -0.72,
      0.0,
      0.72,
      0.0
    ],
    "ridgeLines": [
      [
        [
          -0.66,
          -0.16
        ],
        [
          -0.34,
          0.1
        ],
        [
          0.02,
          -0.14
        ],
        [
          0.36,
          0.12
        ],
        [
          0.68,
          -0.1
        ]
      ]
    ],
    "xueDots": [
      {
        "x": 0.02,
        "y": 0.22,
        "r": 0.08
      }
    ],
    "waterLines": [],
    "markers": [
      {
        "x": 0.02,
        "y": -0.14,
        "label": "扫荡曲脊(文曲)",
        "kind": "long"
      },
      {
        "x": 0.02,
        "y": 0.22,
        "label": "换金泡突结穴",
        "kind": "xue"
      }
    ],
    "heightImg": "assets/terrain3d/dl_saodang_h.png",
    "texImg": "assets/terrain3d/dl_saodang_tex.webp"
  },
  {
    "id": "dl_woxue",
    "group": "窝钳乳突",
    "book": "天机阴阳定穴法",
    "page": "p52",
    "name": "窝穴（阴来阳受）",
    "cat": "窝钳乳突",
    "sub": "四周环拢成圆窝 · 窝心微起太极泡",
    "lec": "C17",
    "src": "《天机阴阳定穴法》p52｜精讲 C17",
    "spanM": 1000,
    "minH": 0.0,
    "maxH": 203.4,
    "teach": "窝穴乃「阴来阳受」正格：高大厚重之山在前坡开出圆润怀抱窝（如燕巢、如旋螺），藏风聚气；真窝切忌成积水深坑，窝心必微微平整或起小泡。",
    "defaultCam": {
      "yaw": -0.24,
      "pitch": 0.46,
      "dist": 21.0
    },
    "defaultPoint": [
      0,
      0.08
    ],
    "defaultBearing": 180,
    "defaultProfile": [
      -0.52,
      0.08,
      0.52,
      0.08
    ],
    "ridgeLines": [
      [
        [
          -0.48,
          0.18
        ],
        [
          -0.28,
          -0.22
        ],
        [
          0,
          -0.34
        ],
        [
          0.28,
          -0.22
        ],
        [
          0.48,
          0.18
        ]
      ]
    ],
    "xueDots": [
      {
        "x": 0,
        "y": 0.08,
        "r": 0.11
      }
    ],
    "waterLines": [],
    "markers": [
      {
        "x": 0,
        "y": -0.34,
        "label": "玄武靠山",
        "kind": "long"
      },
      {
        "x": 0,
        "y": 0.08,
        "label": "圆窝穴心(阴来阳受)",
        "kind": "xue"
      },
      {
        "x": -0.48,
        "y": 0.18,
        "label": "左环砂",
        "kind": "sha"
      },
      {
        "x": 0.48,
        "y": 0.18,
        "label": "右环砂",
        "kind": "sha"
      }
    ],
    "heightImg": "assets/terrain3d/dl_woxue_h.png",
    "texImg": "assets/terrain3d/dl_woxue_tex.webp"
  },
  {
    "id": "dl_qianxue",
    "group": "窝钳乳突",
    "book": "天机阴阳定穴法",
    "page": "p54",
    "name": "钳穴（开脚叉钳）",
    "cat": "窝钳乳突",
    "sub": "左右两脚如剪钳伸出 · 穴点钳口虎口处",
    "lec": "C17",
    "src": "《天机阴阳定穴法》p54",
    "spanM": 1000,
    "minH": 0.0,
    "maxH": 222.3,
    "teach": "钳穴由穴星左右伸出两条长脚如铁钳、如钗股，中间成槽。点穴切忌退太深撞背、亦忌出太浅露风，须点在钳口虎口平缓微隆、藏风不直泄之处。",
    "defaultCam": {
      "yaw": 0.22,
      "pitch": 0.48,
      "dist": 21.5
    },
    "defaultPoint": [
      0,
      -0.06
    ],
    "defaultBearing": 180,
    "defaultProfile": [
      -0.54,
      -0.06,
      0.54,
      -0.06
    ],
    "ridgeLines": [
      [
        [
          -0.36,
          0.5
        ],
        [
          -0.42,
          0.06
        ],
        [
          0,
          -0.44
        ],
        [
          0.42,
          0.06
        ],
        [
          0.36,
          0.5
        ]
      ]
    ],
    "xueDots": [
      {
        "x": 0,
        "y": -0.06,
        "r": 0.09
      }
    ],
    "waterLines": [],
    "markers": [
      {
        "x": 0,
        "y": -0.44,
        "label": "钳顶主星",
        "kind": "long"
      },
      {
        "x": 0,
        "y": -0.06,
        "label": "钳口穴心",
        "kind": "xue"
      },
      {
        "x": -0.4,
        "y": 0.28,
        "label": "左钳脚",
        "kind": "sha"
      },
      {
        "x": 0.4,
        "y": 0.28,
        "label": "右钳脚",
        "kind": "sha"
      }
    ],
    "heightImg": "assets/terrain3d/dl_qianxue_h.png",
    "texImg": "assets/terrain3d/dl_qianxue_tex.webp"
  },
  {
    "id": "dl_ruxue",
    "group": "窝钳乳突",
    "book": "天机阴阳定穴法",
    "page": "p55",
    "name": "乳穴（垂乳生脉）",
    "cat": "窝钳乳突",
    "sub": "星体中垂嫩乳 · 左右龙虎贴身护乳",
    "lec": "C14",
    "src": "《天机阴阳定穴法》p55",
    "spanM": 1000,
    "minH": 0.0,
    "maxH": 276.9,
    "teach": "乳穴由高大玄武星正中柔缓垂下一条丰满嫩脉如垂乳，脉细嫩活泼而不僵硬。左右须有龙虎贴身包护，防风吹乳脉，穴点乳头微隆停聚之处。",
    "defaultCam": {
      "yaw": -0.46,
      "pitch": 0.44,
      "dist": 21.0
    },
    "defaultPoint": [
      0,
      0.22
    ],
    "defaultBearing": 180,
    "defaultProfile": [
      0,
      -0.56,
      0,
      0.62
    ],
    "ridgeLines": [
      [
        [
          0,
          -0.44
        ],
        [
          0,
          0.06
        ],
        [
          0,
          0.22
        ],
        [
          0,
          0.38
        ]
      ]
    ],
    "xueDots": [
      {
        "x": 0,
        "y": 0.22,
        "r": 0.08
      }
    ],
    "waterLines": [],
    "markers": [
      {
        "x": 0,
        "y": -0.44,
        "label": "玄武主星",
        "kind": "long"
      },
      {
        "x": 0,
        "y": 0.22,
        "label": "垂乳结穴",
        "kind": "xue"
      },
      {
        "x": -0.54,
        "y": 0.16,
        "label": "青龙护乳",
        "kind": "sha"
      },
      {
        "x": 0.54,
        "y": 0.16,
        "label": "白虎护乳",
        "kind": "sha"
      }
    ],
    "heightImg": "assets/terrain3d/dl_ruxue_h.png",
    "texImg": "assets/terrain3d/dl_ruxue_tex.webp"
  },
  {
    "id": "dl_tuxue",
    "group": "窝钳乳突",
    "book": "天机阴阳定穴法",
    "page": "p56",
    "name": "突穴（阳来阴受 · 圆泡）",
    "cat": "窝钳乳突",
    "sub": "平夷中隆起圆泡 · 如覆杯覆釜",
    "lec": "C17",
    "src": "《天机阴阳定穴法》p56",
    "spanM": 1000,
    "minH": 0.0,
    "maxH": 112.7,
    "teach": "突穴乃「阳来阴受」之典型：平缓开阔处脉气停聚，圆润隆起如覆杯、如龟背小泡，须有四周微砂环护藏风，切忌孤突无依受八风（成露胎）。",
    "defaultCam": {
      "yaw": 0.35,
      "pitch": 0.42,
      "dist": 20.5
    },
    "defaultPoint": [
      0,
      0.04
    ],
    "defaultBearing": 180,
    "defaultProfile": [
      -0.58,
      0.04,
      0.58,
      0.04
    ],
    "ridgeLines": [
      [
        [
          0,
          -0.52
        ],
        [
          0,
          0.04
        ]
      ]
    ],
    "xueDots": [
      {
        "x": 0,
        "y": 0.04,
        "r": 0.1
      }
    ],
    "waterLines": [],
    "markers": [
      {
        "x": 0,
        "y": -0.52,
        "label": "后方来脉",
        "kind": "long"
      },
      {
        "x": 0,
        "y": 0.04,
        "label": "圆泡突穴(阳来阴受)",
        "kind": "xue"
      }
    ],
    "heightImg": "assets/terrain3d/dl_tuxue_h.png",
    "texImg": "assets/terrain3d/dl_tuxue_tex.webp"
  },
  {
    "id": "dl_yudai",
    "group": "水局朝案",
    "book": "流星赶穴法卷",
    "page": "p116",
    "name": "金城玉带水（最贵水城）",
    "cat": "水局朝案",
    "sub": "弯水内抱如玉带围腰 · 停蓄有情",
    "lec": "E5",
    "src": "《流星赶穴法卷》p116｜精讲 E5",
    "spanM": 1200,
    "minH": 0.0,
    "maxH": 169.1,
    "teach": "五星水城中「金城玉带水」最贵：河流温柔弯抱穴前如玉带围腰，水流缓聚有情，主大富大贵。注意玉带对面即为反弓水，同河两岸吉凶迥异。",
    "defaultCam": {
      "yaw": 0.16,
      "pitch": 0.54,
      "dist": 22.0
    },
    "defaultPoint": [
      0,
      -0.06
    ],
    "defaultBearing": 180,
    "defaultProfile": [
      0,
      -0.62,
      0,
      0.72
    ],
    "ridgeLines": [
      [
        [
          -0.5,
          0.02
        ],
        [
          0,
          -0.52
        ],
        [
          0.5,
          0.02
        ]
      ]
    ],
    "xueDots": [
      {
        "x": 0,
        "y": -0.06,
        "r": 0.08
      }
    ],
    "waterLines": [
      [
        [
          -0.86,
          0.06
        ],
        [
          -0.56,
          0.24
        ],
        [
          -0.24,
          0.38
        ],
        [
          0.0,
          0.42
        ],
        [
          0.24,
          0.38
        ],
        [
          0.56,
          0.24
        ],
        [
          0.86,
          0.06
        ]
      ]
    ],
    "markers": [
      {
        "x": 0,
        "y": -0.52,
        "label": "玄武靠山",
        "kind": "long"
      },
      {
        "x": 0,
        "y": -0.06,
        "label": "玉带环抱吉穴",
        "kind": "xue"
      },
      {
        "x": 0,
        "y": 0.42,
        "label": "金城玉带水",
        "kind": "shui"
      },
      {
        "x": 0,
        "y": 0.72,
        "label": "前方案山",
        "kind": "sha"
      }
    ],
    "heightImg": "assets/terrain3d/dl_yudai_h.png",
    "texImg": "assets/terrain3d/dl_yudai_tex.webp"
  },
  {
    "id": "dl_fangong",
    "group": "水局朝案",
    "book": "流星赶穴法卷",
    "page": "p113",
    "name": "反弓水与割脚水（凶水）",
    "cat": "水局朝案",
    "sub": "河弯外凸紧逼冲刷穴脚 · 财来难守",
    "lec": "E7",
    "src": "《流星赶穴法卷》p113｜精讲 E7",
    "spanM": 1100,
    "minH": 0.0,
    "maxH": 134.8,
    "teach": "反弓水如硬弓反背射向穴宅，水流离心急冲，财来得快却守不住、易耗于意外灾伤；若反弓紧贴山脚冲刷不停，则兼犯「割脚水」，主家道渐败。",
    "defaultCam": {
      "yaw": -0.18,
      "pitch": 0.52,
      "dist": 21.5
    },
    "defaultPoint": [
      0,
      -0.12
    ],
    "defaultBearing": 180,
    "defaultProfile": [
      0,
      -0.56,
      0,
      0.56
    ],
    "ridgeLines": [],
    "xueDots": [
      {
        "x": 0,
        "y": -0.12,
        "r": 0.08
      }
    ],
    "waterLines": [
      [
        [
          -0.86,
          0.52
        ],
        [
          -0.52,
          0.28
        ],
        [
          -0.2,
          0.12
        ],
        [
          0.0,
          0.08
        ],
        [
          0.2,
          0.12
        ],
        [
          0.52,
          0.28
        ],
        [
          0.86,
          0.52
        ]
      ]
    ],
    "markers": [
      {
        "x": 0,
        "y": -0.12,
        "label": "受冲反弓穴(凶)",
        "kind": "xiong"
      },
      {
        "x": 0,
        "y": 0.08,
        "label": "反弓割脚水",
        "kind": "shui"
      }
    ],
    "heightImg": "assets/terrain3d/dl_fangong_h.png",
    "texImg": "assets/terrain3d/dl_fangong_tex.webp"
  },
  {
    "id": "dl_shuikou",
    "group": "水局朝案",
    "book": "流星赶穴法卷",
    "page": "p99",
    "name": "天门开 · 地户闭（水口交锁）",
    "cat": "水局朝案",
    "sub": "来水天门宽阔 · 去水地户狮象交锁",
    "lec": "D7",
    "src": "《流星赶穴法卷》p99–100｜精讲 D7/E4",
    "spanM": 1600,
    "minH": 0.0,
    "maxH": 180.0,
    "teach": "「入山观水口，登穴看明堂。天门要开，地户要闭。」上游来水口宜宽敞舒展，下游出水口须有狮象、龟蛇两山犬牙交错重重关锁（八国城门锁正气），水口不锁则气散无地。",
    "defaultCam": {
      "yaw": -0.42,
      "pitch": 0.58,
      "dist": 23.0
    },
    "defaultPoint": [
      -0.18,
      -0.16
    ],
    "defaultBearing": 135,
    "defaultProfile": [
      -0.48,
      -0.48,
      0.62,
      0.62
    ],
    "ridgeLines": [
      [
        [
          -0.6,
          -0.18
        ],
        [
          -0.5,
          0.32
        ],
        [
          0.2,
          0.52
        ]
      ],
      [
        [
          -0.18,
          -0.6
        ],
        [
          0.32,
          -0.46
        ],
        [
          0.56,
          0.24
        ]
      ]
    ],
    "xueDots": [
      {
        "x": -0.18,
        "y": -0.16,
        "r": 0.08
      }
    ],
    "waterLines": [
      [
        [
          -0.82,
          -0.58
        ],
        [
          -0.32,
          -0.08
        ],
        [
          0.04,
          0.12
        ],
        [
          0.36,
          0.34
        ],
        [
          0.42,
          0.52
        ],
        [
          0.78,
          0.82
        ]
      ]
    ],
    "markers": [
      {
        "x": -0.18,
        "y": -0.16,
        "label": "堂局真穴",
        "kind": "xue"
      },
      {
        "x": -0.56,
        "y": -0.34,
        "label": "天门开(来水阔)",
        "kind": "shui"
      },
      {
        "x": 0.2,
        "y": 0.52,
        "label": "左锁水口(狮山)",
        "kind": "sha"
      },
      {
        "x": 0.56,
        "y": 0.24,
        "label": "右锁水口(象山)",
        "kind": "sha"
      },
      {
        "x": 0.58,
        "y": 0.64,
        "label": "地户闭(交锁水口)",
        "kind": "shui"
      }
    ],
    "heightImg": "assets/terrain3d/dl_shuikou_h.png",
    "texImg": "assets/terrain3d/dl_shuikou_tex.webp"
  },
  {
    "id": "dl_jiaojian",
    "group": "水局朝案",
    "book": "流星赶穴法卷",
    "page": "p113",
    "name": "交剑水与卷帘水",
    "cat": "水局朝案",
    "sub": "明堂前两水斜交如剪 · 或阶梯直泻倾流",
    "lec": "E7",
    "src": "《流星赶穴法卷》p113｜精讲 E7",
    "spanM": 1200,
    "minH": 0.0,
    "maxH": 253.6,
    "teach": "左右两股急水在穴前斜插相交如剪刀、双剑，称「交剑水」，主官非口舌、伤灾破财；若穴前山坡层层下泻而无逆案兜收，水直倾而去，称「卷帘水」，主退财无留。",
    "defaultCam": {
      "yaw": 0.12,
      "pitch": 0.54,
      "dist": 22.0
    },
    "defaultPoint": [
      0,
      -0.04
    ],
    "defaultBearing": 180,
    "defaultProfile": [
      0,
      -0.56,
      0,
      0.72
    ],
    "ridgeLines": [],
    "xueDots": [
      {
        "x": 0,
        "y": -0.04,
        "r": 0.08
      }
    ],
    "waterLines": [
      [
        [
          -0.68,
          -0.12
        ],
        [
          -0.28,
          0.18
        ],
        [
          0.0,
          0.44
        ],
        [
          0.42,
          0.82
        ]
      ],
      [
        [
          0.68,
          -0.12
        ],
        [
          0.28,
          0.18
        ],
        [
          0.0,
          0.44
        ],
        [
          -0.42,
          0.82
        ]
      ]
    ],
    "markers": [
      {
        "x": 0,
        "y": -0.04,
        "label": "穴前受剪(凶)",
        "kind": "xiong"
      },
      {
        "x": 0,
        "y": 0.44,
        "label": "两水交剑口",
        "kind": "shui"
      }
    ],
    "heightImg": "assets/terrain3d/dl_jiaojian_h.png",
    "texImg": "assets/terrain3d/dl_jiaojian_tex.webp"
  },
  {
    "id": "dl_chaoan",
    "group": "水局朝案",
    "book": "流星赶穴法卷",
    "page": "p121",
    "name": "标准四象 · 明堂朝案吉格",
    "cat": "水局朝案",
    "sub": "玄武垂头 · 龙虎环抱 · 近案过膝不过眉 · 远朝特秀",
    "lec": "C5",
    "src": "《流星赶穴法卷》p118–125｜精讲 C5/D2",
    "spanM": 1500,
    "minH": 0.0,
    "maxH": 183.6,
    "teach": "标准大吉堂局：后有玄武靠山，左青龙右白虎对称环抱，前有平整聚水明堂，近处横一秀雅案山（尺度「高不过眉、低不过膝」），案外更有高大特朝峰俯首拜服。",
    "defaultCam": {
      "yaw": -0.32,
      "pitch": 0.48,
      "dist": 22.5
    },
    "defaultPoint": [
      0,
      -0.12
    ],
    "defaultBearing": 180,
    "defaultProfile": [
      0,
      -0.68,
      0,
      0.84
    ],
    "ridgeLines": [
      [
        [
          -0.42,
          0.34
        ],
        [
          -0.54,
          0.02
        ],
        [
          0,
          -0.62
        ],
        [
          0.54,
          0.02
        ],
        [
          0.42,
          0.34
        ]
      ]
    ],
    "xueDots": [
      {
        "x": 0,
        "y": -0.12,
        "r": 0.08
      }
    ],
    "waterLines": [
      [
        [
          -0.82,
          0.28
        ],
        [
          -0.28,
          0.24
        ],
        [
          0.28,
          0.26
        ],
        [
          0.82,
          0.32
        ]
      ]
    ],
    "markers": [
      {
        "x": 0,
        "y": -0.62,
        "label": "玄武靠山",
        "kind": "long"
      },
      {
        "x": 0,
        "y": -0.12,
        "label": "正结穴位",
        "kind": "xue"
      },
      {
        "x": -0.52,
        "y": 0.04,
        "label": "左青龙",
        "kind": "sha"
      },
      {
        "x": 0.52,
        "y": 0.04,
        "label": "右白虎",
        "kind": "sha"
      },
      {
        "x": 0,
        "y": 0.46,
        "label": "近案山",
        "kind": "sha"
      },
      {
        "x": 0,
        "y": 0.82,
        "label": "远朝贵峰",
        "kind": "sha"
      }
    ],
    "heightImg": "assets/terrain3d/dl_chaoan_h.png",
    "texImg": "assets/terrain3d/dl_chaoan_tex.webp"
  },
  {
    "id": "dl_mianti",
    "group": "凶穴三势",
    "book": "天机阴阳定穴法",
    "page": "p12",
    "name": "眠体星峰 · 地穴",
    "cat": "凶穴三势",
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
      0,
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
        "x": 0,
        "y": 0.02,
        "r": 0.09
      }
    ],
    "waterLines": [],
    "markers": [
      {
        "x": 0,
        "y": 0.02,
        "label": "地穴(四应皆低)",
        "kind": "xue"
      },
      {
        "x": 0,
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
    "group": "凶穴三势",
    "book": "天机阴阳定穴法",
    "page": "p45",
    "name": "白虎入堂（凶局对照）",
    "cat": "凶穴三势",
    "sub": "白虎高昂横穿明堂 · 配合来去水辨吉凶",
    "lec": "C19",
    "src": "《天机阴阳定穴法》p45｜精讲 C19",
    "spanM": 1100,
    "minH": 0.0,
    "maxH": 213.7,
    "teach": "书云：「白虎入明堂，儿孙主少亡。盖虎山高昂，谓之啣尸；又入明堂，谓之拭泪，俱大凶。若水倒右，白虎宜强，不以此拘。」",
    "defaultCam": {
      "yaw": 0.06,
      "pitch": 0.62,
      "dist": 22.0
    },
    "defaultPoint": [
      0,
      -0.06
    ],
    "defaultBearing": 180,
    "defaultProfile": [
      0,
      -0.58,
      0,
      0.68
    ],
    "ridgeLines": [
      [
        [
          0,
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
          0,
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
        "x": 0,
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
    "group": "凶穴三势",
    "book": "天机阴阳定穴法",
    "page": "p45",
    "name": "仰瓦绝（凶穴）",
    "cat": "凶穴三势",
    "sub": "两肩高起中间仰凹 · 气散不融结",
    "lec": "C19",
    "src": "《天机阴阳定穴法》p45｜精讲 C19",
    "spanM": 1000,
    "minH": 0.0,
    "maxH": 288.1,
    "teach": "《雪心赋》云：「穴后须防仰瓦。」盖后宫仰瓦如一片仰放的瓦槽，雨水直泻、生气不融结，何得有地？切一下横剖面可一眼看清中间深陷的凹槽。",
    "defaultCam": {
      "yaw": -0.14,
      "pitch": 0.36,
      "dist": 20.5
    },
    "defaultPoint": [
      0,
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
          0,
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
        "x": 0,
        "y": -0.26,
        "label": "穴星凹顶",
        "kind": "long"
      },
      {
        "x": 0,
        "y": 0.26,
        "label": "仰瓦绝(深凹泄气)",
        "kind": "xiong"
      }
    ],
    "heightImg": "assets/terrain3d/dl_yangwa_h.png",
    "texImg": "assets/terrain3d/dl_yangwa_tex.webp"
  },
  {
    "id": "dl_aofeng",
    "group": "凶穴三势",
    "book": "天机阴阳定穴法",
    "page": "p46",
    "name": "吹胎 · 凹风绝穴",
    "cat": "凶穴三势",
    "sub": "三面环抱唯缺一肩 · 凹风直灌最凶",
    "lec": "A3",
    "src": "《天机阴阳定穴法》p46｜精讲 A3/C19",
    "spanM": 1000,
    "minH": 0.0,
    "maxH": 199.0,
    "teach": "看似三面环抱的好堂局，唯独右肩山脊深陷出一道垭口缺口（浅为天白、深为凹风），风如刀箭直灌穴心，称「吹胎」。经云「凹风最可怕」，须填补或避开。",
    "defaultCam": {
      "yaw": 0.34,
      "pitch": 0.48,
      "dist": 21.5
    },
    "defaultPoint": [
      0,
      0.08
    ],
    "defaultBearing": 180,
    "defaultProfile": [
      0,
      0.08,
      0.72,
      -0.32
    ],
    "ridgeLines": [
      [
        [
          -0.36,
          0.44
        ],
        [
          -0.5,
          0.06
        ],
        [
          0,
          -0.46
        ]
      ],
      [
        [
          0.48,
          0.08
        ],
        [
          0.36,
          0.44
        ]
      ]
    ],
    "xueDots": [
      {
        "x": 0,
        "y": 0.08,
        "r": 0.08
      }
    ],
    "waterLines": [],
    "markers": [
      {
        "x": 0,
        "y": 0.08,
        "label": "受风穴位(吹胎)",
        "kind": "xiong"
      },
      {
        "x": 0.42,
        "y": -0.18,
        "label": "深陷凹风缺口!",
        "kind": "xiong"
      },
      {
        "x": -0.48,
        "y": 0.06,
        "label": "完整青龙砂",
        "kind": "sha"
      }
    ],
    "heightImg": "assets/terrain3d/dl_aofeng_h.png",
    "texImg": "assets/terrain3d/dl_aofeng_tex.webp"
  },
  {
    "id": "dl_fanbei",
    "group": "凶穴三势",
    "book": "天机阴阳定穴法",
    "page": "p47",
    "name": "龙虎反背与吐穴",
    "cat": "凶穴三势",
    "sub": "两砂向外反飞不抱 · 穴脉孤吐风吹",
    "lec": "C19",
    "src": "《天机阴阳定穴法》p47｜精讲 C19/D3",
    "spanM": 1000,
    "minH": 0.0,
    "maxH": 254.3,
    "teach": "左右龙虎砂非但不向内环抱穴场，反而像张开双翼向外反飞背离（反背无情）；中间穴脉又孤零零向前吐出太长（吐穴），毫无遮挡藏风，主丁财两败、子孙离乡。",
    "defaultCam": {
      "yaw": -0.18,
      "pitch": 0.52,
      "dist": 22.0
    },
    "defaultPoint": [
      0,
      0.34
    ],
    "defaultBearing": 180,
    "defaultProfile": [
      -0.68,
      0.0,
      0.68,
      0.0
    ],
    "ridgeLines": [
      [
        [
          -0.7,
          -0.28
        ],
        [
          -0.44,
          -0.16
        ],
        [
          0,
          -0.46
        ],
        [
          0.44,
          -0.16
        ],
        [
          0.7,
          -0.28
        ]
      ],
      [
        [
          0,
          -0.46
        ],
        [
          0,
          0.44
        ]
      ]
    ],
    "xueDots": [
      {
        "x": 0,
        "y": 0.34,
        "r": 0.07
      }
    ],
    "waterLines": [],
    "markers": [
      {
        "x": -0.58,
        "y": -0.22,
        "label": "青龙反背外飞",
        "kind": "xiong"
      },
      {
        "x": 0.58,
        "y": -0.22,
        "label": "白虎反背外飞",
        "kind": "xiong"
      },
      {
        "x": 0,
        "y": 0.34,
        "label": "孤脉吐穴(受风)",
        "kind": "xiong"
      }
    ],
    "heightImg": "assets/terrain3d/dl_fanbei_h.png",
    "texImg": "assets/terrain3d/dl_fanbei_tex.webp"
  }
];
if (typeof module !== 'undefined') module.exports = { TERRAIN3D };
