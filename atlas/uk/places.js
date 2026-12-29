const PLACES = [
  {
    "id": 1,
    "en": "Weston-super-Mare",
    "zh": "滨海韦斯顿",
    "region": "E",
    "type": 0,
    "point": [
      51.35,
      -2.98
    ],
    "tags": [
      "sea"
    ]
  },
  {
    "id": 2,
    "en": "Bath",
    "zh": "巴斯",
    "region": "E",
    "type": 2,
    "point": [
      51.38,
      -2.36
    ],
    "tags": []
  },
  {
    "id": 3,
    "en": "Wells",
    "zh": "韦尔斯",
    "region": "E",
    "type": 2,
    "point": [
      51.21,
      -2.65
    ],
    "tags": []
  },
  {
    "id": 4,
    "en": "Newcastle upon Tyne",
    "zh": "纽卡斯尔",
    "region": "E",
    "type": 2,
    "point": [
      54.97,
      -1.61
    ],
    "tags": []
  },
  {
    "id": 5,
    "en": "Saltburn-by-the-Sea",
    "zh": "海滨索尔特本",
    "region": "E",
    "type": 0,
    "point": [
      54.58,
      -0.97
    ],
    "tags": [
      "sea"
    ]
  },
  {
    "id": 6,
    "en": "Durham",
    "zh": "杜伦",
    "region": "E",
    "type": 2,
    "point": [
      54.78,
      -1.58
    ],
    "tags": []
  },
  {
    "id": 7,
    "en": "Tynemouth",
    "zh": "泰恩茅斯",
    "region": "E",
    "type": 0,
    "point": [
      55.02,
      -1.42
    ],
    "tags": [
      "sea"
    ]
  },
  {
    "id": 8,
    "en": "Cardiff",
    "zh": "卡迪夫",
    "region": "W",
    "type": 2,
    "point": [
      51.48,
      -3.18
    ],
    "tags": []
  },
  {
    "id": 9,
    "en": "London",
    "zh": "伦敦",
    "region": "E",
    "type": 2,
    "point": [
      51.51,
      -0.12
    ],
    "tags": []
  },
  {
    "id": 10,
    "en": "Portishead",
    "zh": "波蒂斯黑德",
    "region": "E",
    "type": 0,
    "point": [
      51.48,
      -2.77
    ],
    "tags": [
      "sea"
    ]
  },
  {
    "id": 11,
    "en": "Belfast",
    "zh": "贝尔法斯特",
    "region": "N",
    "type": 2,
    "point": [
      54.6,
      -5.93
    ],
    "tags": []
  },
  {
    "id": 12,
    "en": "Carrick-a-Rede",
    "zh": "卡里克索桥",
    "region": "N",
    "type": 0,
    "point": [
      55.24,
      -6.33
    ],
    "tags": [
      "sea"
    ]
  },
  {
    "id": 13,
    "en": "The Dark Hedges",
    "zh": "黑暗树篱",
    "region": "N",
    "type": 4,
    "point": [
      55.13,
      -6.38
    ],
    "tags": []
  },
  {
    "id": 14,
    "en": "Old Bushmills Distillery",
    "zh": "布什米尔斯老酒厂",
    "region": "N",
    "type": 7,
    "point": [
      55.2,
      -6.52
    ],
    "tags": []
  },
  {
    "id": 15,
    "en": "Giant’s Causeway",
    "zh": "巨人之路",
    "region": "N",
    "type": 0,
    "point": [
      55.24,
      -6.51
    ],
    "tags": [
      "sea"
    ]
  },
  {
    "id": 16,
    "en": "Dunluce Castle",
    "zh": "邓卢斯城堡",
    "region": "N",
    "type": 5,
    "point": [
      55.21,
      -6.58
    ],
    "tags": [
      "sea"
    ]
  },
  {
    "id": 17,
    "en": "Liverpool",
    "zh": "利物浦",
    "region": "E",
    "type": 2,
    "point": [
      53.41,
      -2.99
    ],
    "tags": []
  },
  {
    "id": 18,
    "en": "Southampton",
    "zh": "南安普敦",
    "region": "E",
    "type": 2,
    "point": [
      50.91,
      -1.4
    ],
    "tags": [
      "sea"
    ]
  },
  {
    "id": 19,
    "en": "Lake District",
    "zh": "湖区",
    "region": "E",
    "type": 4,
    "point": [
      54.55,
      -3.13
    ],
    "tags": [
      "walk"
    ]
  },
  {
    "id": 20,
    "en": "Chew Valley",
    "zh": "丘谷",
    "region": "E",
    "type": 4,
    "point": [
      51.33,
      -2.62
    ],
    "tags": []
  },
  {
    "id": 21,
    "en": "Cefn Eglwysilan",
    "zh": "埃格卢西兰山脊",
    "region": "W",
    "type": 1,
    "point": [
      51.61,
      -3.27
    ],
    "tags": [
      "walk"
    ]
  },
  {
    "id": 22,
    "en": "Cheddar Gorge",
    "zh": "切达峡谷",
    "region": "E",
    "type": 4,
    "point": [
      51.28,
      -2.76
    ],
    "tags": []
  },
  {
    "id": 23,
    "en": "Kewstoke",
    "zh": "基尤斯托克",
    "region": "E",
    "type": 3,
    "point": [
      51.37,
      -2.96
    ],
    "tags": [
      "sea"
    ]
  },
  {
    "id": 24,
    "en": "Cardiff Bay",
    "zh": "卡迪夫湾",
    "region": "W",
    "type": 0,
    "point": [
      51.46,
      -3.16
    ],
    "tags": [
      "sea"
    ]
  },
  {
    "id": 25,
    "en": "Twyn Brynbychan",
    "zh": "布林比汉山",
    "region": "W",
    "type": 1,
    "point": [
      51.69,
      -3.38
    ],
    "tags": [
      "walk"
    ]
  },
  {
    "id": 26,
    "en": "Snowdon",
    "zh": "斯诺登山",
    "region": "W",
    "type": 1,
    "point": [
      53.07,
      -4.08
    ],
    "tags": [
      "walk"
    ]
  },
  {
    "id": 27,
    "en": "Conwy",
    "zh": "康威",
    "region": "W",
    "type": 3,
    "point": [
      53.28,
      -3.83
    ],
    "tags": [
      "sea"
    ]
  },
  {
    "id": 28,
    "en": "Painswick → Stonehouse",
    "zh": "佩恩斯威克至斯通豪斯",
    "region": "E",
    "type": 6,
    "point": [
      51.79,
      -2.2
    ],
    "tags": [
      "walk",
      "cotswolds"
    ]
  },
  {
    "id": 29,
    "en": "Chipping Campden",
    "zh": "奇平卡姆登",
    "region": "E",
    "type": 3,
    "point": [
      52.05,
      -1.78
    ],
    "tags": [
      "walk",
      "cotswolds"
    ]
  },
  {
    "id": 30,
    "en": "Broadway",
    "zh": "百老汇村",
    "region": "E",
    "type": 3,
    "point": [
      52.04,
      -1.86
    ],
    "tags": [
      "walk",
      "cotswolds"
    ]
  },
  {
    "id": 31,
    "en": "Minehead",
    "zh": "迈恩黑德",
    "region": "E",
    "type": 0,
    "point": [
      51.21,
      -3.48
    ],
    "tags": [
      "sea"
    ]
  },
  {
    "id": 32,
    "en": "Exmoor",
    "zh": "埃克斯穆尔",
    "region": "E",
    "type": 6,
    "point": [
      51.22,
      -3.71
    ],
    "tags": [
      "sea",
      "walk"
    ]
  },
  {
    "id": 33,
    "en": "Manorbier",
    "zh": "马诺比尔",
    "region": "W",
    "type": 3,
    "point": [
      51.65,
      -4.8
    ],
    "tags": [
      "sea",
      "walk"
    ]
  },
  {
    "id": 34,
    "en": "Tenby",
    "zh": "滕比",
    "region": "W",
    "type": 0,
    "point": [
      51.67,
      -4.7
    ],
    "tags": [
      "sea",
      "walk"
    ]
  },
  {
    "id": 35,
    "en": "Ilfracombe",
    "zh": "伊尔弗勒科姆",
    "region": "E",
    "type": 0,
    "point": [
      51.21,
      -4.12
    ],
    "tags": [
      "sea"
    ]
  },
  {
    "id": 36,
    "en": "Woolacombe",
    "zh": "伍拉科姆",
    "region": "E",
    "type": 0,
    "point": [
      51.17,
      -4.21
    ],
    "tags": [
      "sea"
    ]
  },
  {
    "id": 37,
    "en": "Glastonbury Tor",
    "zh": "格拉斯顿伯里山",
    "region": "E",
    "type": 5,
    "point": [
      51.14,
      -2.7
    ],
    "tags": [
      "walk"
    ]
  },
  {
    "id": 38,
    "en": "Upton Cheyney → Bitton → River Avon",
    "zh": "比顿与埃文河步道",
    "region": "E",
    "type": 6,
    "point": [
      51.43,
      -2.46
    ],
    "tags": [
      "walk",
      "cotswolds"
    ]
  },
  {
    "id": 39,
    "en": "Aberdare and Dare Valley Circular",
    "zh": "阿伯代尔与戴尔谷环线",
    "region": "W",
    "type": 6,
    "point": [
      51.71,
      -3.47
    ],
    "tags": [
      "walk"
    ]
  },
  {
    "id": 40,
    "en": "Sugar Loaf",
    "zh": "糖面包山",
    "region": "W",
    "type": 1,
    "point": [
      51.86,
      -3.06
    ],
    "tags": [
      "walk"
    ]
  },
  {
    "id": 41,
    "en": "Glasgow",
    "zh": "格拉斯哥",
    "region": "S",
    "type": 2,
    "point": [
      55.86,
      -4.25
    ],
    "tags": []
  },
  {
    "id": 42,
    "en": "Glencoe",
    "zh": "格伦科峡谷",
    "region": "S",
    "type": 1,
    "point": [
      56.67,
      -5.02
    ],
    "tags": [
      "walk"
    ]
  },
  {
    "id": 43,
    "en": "Edinburgh",
    "zh": "爱丁堡",
    "region": "S",
    "type": 2,
    "point": [
      55.95,
      -3.19
    ],
    "tags": []
  },
  {
    "id": 44,
    "en": "Manchester",
    "zh": "曼彻斯特",
    "region": "E",
    "type": 2,
    "point": [
      53.48,
      -2.24
    ],
    "tags": []
  },
  {
    "id": 45,
    "en": "Weymouth",
    "zh": "韦茅斯",
    "region": "E",
    "type": 0,
    "point": [
      50.61,
      -2.45
    ],
    "tags": [
      "sea"
    ]
  },
  {
    "id": 46,
    "en": "Isle of Portland",
    "zh": "波特兰岛",
    "region": "E",
    "type": 0,
    "point": [
      50.55,
      -2.44
    ],
    "tags": [
      "sea"
    ]
  },
  {
    "id": 47,
    "en": "Craig Cerrig-gleisiad",
    "zh": "克雷格冰斗",
    "region": "W",
    "type": 4,
    "point": [
      51.87,
      -3.56
    ],
    "tags": [
      "walk"
    ]
  },
  {
    "id": 48,
    "en": "Bourton-on-the-Water",
    "zh": "水上伯顿",
    "region": "E",
    "type": 3,
    "point": [
      51.89,
      -1.76
    ],
    "tags": [
      "cotswolds"
    ]
  },
  {
    "id": 49,
    "en": "Hawkstone Brewery",
    "zh": "霍克斯通啤酒厂",
    "region": "E",
    "type": 7,
    "point": [
      51.91,
      -1.76
    ],
    "tags": [
      "cotswolds"
    ]
  },
  {
    "id": 50,
    "en": "Birmingham",
    "zh": "伯明翰",
    "region": "E",
    "type": 2,
    "point": [
      52.48,
      -1.9
    ],
    "tags": []
  }
];
