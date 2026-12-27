/** Authored, metre-based plans for the eleven supplied sample floors. No random layout. */
export const SAMPLE_IDS = new Set(['A-01', 'B-02', 'C-05']);
export const SAMPLE_PLANS = {
    "A-01|1F": {
        "floor": "1F",
        "baseY": 0,
        "height": 3.8,
        "note": "A-01 固定户型 · 图纸第3页 · 共用建筑局部坐标",
        "fixed": true,
        "units": [
            {
                "id": "whole",
                "name": "整栋",
                "rooms": [
                    {
                        "name": "走廊",
                        "kind": "hall",
                        "x": 0.0,
                        "z": 0.0,
                        "w": 17.3,
                        "d": 1.5
                    },
                    {
                        "name": "客厅",
                        "kind": "living",
                        "x": -5.625,
                        "z": 2.775,
                        "w": 6.05,
                        "d": 4.05
                    },
                    {
                        "name": "玄关",
                        "kind": "hall",
                        "x": -5.625,
                        "z": 5.725,
                        "w": 6.05,
                        "d": 1.85
                    },
                    {
                        "name": "餐厅",
                        "kind": "dining",
                        "x": -0.7,
                        "z": 3.7,
                        "w": 3.8,
                        "d": 5.9
                    },
                    {
                        "name": "厨房",
                        "kind": "kitchen",
                        "x": 4.925,
                        "z": 3.7,
                        "w": 7.45,
                        "d": 5.9
                    },
                    {
                        "name": "客房",
                        "kind": "bedroom",
                        "x": -4.575,
                        "z": -3.7,
                        "w": 8.15,
                        "d": 5.9
                    },
                    {
                        "name": "车库",
                        "kind": "garage",
                        "x": 1.35,
                        "z": -3.7,
                        "w": 3.7,
                        "d": 5.9
                    },
                    {
                        "name": "客卫",
                        "kind": "bath",
                        "x": 7.225,
                        "z": -3.7,
                        "w": 2.85,
                        "d": 5.9
                    },
                    {
                        "name": "楼梯",
                        "kind": "stair",
                        "x": 4.5,
                        "z": -2.775,
                        "w": 2.6,
                        "d": 4.05
                    }
                ],
                "fixed": {
                    "buildingId": "A-01",
                    "sourcePage": 3,
                    "bounds": {
                        "minX": -8.65,
                        "maxX": 8.65,
                        "minZ": -6.65,
                        "maxZ": 6.65
                    },
                    "openings": [
                        {
                            "id": "A-01/1F/whole/door-0",
                            "axis": "h",
                            "at": 0.75,
                            "center": -5.625,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "走廊",
                                "客厅"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "A-01/1F/whole/door-1",
                            "axis": "h",
                            "at": 4.8,
                            "center": -5.625,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "客厅",
                                "玄关"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "A-01/1F/whole/door-2",
                            "axis": "h",
                            "at": 0.75,
                            "center": -0.7,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "走廊",
                                "餐厅"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "A-01/1F/whole/door-3",
                            "axis": "v",
                            "at": -2.6,
                            "center": 2.775,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "客厅",
                                "餐厅"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "A-01/1F/whole/door-4",
                            "axis": "v",
                            "at": -2.6,
                            "center": 5.725,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "玄关",
                                "餐厅"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "A-01/1F/whole/door-5",
                            "axis": "h",
                            "at": 0.75,
                            "center": 4.925,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "走廊",
                                "厨房"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "A-01/1F/whole/door-6",
                            "axis": "v",
                            "at": 1.2,
                            "center": 3.7,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "餐厅",
                                "厨房"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "A-01/1F/whole/door-7",
                            "axis": "h",
                            "at": -0.75,
                            "center": -4.575,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "走廊",
                                "客房"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "A-01/1F/whole/door-8",
                            "axis": "h",
                            "at": -0.75,
                            "center": 1.35,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "走廊",
                                "车库"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "A-01/1F/whole/door-9",
                            "axis": "v",
                            "at": -0.5,
                            "center": -3.7,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "客房",
                                "车库"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "A-01/1F/whole/door-10",
                            "axis": "h",
                            "at": -0.75,
                            "center": 7.225,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "走廊",
                                "客卫"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "A-01/1F/whole/door-11",
                            "axis": "h",
                            "at": -0.75,
                            "center": 4.5,
                            "width": 2.42,
                            "height": 2.25,
                            "rooms": [
                                "走廊",
                                "楼梯"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "A-01/whole/entry",
                            "axis": "h",
                            "at": 6.65,
                            "center": -6.6,
                            "width": 1.3,
                            "height": 2.5,
                            "rooms": [
                                "室外",
                                "玄关"
                            ],
                            "kind": "entry"
                        }
                    ],
                    "stair": {
                        "id": "A-01/whole/stair",
                        "x": 4.5,
                        "z": -2.775,
                        "w": 2.5999999999999996,
                        "d": 4.05,
                        "rise": 3.8,
                        "drop": 3.4,
                        "front": -0.75,
                        "back": -4.8,
                        "landing": 0.72,
                        "rearLanding": 0.8,
                        "gap": 0.14
                    },
                    "entry": {
                        "x": -6.6,
                        "z": 7,
                        "width": 1.3,
                        "spawnZ": 5.930000000000001
                    }
                }
            }
        ]
    },
    "A-01|B1": {
        "floor": "B1",
        "baseY": -3.4,
        "height": 3.4,
        "note": "A-01 固定户型 · 图纸第2页 · 共用建筑局部坐标",
        "fixed": true,
        "units": [
            {
                "id": "whole",
                "name": "整栋",
                "rooms": [
                    {
                        "name": "走廊",
                        "kind": "hall",
                        "x": 0.0,
                        "z": 0.0,
                        "w": 15.6,
                        "d": 1.5
                    },
                    {
                        "name": "影音室",
                        "kind": "basement",
                        "x": -4.0,
                        "z": 3.275,
                        "w": 7.6,
                        "d": 5.05
                    },
                    {
                        "name": "酒窖",
                        "kind": "basement",
                        "x": 3.8,
                        "z": 3.275,
                        "w": 8.0,
                        "d": 5.05
                    },
                    {
                        "name": "健身房",
                        "kind": "basement",
                        "x": -4.0,
                        "z": -3.275,
                        "w": 7.6,
                        "d": 5.05
                    },
                    {
                        "name": "设备间",
                        "kind": "storage",
                        "x": 1.5,
                        "z": -3.275,
                        "w": 3.4,
                        "d": 5.05
                    },
                    {
                        "name": "储物间",
                        "kind": "storage",
                        "x": 6.8,
                        "z": -3.275,
                        "w": 2.0,
                        "d": 5.05
                    },
                    {
                        "name": "楼梯",
                        "kind": "stair",
                        "x": 4.5,
                        "z": -2.775,
                        "w": 2.6,
                        "d": 4.05
                    }
                ],
                "fixed": {
                    "buildingId": "A-01",
                    "sourcePage": 2,
                    "bounds": {
                        "minX": -7.8,
                        "maxX": 7.8,
                        "minZ": -5.8,
                        "maxZ": 5.8
                    },
                    "openings": [
                        {
                            "id": "A-01/B1/whole/door-0",
                            "axis": "h",
                            "at": 0.75,
                            "center": -4.0,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "走廊",
                                "影音室"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "A-01/B1/whole/door-1",
                            "axis": "h",
                            "at": 0.75,
                            "center": 3.8,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "走廊",
                                "酒窖"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "A-01/B1/whole/door-2",
                            "axis": "v",
                            "at": -0.2,
                            "center": 3.275,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "影音室",
                                "酒窖"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "A-01/B1/whole/door-3",
                            "axis": "h",
                            "at": -0.75,
                            "center": -4.0,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "走廊",
                                "健身房"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "A-01/B1/whole/door-4",
                            "axis": "h",
                            "at": -0.75,
                            "center": 1.5,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "走廊",
                                "设备间"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "A-01/B1/whole/door-5",
                            "axis": "v",
                            "at": -0.2,
                            "center": -3.275,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "健身房",
                                "设备间"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "A-01/B1/whole/door-6",
                            "axis": "h",
                            "at": -0.75,
                            "center": 6.8,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "走廊",
                                "储物间"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "A-01/B1/whole/door-7",
                            "axis": "h",
                            "at": -0.75,
                            "center": 4.5,
                            "width": 2.42,
                            "height": 2.25,
                            "rooms": [
                                "走廊",
                                "楼梯"
                            ],
                            "kind": "opening"
                        }
                    ],
                    "stair": {
                        "id": "A-01/whole/stair",
                        "x": 4.5,
                        "z": -2.775,
                        "w": 2.5999999999999996,
                        "d": 4.05,
                        "rise": 3.4,
                        "drop": null,
                        "front": -0.75,
                        "back": -4.8,
                        "landing": 0.72,
                        "rearLanding": 0.8,
                        "gap": 0.14
                    },
                    "entry": {
                        "x": -6.6,
                        "z": 7,
                        "width": 1.3,
                        "spawnZ": 5.08
                    }
                }
            }
        ]
    },
    "A-01|2F": {
        "floor": "2F",
        "baseY": 3.8,
        "height": 3.6,
        "note": "A-01 固定户型 · 图纸第4页 · 共用建筑局部坐标",
        "fixed": true,
        "units": [
            {
                "id": "whole",
                "name": "整栋",
                "rooms": [
                    {
                        "name": "走廊",
                        "kind": "hall",
                        "x": 0.0,
                        "z": 0.0,
                        "w": 17.3,
                        "d": 1.5
                    },
                    {
                        "name": "主卧",
                        "kind": "bedroom",
                        "x": -5.375,
                        "z": 3.7,
                        "w": 6.55,
                        "d": 5.9
                    },
                    {
                        "name": "主卫",
                        "kind": "bath",
                        "x": -0.7,
                        "z": 3.7,
                        "w": 2.8,
                        "d": 5.9
                    },
                    {
                        "name": "衣帽间",
                        "kind": "cloak",
                        "x": 1.95,
                        "z": 3.7,
                        "w": 2.5,
                        "d": 5.9
                    },
                    {
                        "name": "次卧",
                        "kind": "bedroom",
                        "x": 5.925,
                        "z": 3.7,
                        "w": 5.45,
                        "d": 5.9
                    },
                    {
                        "name": "次衣帽间",
                        "kind": "cloak",
                        "x": -6.675,
                        "z": -3.7,
                        "w": 3.95,
                        "d": 5.9
                    },
                    {
                        "name": "家庭休闲",
                        "kind": "family",
                        "x": -0.75,
                        "z": -2.775,
                        "w": 7.9,
                        "d": 4.05
                    },
                    {
                        "name": "阳台",
                        "kind": "balcony",
                        "x": -0.75,
                        "z": -5.725,
                        "w": 7.9,
                        "d": 1.85
                    },
                    {
                        "name": "卫生间",
                        "kind": "bath",
                        "x": 7.225,
                        "z": -3.7,
                        "w": 2.85,
                        "d": 5.9
                    },
                    {
                        "name": "楼梯",
                        "kind": "stair",
                        "x": 4.5,
                        "z": -2.775,
                        "w": 2.6,
                        "d": 4.05
                    }
                ],
                "fixed": {
                    "buildingId": "A-01",
                    "sourcePage": 4,
                    "bounds": {
                        "minX": -8.65,
                        "maxX": 8.65,
                        "minZ": -6.65,
                        "maxZ": 6.65
                    },
                    "openings": [
                        {
                            "id": "A-01/2F/whole/door-0",
                            "axis": "h",
                            "at": 0.75,
                            "center": -5.375,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "走廊",
                                "主卧"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "A-01/2F/whole/door-1",
                            "axis": "h",
                            "at": 0.75,
                            "center": -0.7,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "走廊",
                                "主卫"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "A-01/2F/whole/door-2",
                            "axis": "v",
                            "at": -2.1,
                            "center": 3.7,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "主卧",
                                "主卫"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "A-01/2F/whole/door-3",
                            "axis": "h",
                            "at": 0.75,
                            "center": 1.95,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "走廊",
                                "衣帽间"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "A-01/2F/whole/door-4",
                            "axis": "v",
                            "at": 0.7,
                            "center": 3.7,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "主卫",
                                "衣帽间"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "A-01/2F/whole/door-5",
                            "axis": "h",
                            "at": 0.75,
                            "center": 5.925,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "走廊",
                                "次卧"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "A-01/2F/whole/door-6",
                            "axis": "v",
                            "at": 3.2,
                            "center": 3.7,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "衣帽间",
                                "次卧"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "A-01/2F/whole/door-7",
                            "axis": "h",
                            "at": -0.75,
                            "center": -6.675,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "走廊",
                                "次衣帽间"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "A-01/2F/whole/door-8",
                            "axis": "h",
                            "at": -0.75,
                            "center": -0.75,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "走廊",
                                "家庭休闲"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "A-01/2F/whole/door-9",
                            "axis": "v",
                            "at": -4.7,
                            "center": -2.775,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "次衣帽间",
                                "家庭休闲"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "A-01/2F/whole/door-10",
                            "axis": "v",
                            "at": -4.7,
                            "center": -5.725,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "次衣帽间",
                                "阳台"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "A-01/2F/whole/door-11",
                            "axis": "h",
                            "at": -4.8,
                            "center": -0.75,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "家庭休闲",
                                "阳台"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "A-01/2F/whole/door-12",
                            "axis": "h",
                            "at": -0.75,
                            "center": 7.225,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "走廊",
                                "卫生间"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "A-01/2F/whole/door-13",
                            "axis": "h",
                            "at": -0.75,
                            "center": 4.5,
                            "width": 2.42,
                            "height": 2.25,
                            "rooms": [
                                "走廊",
                                "楼梯"
                            ],
                            "kind": "opening"
                        }
                    ],
                    "stair": {
                        "id": "A-01/whole/stair",
                        "x": 4.5,
                        "z": -2.775,
                        "w": 2.5999999999999996,
                        "d": 4.05,
                        "rise": 3.6,
                        "drop": 3.8,
                        "front": -0.75,
                        "back": -4.8,
                        "landing": 0.72,
                        "rearLanding": 0.8,
                        "gap": 0.14
                    },
                    "entry": {
                        "x": -6.6,
                        "z": 7,
                        "width": 1.3,
                        "spawnZ": 5.930000000000001
                    }
                }
            }
        ]
    },
    "A-01|3F": {
        "floor": "3F",
        "baseY": 7.4,
        "height": 3.2,
        "note": "A-01 固定户型 · 图纸第5页 · 共用建筑局部坐标",
        "fixed": true,
        "units": [
            {
                "id": "whole",
                "name": "整栋",
                "rooms": [
                    {
                        "name": "走廊",
                        "kind": "hall",
                        "x": 1.0,
                        "z": 0.0,
                        "w": 11.6,
                        "d": 1.5
                    },
                    {
                        "name": "书房",
                        "kind": "study",
                        "x": -1.4,
                        "z": 2.275,
                        "w": 6.8,
                        "d": 3.05
                    },
                    {
                        "name": "卫生间",
                        "kind": "bath",
                        "x": 4.4,
                        "z": 2.275,
                        "w": 4.8,
                        "d": 3.05
                    },
                    {
                        "name": "露台",
                        "kind": "terrace",
                        "x": -0.8,
                        "z": -2.775,
                        "w": 8.0,
                        "d": 4.05
                    },
                    {
                        "name": "楼梯",
                        "kind": "stair",
                        "x": 4.5,
                        "z": -2.775,
                        "w": 2.6,
                        "d": 4.05
                    }
                ],
                "fixed": {
                    "buildingId": "A-01",
                    "sourcePage": 5,
                    "bounds": {
                        "minX": -4.8,
                        "maxX": 6.8,
                        "minZ": -4.8,
                        "maxZ": 3.8
                    },
                    "openings": [
                        {
                            "id": "A-01/3F/whole/door-0",
                            "axis": "h",
                            "at": 0.75,
                            "center": -1.4,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "走廊",
                                "书房"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "A-01/3F/whole/door-1",
                            "axis": "h",
                            "at": 0.75,
                            "center": 4.4,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "走廊",
                                "卫生间"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "A-01/3F/whole/door-2",
                            "axis": "v",
                            "at": 2.0,
                            "center": 2.275,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "书房",
                                "卫生间"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "A-01/3F/whole/door-3",
                            "axis": "h",
                            "at": -0.75,
                            "center": -0.8,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "走廊",
                                "露台"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "A-01/3F/whole/door-4",
                            "axis": "h",
                            "at": -0.75,
                            "center": 4.5,
                            "width": 2.42,
                            "height": 2.25,
                            "rooms": [
                                "走廊",
                                "楼梯"
                            ],
                            "kind": "opening"
                        }
                    ],
                    "stair": {
                        "id": "A-01/whole/stair",
                        "x": 4.5,
                        "z": -2.775,
                        "w": 2.5999999999999996,
                        "d": 4.05,
                        "rise": null,
                        "drop": 3.6,
                        "front": -0.75,
                        "back": -4.8,
                        "landing": 0.72,
                        "rearLanding": 0.8,
                        "gap": 0.14
                    },
                    "entry": {
                        "x": -6.6,
                        "z": 7,
                        "width": 1.3,
                        "spawnZ": 3.08
                    }
                }
            }
        ]
    },
    "B-02|B1": {
        "floor": "B1",
        "baseY": -3,
        "height": 3,
        "note": "B-02 固定户型 · 图纸第6页 · 共用建筑局部坐标",
        "fixed": true,
        "units": [
            {
                "id": "west",
                "name": "西户",
                "rooms": [
                    {
                        "name": "走廊",
                        "kind": "hall",
                        "x": -3.225,
                        "z": 0.0,
                        "w": 6.15,
                        "d": 1.5
                    },
                    {
                        "name": "储藏",
                        "kind": "storage",
                        "x": -4.5,
                        "z": 2.75,
                        "w": 3.6,
                        "d": 4.0
                    },
                    {
                        "name": "设备间",
                        "kind": "storage",
                        "x": -1.425,
                        "z": 2.75,
                        "w": 2.55,
                        "d": 4.0
                    },
                    {
                        "name": "活动室",
                        "kind": "basement",
                        "x": -4.5,
                        "z": -2.75,
                        "w": 3.6,
                        "d": 4.0
                    },
                    {
                        "name": "楼梯",
                        "kind": "stair",
                        "x": -1.525,
                        "z": -2.75,
                        "w": 2.35,
                        "d": 4.0
                    }
                ],
                "fixed": {
                    "buildingId": "B-02",
                    "sourcePage": 6,
                    "bounds": {
                        "minX": -6.3,
                        "maxX": -0.15,
                        "minZ": -4.75,
                        "maxZ": 4.75
                    },
                    "openings": [
                        {
                            "id": "B-02/B1/west/door-0",
                            "axis": "h",
                            "at": 0.75,
                            "center": -4.5,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "走廊",
                                "储藏"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "B-02/B1/west/door-1",
                            "axis": "h",
                            "at": 0.75,
                            "center": -1.425,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "走廊",
                                "设备间"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "B-02/B1/west/door-2",
                            "axis": "v",
                            "at": -2.7,
                            "center": 2.75,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "储藏",
                                "设备间"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "B-02/B1/west/door-3",
                            "axis": "h",
                            "at": -0.75,
                            "center": -4.5,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "走廊",
                                "活动室"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "B-02/B1/west/door-4",
                            "axis": "h",
                            "at": -0.75,
                            "center": -1.525,
                            "width": 2.17,
                            "height": 2.25,
                            "rooms": [
                                "走廊",
                                "楼梯"
                            ],
                            "kind": "opening"
                        }
                    ],
                    "stair": {
                        "id": "B-02/west/stair",
                        "x": -1.5250000000000001,
                        "z": -2.75,
                        "w": 2.35,
                        "d": 4.0,
                        "rise": 3,
                        "drop": null,
                        "front": -0.75,
                        "back": -4.75,
                        "landing": 0.72,
                        "rearLanding": 0.8,
                        "gap": 0.14
                    },
                    "entry": {
                        "x": -3.9,
                        "z": 6,
                        "width": 1.3,
                        "spawnZ": 4.03
                    }
                }
            },
            {
                "id": "east",
                "name": "东户",
                "rooms": [
                    {
                        "name": "走廊",
                        "kind": "hall",
                        "x": 3.225,
                        "z": 0.0,
                        "w": 6.15,
                        "d": 1.5
                    },
                    {
                        "name": "储藏",
                        "kind": "storage",
                        "x": 2.0,
                        "z": 2.75,
                        "w": 3.7,
                        "d": 4.0
                    },
                    {
                        "name": "设备间",
                        "kind": "storage",
                        "x": 5.075,
                        "z": 2.75,
                        "w": 2.45,
                        "d": 4.0
                    },
                    {
                        "name": "活动室",
                        "kind": "basement",
                        "x": 2.0,
                        "z": -2.75,
                        "w": 3.7,
                        "d": 4.0
                    },
                    {
                        "name": "楼梯",
                        "kind": "stair",
                        "x": 5.025,
                        "z": -2.75,
                        "w": 2.35,
                        "d": 4.0
                    }
                ],
                "fixed": {
                    "buildingId": "B-02",
                    "sourcePage": 6,
                    "bounds": {
                        "minX": 0.15,
                        "maxX": 6.3,
                        "minZ": -4.75,
                        "maxZ": 4.75
                    },
                    "openings": [
                        {
                            "id": "B-02/B1/east/door-0",
                            "axis": "h",
                            "at": 0.75,
                            "center": 2.0,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "走廊",
                                "储藏"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "B-02/B1/east/door-1",
                            "axis": "h",
                            "at": 0.75,
                            "center": 5.075,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "走廊",
                                "设备间"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "B-02/B1/east/door-2",
                            "axis": "v",
                            "at": 3.85,
                            "center": 2.75,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "储藏",
                                "设备间"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "B-02/B1/east/door-3",
                            "axis": "h",
                            "at": -0.75,
                            "center": 2.0,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "走廊",
                                "活动室"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "B-02/B1/east/door-4",
                            "axis": "h",
                            "at": -0.75,
                            "center": 5.025,
                            "width": 2.17,
                            "height": 2.25,
                            "rooms": [
                                "走廊",
                                "楼梯"
                            ],
                            "kind": "opening"
                        }
                    ],
                    "stair": {
                        "id": "B-02/east/stair",
                        "x": 5.025,
                        "z": -2.75,
                        "w": 2.35,
                        "d": 4.0,
                        "rise": 3,
                        "drop": null,
                        "front": -0.75,
                        "back": -4.75,
                        "landing": 0.72,
                        "rearLanding": 0.8,
                        "gap": 0.14
                    },
                    "entry": {
                        "x": 4.2,
                        "z": 6,
                        "width": 1.3,
                        "spawnZ": 4.03
                    }
                }
            }
        ]
    },
    "B-02|1F": {
        "floor": "1F",
        "baseY": 0,
        "height": 3.5,
        "note": "B-02 固定户型 · 图纸第7页 · 共用建筑局部坐标",
        "fixed": true,
        "units": [
            {
                "id": "west",
                "name": "西户",
                "rooms": [
                    {
                        "name": "走廊",
                        "kind": "hall",
                        "x": -3.7,
                        "z": 0.0,
                        "w": 7.1,
                        "d": 1.5
                    },
                    {
                        "name": "客厅",
                        "kind": "living",
                        "x": -4.975,
                        "z": 1.8665,
                        "w": 4.55,
                        "d": 2.233
                    },
                    {
                        "name": "餐厅",
                        "kind": "dining",
                        "x": -4.975,
                        "z": 3.7915,
                        "w": 4.55,
                        "d": 1.617
                    },
                    {
                        "name": "厨房",
                        "kind": "kitchen",
                        "x": -1.425,
                        "z": 2.675,
                        "w": 2.55,
                        "d": 3.85
                    },
                    {
                        "name": "门厅",
                        "kind": "hall",
                        "x": -3.7,
                        "z": 5.175,
                        "w": 7.1,
                        "d": 1.15
                    },
                    {
                        "name": "客卫",
                        "kind": "bath",
                        "x": -4.975,
                        "z": -1.75,
                        "w": 4.55,
                        "d": 2.0
                    },
                    {
                        "name": "家政间",
                        "kind": "laundry",
                        "x": -4.975,
                        "z": -4.25,
                        "w": 4.55,
                        "d": 3.0
                    },
                    {
                        "name": "楼梯",
                        "kind": "stair",
                        "x": -1.525,
                        "z": -2.75,
                        "w": 2.35,
                        "d": 4.0
                    }
                ],
                "fixed": {
                    "buildingId": "B-02",
                    "sourcePage": 7,
                    "bounds": {
                        "minX": -7.25,
                        "maxX": -0.15,
                        "minZ": -5.75,
                        "maxZ": 5.75
                    },
                    "openings": [
                        {
                            "id": "B-02/1F/west/door-0",
                            "axis": "h",
                            "at": 0.75,
                            "center": -4.975,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "走廊",
                                "客厅"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "B-02/1F/west/door-1",
                            "axis": "h",
                            "at": 2.983,
                            "center": -4.975,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "客厅",
                                "餐厅"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "B-02/1F/west/door-2",
                            "axis": "h",
                            "at": 0.75,
                            "center": -1.425,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "走廊",
                                "厨房"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "B-02/1F/west/door-3",
                            "axis": "v",
                            "at": -2.7,
                            "center": 1.8665,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "客厅",
                                "厨房"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "B-02/1F/west/door-4",
                            "axis": "v",
                            "at": -2.7,
                            "center": 3.7915,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "餐厅",
                                "厨房"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "B-02/1F/west/door-5",
                            "axis": "h",
                            "at": 4.6,
                            "center": -4.975,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "餐厅",
                                "门厅"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "B-02/1F/west/door-6",
                            "axis": "h",
                            "at": 4.6,
                            "center": -1.425,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "厨房",
                                "门厅"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "B-02/1F/west/door-7",
                            "axis": "h",
                            "at": -0.75,
                            "center": -4.975,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "走廊",
                                "客卫"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "B-02/1F/west/door-8",
                            "axis": "h",
                            "at": -2.75,
                            "center": -4.975,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "客卫",
                                "家政间"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "B-02/1F/west/door-9",
                            "axis": "h",
                            "at": -0.75,
                            "center": -1.525,
                            "width": 2.17,
                            "height": 2.25,
                            "rooms": [
                                "走廊",
                                "楼梯"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "B-02/west/entry",
                            "axis": "h",
                            "at": 5.75,
                            "center": -3.9,
                            "width": 1.3,
                            "height": 2.5,
                            "rooms": [
                                "室外",
                                "门厅"
                            ],
                            "kind": "entry"
                        }
                    ],
                    "stair": {
                        "id": "B-02/west/stair",
                        "x": -1.5250000000000001,
                        "z": -2.75,
                        "w": 2.35,
                        "d": 4.0,
                        "rise": 3.5,
                        "drop": 3,
                        "front": -0.75,
                        "back": -4.75,
                        "landing": 0.72,
                        "rearLanding": 0.8,
                        "gap": 0.14
                    },
                    "entry": {
                        "x": -3.9,
                        "z": 6,
                        "width": 1.3,
                        "spawnZ": 5.03
                    }
                }
            },
            {
                "id": "east",
                "name": "东户",
                "rooms": [
                    {
                        "name": "走廊",
                        "kind": "hall",
                        "x": 3.7,
                        "z": 0.0,
                        "w": 7.1,
                        "d": 1.5
                    },
                    {
                        "name": "客厅",
                        "kind": "living",
                        "x": 2.0,
                        "z": 1.8665,
                        "w": 3.7,
                        "d": 2.233
                    },
                    {
                        "name": "餐厅",
                        "kind": "dining",
                        "x": 2.0,
                        "z": 3.7915,
                        "w": 3.7,
                        "d": 1.617
                    },
                    {
                        "name": "厨房",
                        "kind": "kitchen",
                        "x": 5.55,
                        "z": 2.675,
                        "w": 3.4,
                        "d": 3.85
                    },
                    {
                        "name": "门厅",
                        "kind": "hall",
                        "x": 3.7,
                        "z": 5.175,
                        "w": 7.1,
                        "d": 1.15
                    },
                    {
                        "name": "客卫",
                        "kind": "bath",
                        "x": 2.0,
                        "z": -1.75,
                        "w": 3.7,
                        "d": 2.0
                    },
                    {
                        "name": "家政间",
                        "kind": "laundry",
                        "x": 2.0,
                        "z": -4.25,
                        "w": 3.7,
                        "d": 3.0
                    },
                    {
                        "name": "楼梯",
                        "kind": "stair",
                        "x": 5.025,
                        "z": -2.75,
                        "w": 2.35,
                        "d": 4.0
                    }
                ],
                "fixed": {
                    "buildingId": "B-02",
                    "sourcePage": 7,
                    "bounds": {
                        "minX": 0.15,
                        "maxX": 7.25,
                        "minZ": -5.75,
                        "maxZ": 5.75
                    },
                    "openings": [
                        {
                            "id": "B-02/1F/east/door-0",
                            "axis": "h",
                            "at": 0.75,
                            "center": 2.0,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "走廊",
                                "客厅"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "B-02/1F/east/door-1",
                            "axis": "h",
                            "at": 2.983,
                            "center": 2.0,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "客厅",
                                "餐厅"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "B-02/1F/east/door-2",
                            "axis": "h",
                            "at": 0.75,
                            "center": 5.55,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "走廊",
                                "厨房"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "B-02/1F/east/door-3",
                            "axis": "v",
                            "at": 3.85,
                            "center": 1.8665,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "客厅",
                                "厨房"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "B-02/1F/east/door-4",
                            "axis": "v",
                            "at": 3.85,
                            "center": 3.7915,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "餐厅",
                                "厨房"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "B-02/1F/east/door-5",
                            "axis": "h",
                            "at": 4.6,
                            "center": 2.0,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "餐厅",
                                "门厅"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "B-02/1F/east/door-6",
                            "axis": "h",
                            "at": 4.6,
                            "center": 5.55,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "厨房",
                                "门厅"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "B-02/1F/east/door-7",
                            "axis": "h",
                            "at": -0.75,
                            "center": 2.0,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "走廊",
                                "客卫"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "B-02/1F/east/door-8",
                            "axis": "h",
                            "at": -2.75,
                            "center": 2.0,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "客卫",
                                "家政间"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "B-02/1F/east/door-9",
                            "axis": "h",
                            "at": -0.75,
                            "center": 5.025,
                            "width": 2.17,
                            "height": 2.25,
                            "rooms": [
                                "走廊",
                                "楼梯"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "B-02/east/entry",
                            "axis": "h",
                            "at": 5.75,
                            "center": 4.2,
                            "width": 1.3,
                            "height": 2.5,
                            "rooms": [
                                "室外",
                                "门厅"
                            ],
                            "kind": "entry"
                        }
                    ],
                    "stair": {
                        "id": "B-02/east/stair",
                        "x": 5.025,
                        "z": -2.75,
                        "w": 2.35,
                        "d": 4.0,
                        "rise": 3.5,
                        "drop": 3,
                        "front": -0.75,
                        "back": -4.75,
                        "landing": 0.72,
                        "rearLanding": 0.8,
                        "gap": 0.14
                    },
                    "entry": {
                        "x": 4.2,
                        "z": 6,
                        "width": 1.3,
                        "spawnZ": 5.03
                    }
                }
            }
        ]
    },
    "B-02|2F": {
        "floor": "2F",
        "baseY": 3.5,
        "height": 3.2,
        "note": "B-02 固定户型 · 图纸第8页 · 共用建筑局部坐标",
        "fixed": true,
        "units": [
            {
                "id": "west",
                "name": "西户",
                "rooms": [
                    {
                        "name": "走廊",
                        "kind": "hall",
                        "x": -3.375,
                        "z": 0.0,
                        "w": 6.45,
                        "d": 1.5
                    },
                    {
                        "name": "主卧",
                        "kind": "bedroom",
                        "x": -4.65,
                        "z": 1.925,
                        "w": 3.9,
                        "d": 2.35
                    },
                    {
                        "name": "主卫",
                        "kind": "bath",
                        "x": -4.65,
                        "z": 4.15,
                        "w": 3.9,
                        "d": 2.1
                    },
                    {
                        "name": "次卧",
                        "kind": "bedroom",
                        "x": -1.425,
                        "z": 4.025,
                        "w": 2.55,
                        "d": 2.35
                    },
                    {
                        "name": "家庭休闲",
                        "kind": "family",
                        "x": -1.425,
                        "z": 1.8,
                        "w": 2.55,
                        "d": 2.1
                    },
                    {
                        "name": "阳台",
                        "kind": "balcony",
                        "x": -4.65,
                        "z": -1.675,
                        "w": 3.9,
                        "d": 1.85
                    },
                    {
                        "name": "卫生间",
                        "kind": "bath",
                        "x": -4.65,
                        "z": -3.9,
                        "w": 3.9,
                        "d": 2.6
                    },
                    {
                        "name": "楼梯",
                        "kind": "stair",
                        "x": -1.525,
                        "z": -2.75,
                        "w": 2.35,
                        "d": 4.0
                    }
                ],
                "fixed": {
                    "buildingId": "B-02",
                    "sourcePage": 8,
                    "bounds": {
                        "minX": -6.6,
                        "maxX": -0.15,
                        "minZ": -5.2,
                        "maxZ": 5.2
                    },
                    "openings": [
                        {
                            "id": "B-02/2F/west/door-0",
                            "axis": "h",
                            "at": 0.75,
                            "center": -4.65,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "走廊",
                                "主卧"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "B-02/2F/west/door-1",
                            "axis": "h",
                            "at": 3.1,
                            "center": -4.65,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "主卧",
                                "主卫"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "B-02/2F/west/door-2",
                            "axis": "v",
                            "at": -2.7,
                            "center": 4.15,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "主卫",
                                "次卧"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "B-02/2F/west/door-3",
                            "axis": "h",
                            "at": 0.75,
                            "center": -1.425,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "走廊",
                                "家庭休闲"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "B-02/2F/west/door-4",
                            "axis": "v",
                            "at": -2.7,
                            "center": 1.8,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "主卧",
                                "家庭休闲"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "B-02/2F/west/door-5",
                            "axis": "h",
                            "at": 2.85,
                            "center": -1.425,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "次卧",
                                "家庭休闲"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "B-02/2F/west/door-6",
                            "axis": "h",
                            "at": -0.75,
                            "center": -4.65,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "走廊",
                                "阳台"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "B-02/2F/west/door-7",
                            "axis": "h",
                            "at": -2.6,
                            "center": -4.65,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "阳台",
                                "卫生间"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "B-02/2F/west/door-8",
                            "axis": "h",
                            "at": -0.75,
                            "center": -1.525,
                            "width": 2.17,
                            "height": 2.25,
                            "rooms": [
                                "走廊",
                                "楼梯"
                            ],
                            "kind": "opening"
                        }
                    ],
                    "stair": {
                        "id": "B-02/west/stair",
                        "x": -1.5250000000000001,
                        "z": -2.75,
                        "w": 2.35,
                        "d": 4.0,
                        "rise": 3.2,
                        "drop": 3.5,
                        "front": -0.75,
                        "back": -4.75,
                        "landing": 0.72,
                        "rearLanding": 0.8,
                        "gap": 0.14
                    },
                    "entry": {
                        "x": -3.9,
                        "z": 6,
                        "width": 1.3,
                        "spawnZ": 4.48
                    }
                }
            },
            {
                "id": "east",
                "name": "东户",
                "rooms": [
                    {
                        "name": "走廊",
                        "kind": "hall",
                        "x": 3.375,
                        "z": 0.0,
                        "w": 6.45,
                        "d": 1.5
                    },
                    {
                        "name": "主卧",
                        "kind": "bedroom",
                        "x": 2.0,
                        "z": 1.925,
                        "w": 3.7,
                        "d": 2.35
                    },
                    {
                        "name": "主卫",
                        "kind": "bath",
                        "x": 2.0,
                        "z": 4.15,
                        "w": 3.7,
                        "d": 2.1
                    },
                    {
                        "name": "次卧",
                        "kind": "bedroom",
                        "x": 5.225,
                        "z": 4.025,
                        "w": 2.75,
                        "d": 2.35
                    },
                    {
                        "name": "家庭休闲",
                        "kind": "family",
                        "x": 5.225,
                        "z": 1.8,
                        "w": 2.75,
                        "d": 2.1
                    },
                    {
                        "name": "阳台",
                        "kind": "balcony",
                        "x": 2.0,
                        "z": -1.675,
                        "w": 3.7,
                        "d": 1.85
                    },
                    {
                        "name": "卫生间",
                        "kind": "bath",
                        "x": 2.0,
                        "z": -3.9,
                        "w": 3.7,
                        "d": 2.6
                    },
                    {
                        "name": "楼梯",
                        "kind": "stair",
                        "x": 5.025,
                        "z": -2.75,
                        "w": 2.35,
                        "d": 4.0
                    }
                ],
                "fixed": {
                    "buildingId": "B-02",
                    "sourcePage": 8,
                    "bounds": {
                        "minX": 0.15,
                        "maxX": 6.6,
                        "minZ": -5.2,
                        "maxZ": 5.2
                    },
                    "openings": [
                        {
                            "id": "B-02/2F/east/door-0",
                            "axis": "h",
                            "at": 0.75,
                            "center": 2.0,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "走廊",
                                "主卧"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "B-02/2F/east/door-1",
                            "axis": "h",
                            "at": 3.1,
                            "center": 2.0,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "主卧",
                                "主卫"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "B-02/2F/east/door-2",
                            "axis": "v",
                            "at": 3.85,
                            "center": 4.15,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "主卫",
                                "次卧"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "B-02/2F/east/door-3",
                            "axis": "h",
                            "at": 0.75,
                            "center": 5.225,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "走廊",
                                "家庭休闲"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "B-02/2F/east/door-4",
                            "axis": "v",
                            "at": 3.85,
                            "center": 1.8,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "主卧",
                                "家庭休闲"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "B-02/2F/east/door-5",
                            "axis": "h",
                            "at": 2.85,
                            "center": 5.225,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "次卧",
                                "家庭休闲"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "B-02/2F/east/door-6",
                            "axis": "h",
                            "at": -0.75,
                            "center": 2.0,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "走廊",
                                "阳台"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "B-02/2F/east/door-7",
                            "axis": "h",
                            "at": -2.6,
                            "center": 2.0,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "阳台",
                                "卫生间"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "B-02/2F/east/door-8",
                            "axis": "h",
                            "at": -0.75,
                            "center": 5.025,
                            "width": 2.17,
                            "height": 2.25,
                            "rooms": [
                                "走廊",
                                "楼梯"
                            ],
                            "kind": "opening"
                        }
                    ],
                    "stair": {
                        "id": "B-02/east/stair",
                        "x": 5.025,
                        "z": -2.75,
                        "w": 2.35,
                        "d": 4.0,
                        "rise": 3.2,
                        "drop": 3.5,
                        "front": -0.75,
                        "back": -4.75,
                        "landing": 0.72,
                        "rearLanding": 0.8,
                        "gap": 0.14
                    },
                    "entry": {
                        "x": 4.2,
                        "z": 6,
                        "width": 1.3,
                        "spawnZ": 4.48
                    }
                }
            }
        ]
    },
    "B-02|3F": {
        "floor": "3F",
        "baseY": 6.7,
        "height": 3.0,
        "note": "B-02 固定户型 · 图纸第9页 · 共用建筑局部坐标",
        "fixed": true,
        "units": [
            {
                "id": "west",
                "name": "西户",
                "rooms": [
                    {
                        "name": "走廊",
                        "kind": "hall",
                        "x": -3.7,
                        "z": 0.0,
                        "w": 7.1,
                        "d": 1.5
                    },
                    {
                        "name": "休闲室",
                        "kind": "family",
                        "x": -4.975,
                        "z": 3.25,
                        "w": 4.55,
                        "d": 5.0
                    },
                    {
                        "name": "客卧",
                        "kind": "bedroom",
                        "x": -1.425,
                        "z": 4.275,
                        "w": 2.55,
                        "d": 2.95
                    },
                    {
                        "name": "书房",
                        "kind": "study",
                        "x": -1.425,
                        "z": 1.775,
                        "w": 2.55,
                        "d": 2.05
                    },
                    {
                        "name": "露台",
                        "kind": "terrace",
                        "x": -4.975,
                        "z": -1.7,
                        "w": 4.55,
                        "d": 1.9
                    },
                    {
                        "name": "卫生间",
                        "kind": "bath",
                        "x": -4.975,
                        "z": -4.2,
                        "w": 4.55,
                        "d": 3.1
                    },
                    {
                        "name": "楼梯",
                        "kind": "stair",
                        "x": -1.525,
                        "z": -2.75,
                        "w": 2.35,
                        "d": 4.0
                    }
                ],
                "fixed": {
                    "buildingId": "B-02",
                    "sourcePage": 9,
                    "bounds": {
                        "minX": -7.25,
                        "maxX": -0.15,
                        "minZ": -5.75,
                        "maxZ": 5.75
                    },
                    "openings": [
                        {
                            "id": "B-02/3F/west/door-0",
                            "axis": "h",
                            "at": 0.75,
                            "center": -4.975,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "走廊",
                                "休闲室"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "B-02/3F/west/door-1",
                            "axis": "v",
                            "at": -2.7,
                            "center": 4.275,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "休闲室",
                                "客卧"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "B-02/3F/west/door-2",
                            "axis": "h",
                            "at": 0.75,
                            "center": -1.425,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "走廊",
                                "书房"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "B-02/3F/west/door-3",
                            "axis": "v",
                            "at": -2.7,
                            "center": 1.775,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "休闲室",
                                "书房"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "B-02/3F/west/door-4",
                            "axis": "h",
                            "at": 2.8,
                            "center": -1.425,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "客卧",
                                "书房"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "B-02/3F/west/door-5",
                            "axis": "h",
                            "at": -0.75,
                            "center": -4.975,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "走廊",
                                "露台"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "B-02/3F/west/door-6",
                            "axis": "h",
                            "at": -2.65,
                            "center": -4.975,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "露台",
                                "卫生间"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "B-02/3F/west/door-7",
                            "axis": "h",
                            "at": -0.75,
                            "center": -1.525,
                            "width": 2.17,
                            "height": 2.25,
                            "rooms": [
                                "走廊",
                                "楼梯"
                            ],
                            "kind": "opening"
                        }
                    ],
                    "stair": {
                        "id": "B-02/west/stair",
                        "x": -1.5250000000000001,
                        "z": -2.75,
                        "w": 2.35,
                        "d": 4.0,
                        "rise": null,
                        "drop": 3.2,
                        "front": -0.75,
                        "back": -4.75,
                        "landing": 0.72,
                        "rearLanding": 0.8,
                        "gap": 0.14
                    },
                    "entry": {
                        "x": -3.9,
                        "z": 6,
                        "width": 1.3,
                        "spawnZ": 5.03
                    }
                }
            },
            {
                "id": "east",
                "name": "东户",
                "rooms": [
                    {
                        "name": "走廊",
                        "kind": "hall",
                        "x": 3.7,
                        "z": 0.0,
                        "w": 7.1,
                        "d": 1.5
                    },
                    {
                        "name": "休闲室",
                        "kind": "family",
                        "x": 2.0,
                        "z": 3.25,
                        "w": 3.7,
                        "d": 5.0
                    },
                    {
                        "name": "客卧",
                        "kind": "bedroom",
                        "x": 5.55,
                        "z": 4.275,
                        "w": 3.4,
                        "d": 2.95
                    },
                    {
                        "name": "书房",
                        "kind": "study",
                        "x": 5.55,
                        "z": 1.775,
                        "w": 3.4,
                        "d": 2.05
                    },
                    {
                        "name": "露台",
                        "kind": "terrace",
                        "x": 2.0,
                        "z": -1.7,
                        "w": 3.7,
                        "d": 1.9
                    },
                    {
                        "name": "卫生间",
                        "kind": "bath",
                        "x": 2.0,
                        "z": -4.2,
                        "w": 3.7,
                        "d": 3.1
                    },
                    {
                        "name": "楼梯",
                        "kind": "stair",
                        "x": 5.025,
                        "z": -2.75,
                        "w": 2.35,
                        "d": 4.0
                    }
                ],
                "fixed": {
                    "buildingId": "B-02",
                    "sourcePage": 9,
                    "bounds": {
                        "minX": 0.15,
                        "maxX": 7.25,
                        "minZ": -5.75,
                        "maxZ": 5.75
                    },
                    "openings": [
                        {
                            "id": "B-02/3F/east/door-0",
                            "axis": "h",
                            "at": 0.75,
                            "center": 2.0,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "走廊",
                                "休闲室"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "B-02/3F/east/door-1",
                            "axis": "v",
                            "at": 3.85,
                            "center": 4.275,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "休闲室",
                                "客卧"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "B-02/3F/east/door-2",
                            "axis": "h",
                            "at": 0.75,
                            "center": 5.55,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "走廊",
                                "书房"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "B-02/3F/east/door-3",
                            "axis": "v",
                            "at": 3.85,
                            "center": 1.775,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "休闲室",
                                "书房"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "B-02/3F/east/door-4",
                            "axis": "h",
                            "at": 2.8,
                            "center": 5.55,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "客卧",
                                "书房"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "B-02/3F/east/door-5",
                            "axis": "h",
                            "at": -0.75,
                            "center": 2.0,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "走廊",
                                "露台"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "B-02/3F/east/door-6",
                            "axis": "h",
                            "at": -2.65,
                            "center": 2.0,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "露台",
                                "卫生间"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "B-02/3F/east/door-7",
                            "axis": "h",
                            "at": -0.75,
                            "center": 5.025,
                            "width": 2.17,
                            "height": 2.25,
                            "rooms": [
                                "走廊",
                                "楼梯"
                            ],
                            "kind": "opening"
                        }
                    ],
                    "stair": {
                        "id": "B-02/east/stair",
                        "x": 5.025,
                        "z": -2.75,
                        "w": 2.35,
                        "d": 4.0,
                        "rise": null,
                        "drop": 3.2,
                        "front": -0.75,
                        "back": -4.75,
                        "landing": 0.72,
                        "rearLanding": 0.8,
                        "gap": 0.14
                    },
                    "entry": {
                        "x": 4.2,
                        "z": 6,
                        "width": 1.3,
                        "spawnZ": 5.03
                    }
                }
            }
        ]
    },
    "C-05|1F": {
        "floor": "1F",
        "baseY": 0,
        "height": 3.3,
        "note": "C-05 固定户型 · 图纸第10页 · 共用建筑局部坐标",
        "fixed": true,
        "units": [
            {
                "id": "b",
                "name": "左户 02",
                "rooms": [
                    {
                        "name": "走廊",
                        "kind": "hall",
                        "x": -3.2,
                        "z": 0.0,
                        "w": 6.1,
                        "d": 1.5
                    },
                    {
                        "name": "大型客厅",
                        "kind": "living",
                        "x": -4.45,
                        "z": 1.7215,
                        "w": 3.6,
                        "d": 1.943
                    },
                    {
                        "name": "餐厅",
                        "kind": "dining",
                        "x": -4.45,
                        "z": 3.3965,
                        "w": 3.6,
                        "d": 1.407
                    },
                    {
                        "name": "厨房",
                        "kind": "kitchen",
                        "x": -1.4,
                        "z": 2.425,
                        "w": 2.5,
                        "d": 3.35
                    },
                    {
                        "name": "门厅",
                        "kind": "hall",
                        "x": -3.2,
                        "z": 4.675,
                        "w": 6.1,
                        "d": 1.15
                    },
                    {
                        "name": "客卫",
                        "kind": "bath",
                        "x": -4.45,
                        "z": -1.75,
                        "w": 3.6,
                        "d": 2.0
                    },
                    {
                        "name": "家政间",
                        "kind": "laundry",
                        "x": -4.45,
                        "z": -4.0,
                        "w": 3.6,
                        "d": 2.5
                    },
                    {
                        "name": "楼梯",
                        "kind": "stair",
                        "x": -1.475,
                        "z": -2.75,
                        "w": 2.35,
                        "d": 4.0
                    }
                ],
                "fixed": {
                    "buildingId": "C-05",
                    "sourcePage": 10,
                    "bounds": {
                        "minX": -6.25,
                        "maxX": -0.15,
                        "minZ": -5.25,
                        "maxZ": 5.25
                    },
                    "openings": [
                        {
                            "id": "C-05/1F/b/door-0",
                            "axis": "h",
                            "at": 0.75,
                            "center": -4.45,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "走廊",
                                "大型客厅"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "C-05/1F/b/door-1",
                            "axis": "h",
                            "at": 2.693,
                            "center": -4.45,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "大型客厅",
                                "餐厅"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "C-05/1F/b/door-2",
                            "axis": "h",
                            "at": 0.75,
                            "center": -1.4,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "走廊",
                                "厨房"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "C-05/1F/b/door-3",
                            "axis": "v",
                            "at": -2.65,
                            "center": 1.7215,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "大型客厅",
                                "厨房"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "C-05/1F/b/door-4",
                            "axis": "v",
                            "at": -2.65,
                            "center": 3.3965,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "餐厅",
                                "厨房"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "C-05/1F/b/door-5",
                            "axis": "h",
                            "at": 4.1,
                            "center": -4.45,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "餐厅",
                                "门厅"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "C-05/1F/b/door-6",
                            "axis": "h",
                            "at": 4.1,
                            "center": -1.4,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "厨房",
                                "门厅"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "C-05/1F/b/door-7",
                            "axis": "h",
                            "at": -0.75,
                            "center": -4.45,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "走廊",
                                "客卫"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "C-05/1F/b/door-8",
                            "axis": "h",
                            "at": -2.75,
                            "center": -4.45,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "客卫",
                                "家政间"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "C-05/1F/b/door-9",
                            "axis": "h",
                            "at": -0.75,
                            "center": -1.475,
                            "width": 2.17,
                            "height": 2.25,
                            "rooms": [
                                "走廊",
                                "楼梯"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "C-05/b/entry",
                            "axis": "h",
                            "at": 5.25,
                            "center": -3.4,
                            "width": 1.3,
                            "height": 2.5,
                            "rooms": [
                                "室外",
                                "门厅"
                            ],
                            "kind": "entry"
                        }
                    ],
                    "stair": {
                        "id": "C-05/b/stair",
                        "x": -1.4749999999999999,
                        "z": -2.75,
                        "w": 2.35,
                        "d": 4.0,
                        "rise": 3.3,
                        "drop": null,
                        "front": -0.75,
                        "back": -4.75,
                        "landing": 0.72,
                        "rearLanding": 0.8,
                        "gap": 0.14
                    },
                    "entry": {
                        "x": -3.4,
                        "z": 5.5,
                        "width": 1.3,
                        "spawnZ": 4.53
                    }
                }
            },
            {
                "id": "a",
                "name": "右户 01",
                "rooms": [
                    {
                        "name": "走廊",
                        "kind": "hall",
                        "x": 3.2,
                        "z": 0.0,
                        "w": 6.1,
                        "d": 1.5
                    },
                    {
                        "name": "大型客厅",
                        "kind": "living",
                        "x": 1.975,
                        "z": 1.7215,
                        "w": 3.65,
                        "d": 1.943
                    },
                    {
                        "name": "餐厅",
                        "kind": "dining",
                        "x": 1.975,
                        "z": 3.3965,
                        "w": 3.65,
                        "d": 1.407
                    },
                    {
                        "name": "厨房",
                        "kind": "kitchen",
                        "x": 5.025,
                        "z": 2.425,
                        "w": 2.45,
                        "d": 3.35
                    },
                    {
                        "name": "门厅",
                        "kind": "hall",
                        "x": 3.2,
                        "z": 4.675,
                        "w": 6.1,
                        "d": 1.15
                    },
                    {
                        "name": "客卫",
                        "kind": "bath",
                        "x": 1.975,
                        "z": -1.75,
                        "w": 3.65,
                        "d": 2.0
                    },
                    {
                        "name": "家政间",
                        "kind": "laundry",
                        "x": 1.975,
                        "z": -4.0,
                        "w": 3.65,
                        "d": 2.5
                    },
                    {
                        "name": "楼梯",
                        "kind": "stair",
                        "x": 4.975,
                        "z": -2.75,
                        "w": 2.35,
                        "d": 4.0
                    }
                ],
                "fixed": {
                    "buildingId": "C-05",
                    "sourcePage": 10,
                    "bounds": {
                        "minX": 0.15,
                        "maxX": 6.25,
                        "minZ": -5.25,
                        "maxZ": 5.25
                    },
                    "openings": [
                        {
                            "id": "C-05/1F/a/door-0",
                            "axis": "h",
                            "at": 0.75,
                            "center": 1.975,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "走廊",
                                "大型客厅"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "C-05/1F/a/door-1",
                            "axis": "h",
                            "at": 2.693,
                            "center": 1.975,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "大型客厅",
                                "餐厅"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "C-05/1F/a/door-2",
                            "axis": "h",
                            "at": 0.75,
                            "center": 5.025,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "走廊",
                                "厨房"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "C-05/1F/a/door-3",
                            "axis": "v",
                            "at": 3.8,
                            "center": 1.7215,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "大型客厅",
                                "厨房"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "C-05/1F/a/door-4",
                            "axis": "v",
                            "at": 3.8,
                            "center": 3.3965,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "餐厅",
                                "厨房"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "C-05/1F/a/door-5",
                            "axis": "h",
                            "at": 4.1,
                            "center": 1.975,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "餐厅",
                                "门厅"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "C-05/1F/a/door-6",
                            "axis": "h",
                            "at": 4.1,
                            "center": 5.025,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "厨房",
                                "门厅"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "C-05/1F/a/door-7",
                            "axis": "h",
                            "at": -0.75,
                            "center": 1.975,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "走廊",
                                "客卫"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "C-05/1F/a/door-8",
                            "axis": "h",
                            "at": -2.75,
                            "center": 1.975,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "客卫",
                                "家政间"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "C-05/1F/a/door-9",
                            "axis": "h",
                            "at": -0.75,
                            "center": 4.975,
                            "width": 2.17,
                            "height": 2.25,
                            "rooms": [
                                "走廊",
                                "楼梯"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "C-05/a/entry",
                            "axis": "h",
                            "at": 5.25,
                            "center": 3.6,
                            "width": 1.3,
                            "height": 2.5,
                            "rooms": [
                                "室外",
                                "门厅"
                            ],
                            "kind": "entry"
                        }
                    ],
                    "stair": {
                        "id": "C-05/a/stair",
                        "x": 4.975,
                        "z": -2.75,
                        "w": 2.3500000000000005,
                        "d": 4.0,
                        "rise": 3.3,
                        "drop": null,
                        "front": -0.75,
                        "back": -4.75,
                        "landing": 0.72,
                        "rearLanding": 0.8,
                        "gap": 0.14
                    },
                    "entry": {
                        "x": 3.6,
                        "z": 5.5,
                        "width": 1.3,
                        "spawnZ": 4.53
                    }
                }
            }
        ]
    },
    "C-05|2F": {
        "floor": "2F",
        "baseY": 3.3,
        "height": 3,
        "note": "C-05 固定户型 · 图纸第11页 · 共用建筑局部坐标",
        "fixed": true,
        "units": [
            {
                "id": "b",
                "name": "左户 02",
                "rooms": [
                    {
                        "name": "走廊",
                        "kind": "hall",
                        "x": -3.2,
                        "z": 0.0,
                        "w": 6.1,
                        "d": 1.5
                    },
                    {
                        "name": "主卧",
                        "kind": "bedroom",
                        "x": -4.45,
                        "z": 1.925,
                        "w": 3.6,
                        "d": 2.35
                    },
                    {
                        "name": "主卫",
                        "kind": "bath",
                        "x": -4.45,
                        "z": 4.175,
                        "w": 3.6,
                        "d": 2.15
                    },
                    {
                        "name": "次卧",
                        "kind": "bedroom",
                        "x": -1.4,
                        "z": 4.05,
                        "w": 2.5,
                        "d": 2.4
                    },
                    {
                        "name": "衣帽间",
                        "kind": "cloak",
                        "x": -1.4,
                        "z": 1.8,
                        "w": 2.5,
                        "d": 2.1
                    },
                    {
                        "name": "阳台",
                        "kind": "balcony",
                        "x": -4.45,
                        "z": -1.675,
                        "w": 3.6,
                        "d": 1.85
                    },
                    {
                        "name": "卫生间",
                        "kind": "bath",
                        "x": -4.45,
                        "z": -3.925,
                        "w": 3.6,
                        "d": 2.65
                    },
                    {
                        "name": "楼梯",
                        "kind": "stair",
                        "x": -1.475,
                        "z": -2.75,
                        "w": 2.35,
                        "d": 4.0
                    }
                ],
                "fixed": {
                    "buildingId": "C-05",
                    "sourcePage": 11,
                    "bounds": {
                        "minX": -6.25,
                        "maxX": -0.15,
                        "minZ": -5.25,
                        "maxZ": 5.25
                    },
                    "openings": [
                        {
                            "id": "C-05/2F/b/door-0",
                            "axis": "h",
                            "at": 0.75,
                            "center": -4.45,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "走廊",
                                "主卧"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "C-05/2F/b/door-1",
                            "axis": "h",
                            "at": 3.1,
                            "center": -4.45,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "主卧",
                                "主卫"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "C-05/2F/b/door-2",
                            "axis": "v",
                            "at": -2.65,
                            "center": 4.175,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "主卫",
                                "次卧"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "C-05/2F/b/door-3",
                            "axis": "h",
                            "at": 0.75,
                            "center": -1.4,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "走廊",
                                "衣帽间"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "C-05/2F/b/door-4",
                            "axis": "v",
                            "at": -2.65,
                            "center": 1.8,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "主卧",
                                "衣帽间"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "C-05/2F/b/door-5",
                            "axis": "h",
                            "at": 2.85,
                            "center": -1.4,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "次卧",
                                "衣帽间"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "C-05/2F/b/door-6",
                            "axis": "h",
                            "at": -0.75,
                            "center": -4.45,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "走廊",
                                "阳台"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "C-05/2F/b/door-7",
                            "axis": "h",
                            "at": -2.6,
                            "center": -4.45,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "阳台",
                                "卫生间"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "C-05/2F/b/door-8",
                            "axis": "h",
                            "at": -0.75,
                            "center": -1.475,
                            "width": 2.17,
                            "height": 2.25,
                            "rooms": [
                                "走廊",
                                "楼梯"
                            ],
                            "kind": "opening"
                        }
                    ],
                    "stair": {
                        "id": "C-05/b/stair",
                        "x": -1.4749999999999999,
                        "z": -2.75,
                        "w": 2.35,
                        "d": 4.0,
                        "rise": 3,
                        "drop": 3.3,
                        "front": -0.75,
                        "back": -4.75,
                        "landing": 0.72,
                        "rearLanding": 0.8,
                        "gap": 0.14
                    },
                    "entry": {
                        "x": -3.4,
                        "z": 5.5,
                        "width": 1.3,
                        "spawnZ": 4.53
                    }
                }
            },
            {
                "id": "a",
                "name": "右户 01",
                "rooms": [
                    {
                        "name": "走廊",
                        "kind": "hall",
                        "x": 3.2,
                        "z": 0.0,
                        "w": 6.1,
                        "d": 1.5
                    },
                    {
                        "name": "主卧",
                        "kind": "bedroom",
                        "x": 1.975,
                        "z": 1.925,
                        "w": 3.65,
                        "d": 2.35
                    },
                    {
                        "name": "主卫",
                        "kind": "bath",
                        "x": 1.975,
                        "z": 4.175,
                        "w": 3.65,
                        "d": 2.15
                    },
                    {
                        "name": "次卧",
                        "kind": "bedroom",
                        "x": 5.025,
                        "z": 4.05,
                        "w": 2.45,
                        "d": 2.4
                    },
                    {
                        "name": "衣帽间",
                        "kind": "cloak",
                        "x": 5.025,
                        "z": 1.8,
                        "w": 2.45,
                        "d": 2.1
                    },
                    {
                        "name": "阳台",
                        "kind": "balcony",
                        "x": 1.975,
                        "z": -1.675,
                        "w": 3.65,
                        "d": 1.85
                    },
                    {
                        "name": "卫生间",
                        "kind": "bath",
                        "x": 1.975,
                        "z": -3.925,
                        "w": 3.65,
                        "d": 2.65
                    },
                    {
                        "name": "楼梯",
                        "kind": "stair",
                        "x": 4.975,
                        "z": -2.75,
                        "w": 2.35,
                        "d": 4.0
                    }
                ],
                "fixed": {
                    "buildingId": "C-05",
                    "sourcePage": 11,
                    "bounds": {
                        "minX": 0.15,
                        "maxX": 6.25,
                        "minZ": -5.25,
                        "maxZ": 5.25
                    },
                    "openings": [
                        {
                            "id": "C-05/2F/a/door-0",
                            "axis": "h",
                            "at": 0.75,
                            "center": 1.975,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "走廊",
                                "主卧"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "C-05/2F/a/door-1",
                            "axis": "h",
                            "at": 3.1,
                            "center": 1.975,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "主卧",
                                "主卫"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "C-05/2F/a/door-2",
                            "axis": "v",
                            "at": 3.8,
                            "center": 4.175,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "主卫",
                                "次卧"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "C-05/2F/a/door-3",
                            "axis": "h",
                            "at": 0.75,
                            "center": 5.025,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "走廊",
                                "衣帽间"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "C-05/2F/a/door-4",
                            "axis": "v",
                            "at": 3.8,
                            "center": 1.8,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "主卧",
                                "衣帽间"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "C-05/2F/a/door-5",
                            "axis": "h",
                            "at": 2.85,
                            "center": 5.025,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "次卧",
                                "衣帽间"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "C-05/2F/a/door-6",
                            "axis": "h",
                            "at": -0.75,
                            "center": 1.975,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "走廊",
                                "阳台"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "C-05/2F/a/door-7",
                            "axis": "h",
                            "at": -2.6,
                            "center": 1.975,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "阳台",
                                "卫生间"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "C-05/2F/a/door-8",
                            "axis": "h",
                            "at": -0.75,
                            "center": 4.975,
                            "width": 2.17,
                            "height": 2.25,
                            "rooms": [
                                "走廊",
                                "楼梯"
                            ],
                            "kind": "opening"
                        }
                    ],
                    "stair": {
                        "id": "C-05/a/stair",
                        "x": 4.975,
                        "z": -2.75,
                        "w": 2.3500000000000005,
                        "d": 4.0,
                        "rise": 3,
                        "drop": 3.3,
                        "front": -0.75,
                        "back": -4.75,
                        "landing": 0.72,
                        "rearLanding": 0.8,
                        "gap": 0.14
                    },
                    "entry": {
                        "x": 3.6,
                        "z": 5.5,
                        "width": 1.3,
                        "spawnZ": 4.53
                    }
                }
            }
        ]
    },
    "C-05|3F": {
        "floor": "3F",
        "baseY": 6.3,
        "height": 3.0,
        "note": "C-05 固定户型 · 图纸第12页 · 共用建筑局部坐标",
        "fixed": true,
        "units": [
            {
                "id": "b",
                "name": "左户 02",
                "rooms": [
                    {
                        "name": "走廊",
                        "kind": "hall",
                        "x": -3.2,
                        "z": 0.0,
                        "w": 6.1,
                        "d": 1.5
                    },
                    {
                        "name": "书房",
                        "kind": "study",
                        "x": -4.45,
                        "z": 3.0,
                        "w": 3.6,
                        "d": 4.5
                    },
                    {
                        "name": "私人休闲厅",
                        "kind": "family",
                        "x": -1.4,
                        "z": 4.025,
                        "w": 2.5,
                        "d": 2.45
                    },
                    {
                        "name": "卫生间",
                        "kind": "bath",
                        "x": -1.4,
                        "z": 1.775,
                        "w": 2.5,
                        "d": 2.05
                    },
                    {
                        "name": "客卧",
                        "kind": "bedroom",
                        "x": -4.45,
                        "z": -1.925,
                        "w": 3.6,
                        "d": 2.35
                    },
                    {
                        "name": "露台",
                        "kind": "terrace",
                        "x": -4.45,
                        "z": -4.175,
                        "w": 3.6,
                        "d": 2.15
                    },
                    {
                        "name": "楼梯",
                        "kind": "stair",
                        "x": -1.475,
                        "z": -2.75,
                        "w": 2.35,
                        "d": 4.0
                    }
                ],
                "fixed": {
                    "buildingId": "C-05",
                    "sourcePage": 12,
                    "bounds": {
                        "minX": -6.25,
                        "maxX": -0.15,
                        "minZ": -5.25,
                        "maxZ": 5.25
                    },
                    "openings": [
                        {
                            "id": "C-05/3F/b/door-0",
                            "axis": "h",
                            "at": 0.75,
                            "center": -4.45,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "走廊",
                                "书房"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "C-05/3F/b/door-1",
                            "axis": "v",
                            "at": -2.65,
                            "center": 4.025,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "书房",
                                "私人休闲厅"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "C-05/3F/b/door-2",
                            "axis": "h",
                            "at": 0.75,
                            "center": -1.4,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "走廊",
                                "卫生间"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "C-05/3F/b/door-3",
                            "axis": "v",
                            "at": -2.65,
                            "center": 1.775,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "书房",
                                "卫生间"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "C-05/3F/b/door-4",
                            "axis": "h",
                            "at": 2.8,
                            "center": -1.4,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "私人休闲厅",
                                "卫生间"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "C-05/3F/b/door-5",
                            "axis": "h",
                            "at": -0.75,
                            "center": -4.45,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "走廊",
                                "客卧"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "C-05/3F/b/door-6",
                            "axis": "h",
                            "at": -3.1,
                            "center": -4.45,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "客卧",
                                "露台"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "C-05/3F/b/door-7",
                            "axis": "h",
                            "at": -0.75,
                            "center": -1.475,
                            "width": 2.17,
                            "height": 2.25,
                            "rooms": [
                                "走廊",
                                "楼梯"
                            ],
                            "kind": "opening"
                        }
                    ],
                    "stair": {
                        "id": "C-05/b/stair",
                        "x": -1.4749999999999999,
                        "z": -2.75,
                        "w": 2.35,
                        "d": 4.0,
                        "rise": null,
                        "drop": 3,
                        "front": -0.75,
                        "back": -4.75,
                        "landing": 0.72,
                        "rearLanding": 0.8,
                        "gap": 0.14
                    },
                    "entry": {
                        "x": -3.4,
                        "z": 5.5,
                        "width": 1.3,
                        "spawnZ": 4.53
                    }
                }
            },
            {
                "id": "a",
                "name": "右户 01",
                "rooms": [
                    {
                        "name": "走廊",
                        "kind": "hall",
                        "x": 3.2,
                        "z": 0.0,
                        "w": 6.1,
                        "d": 1.5
                    },
                    {
                        "name": "书房",
                        "kind": "study",
                        "x": 1.975,
                        "z": 3.0,
                        "w": 3.65,
                        "d": 4.5
                    },
                    {
                        "name": "私人休闲厅",
                        "kind": "family",
                        "x": 5.025,
                        "z": 4.025,
                        "w": 2.45,
                        "d": 2.45
                    },
                    {
                        "name": "卫生间",
                        "kind": "bath",
                        "x": 5.025,
                        "z": 1.775,
                        "w": 2.45,
                        "d": 2.05
                    },
                    {
                        "name": "客卧",
                        "kind": "bedroom",
                        "x": 1.975,
                        "z": -1.925,
                        "w": 3.65,
                        "d": 2.35
                    },
                    {
                        "name": "露台",
                        "kind": "terrace",
                        "x": 1.975,
                        "z": -4.175,
                        "w": 3.65,
                        "d": 2.15
                    },
                    {
                        "name": "楼梯",
                        "kind": "stair",
                        "x": 4.975,
                        "z": -2.75,
                        "w": 2.35,
                        "d": 4.0
                    }
                ],
                "fixed": {
                    "buildingId": "C-05",
                    "sourcePage": 12,
                    "bounds": {
                        "minX": 0.15,
                        "maxX": 6.25,
                        "minZ": -5.25,
                        "maxZ": 5.25
                    },
                    "openings": [
                        {
                            "id": "C-05/3F/a/door-0",
                            "axis": "h",
                            "at": 0.75,
                            "center": 1.975,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "走廊",
                                "书房"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "C-05/3F/a/door-1",
                            "axis": "v",
                            "at": 3.8,
                            "center": 4.025,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "书房",
                                "私人休闲厅"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "C-05/3F/a/door-2",
                            "axis": "h",
                            "at": 0.75,
                            "center": 5.025,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "走廊",
                                "卫生间"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "C-05/3F/a/door-3",
                            "axis": "v",
                            "at": 3.8,
                            "center": 1.775,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "书房",
                                "卫生间"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "C-05/3F/a/door-4",
                            "axis": "h",
                            "at": 2.8,
                            "center": 5.025,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "私人休闲厅",
                                "卫生间"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "C-05/3F/a/door-5",
                            "axis": "h",
                            "at": -0.75,
                            "center": 1.975,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "走廊",
                                "客卧"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "C-05/3F/a/door-6",
                            "axis": "h",
                            "at": -3.1,
                            "center": 1.975,
                            "width": 1.05,
                            "height": 2.25,
                            "rooms": [
                                "客卧",
                                "露台"
                            ],
                            "kind": "opening"
                        },
                        {
                            "id": "C-05/3F/a/door-7",
                            "axis": "h",
                            "at": -0.75,
                            "center": 4.975,
                            "width": 2.17,
                            "height": 2.25,
                            "rooms": [
                                "走廊",
                                "楼梯"
                            ],
                            "kind": "opening"
                        }
                    ],
                    "stair": {
                        "id": "C-05/a/stair",
                        "x": 4.975,
                        "z": -2.75,
                        "w": 2.3500000000000005,
                        "d": 4.0,
                        "rise": null,
                        "drop": 3,
                        "front": -0.75,
                        "back": -4.75,
                        "landing": 0.72,
                        "rearLanding": 0.8,
                        "gap": 0.14
                    },
                    "entry": {
                        "x": 3.6,
                        "z": 5.5,
                        "width": 1.3,
                        "spawnZ": 4.53
                    }
                }
            }
        ]
    }
};
export const samplePlan = (id, floor) => SAMPLE_PLANS[id + "|" + floor];
