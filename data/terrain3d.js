// 观山写实 3D 地形数据（A100 FLUX 航拍实景贴图 + 水力侵蚀高程）
const TERRAIN3D = [
  {
    "id": "guoxia",
    "name": "蜂腰鹤膝过峡",
    "cat": "龙 · 寻龙过峡",
    "sub": "父母山 → 束气过峡(护峡砂) → 起星结穴",
    "lec": "B6",
    "src": "初级 p19–24（过峡与格龙）",
    "spanM": 1200,
    "waterLevel": 16,
    "minH": 4.0,
    "maxH": 390.2,
    "teach": "过峡是龙脉「束气—吐气—起星」的咽喉：束得越细紧，前面吐起星体越大、龙力越足。看过峡三要素：①两边有迎送护卫砂；②成蜂腰鹤膝；③格龙必须站在过峡最低点往父母山方向测，不可站穴位瞄山顶。",
    "rivers": [
      [
        [
          -0.92,
          -0.36
        ],
        [
          -0.55,
          -0.22
        ],
        [
          -0.26,
          -0.02
        ],
        [
          -0.34,
          0.44
        ],
        [
          -0.04,
          0.62
        ],
        [
          0.38,
          0.92
        ]
      ],
      [
        [
          0.92,
          -0.32
        ],
        [
          0.52,
          -0.18
        ],
        [
          0.27,
          0.02
        ],
        [
          0.34,
          0.46
        ],
        [
          0.02,
          0.62
        ]
      ]
    ],
    "defaultPoint": [
      0.0,
      -0.18
    ],
    "defaultBearing": 180,
    "defaultProfile": [
      0.0,
      -0.78,
      0.0,
      0.72
    ],
    "markers": [
      {
        "x": 0.0,
        "y": -0.66,
        "label": "父母山",
        "kind": "long"
      },
      {
        "x": 0.0,
        "y": -0.18,
        "label": "过峡最低点(格龙处)",
        "kind": "guoxia"
      },
      {
        "x": -0.4,
        "y": -0.2,
        "label": "左护峡砂",
        "kind": "sha"
      },
      {
        "x": 0.4,
        "y": -0.18,
        "label": "右护峡砂",
        "kind": "sha"
      },
      {
        "x": 0.0,
        "y": 0.24,
        "label": "穴星起星",
        "kind": "xue"
      },
      {
        "x": 0.0,
        "y": 0.8,
        "label": "前方案山",
        "kind": "sha"
      }
    ],
    "heightImg": "assets/terrain3d/guoxia_h.png",
    "texImg": "assets/terrain3d/guoxia_tex.webp"
  },
  {
    "id": "jinxing_wo",
    "name": "金星开窝 · 窝中起泡",
    "cat": "穴 · 点穴总纲",
    "sub": "饱满金星靠山 · 怀抱开窝 · 穴心微凸起泡",
    "lec": "C17",
    "src": "中级 p31–33（金星开窝与挂角）",
    "spanM": 900,
    "waterLevel": 15,
    "minH": 4.0,
    "maxH": 276.6,
    "teach": "「不管金木水火土，最后都要化成金星；金星开窝、窝中起泡才有地。」注意切横剖面看穴心：两边微拢成怀抱窝，最中心却微微隆起一个小泡（突脉），左右青龙白虎温柔环抱、明堂玉带水绕过，这才是真生气凝聚。",
    "rivers": [
      [
        [
          -0.92,
          0.54
        ],
        [
          -0.45,
          0.44
        ],
        [
          0.0,
          0.46
        ],
        [
          0.45,
          0.44
        ],
        [
          0.92,
          0.56
        ]
      ]
    ],
    "defaultPoint": [
      0.0,
      0.02
    ],
    "defaultBearing": 180,
    "defaultProfile": [
      -0.48,
      0.02,
      0.48,
      0.02
    ],
    "markers": [
      {
        "x": 0.0,
        "y": -0.46,
        "label": "大金星主峰",
        "kind": "long"
      },
      {
        "x": 0.0,
        "y": 0.02,
        "label": "窝中起泡(真穴)",
        "kind": "xue"
      },
      {
        "x": -0.5,
        "y": 0.14,
        "label": "青龙环抱",
        "kind": "sha"
      },
      {
        "x": 0.5,
        "y": 0.14,
        "label": "白虎环抱",
        "kind": "sha"
      },
      {
        "x": 0.0,
        "y": 0.46,
        "label": "明堂玉带水",
        "kind": "shui"
      },
      {
        "x": 0.0,
        "y": 0.78,
        "label": "近案山",
        "kind": "sha"
      }
    ],
    "heightImg": "assets/terrain3d/jinxing_wo_h.png",
    "texImg": "assets/terrain3d/jinxing_wo_tex.webp"
  },
  {
    "id": "yangwa_tuxing",
    "name": "仰瓦凶穴 vs 土星落脉",
    "cat": "穴 · 真假正反对比",
    "sub": "左为凹沟仰瓦(凶) · 右为凸脊落脉(吉)",
    "lec": "C19",
    "src": "中级 p53（仰瓦窝煞与土星结穴）",
    "spanM": 1000,
    "waterLevel": 16,
    "minH": 4.0,
    "maxH": 320.5,
    "teach": "新手最容易把「仰瓦/窝煞」误认成开窝！看剖面一眼分真假：左山中间是一条顺坡下泻的深凹沟（仰瓦，下雨顺沟冲刷，主凶）；右山土星方平、前坡正中微微鼓出一条落脉（吉），两侧微低分水。",
    "rivers": [
      [
        [
          -0.44,
          -0.34
        ],
        [
          -0.44,
          0.12
        ],
        [
          -0.44,
          0.68
        ]
      ],
      [
        [
          -0.95,
          0.7
        ],
        [
          0.0,
          0.66
        ],
        [
          0.95,
          0.7
        ]
      ]
    ],
    "defaultPoint": [
      0.44,
      0.12
    ],
    "defaultBearing": 180,
    "defaultProfile": [
      -0.78,
      0.12,
      0.78,
      0.12
    ],
    "markers": [
      {
        "x": -0.44,
        "y": 0.12,
        "label": "仰瓦凶穴(中间凹沟)",
        "kind": "xiong"
      },
      {
        "x": 0.44,
        "y": 0.12,
        "label": "土星落脉(中间凸脉)",
        "kind": "xue"
      }
    ],
    "heightImg": "assets/terrain3d/yangwa_tuxing_h.png",
    "texImg": "assets/terrain3d/yangwa_tuxing_tex.webp"
  }
];
if (typeof module !== 'undefined') module.exports = { TERRAIN3D };
