# Brandy collector — dynamic liquid test V3
仅用于 lab/cabinet/ 测试。新生成空瓶母版，非 V1 原瓶像素级复原；三张新图层彼此严格对位。400×640，baseline_y=580。
保留 skins 原字符串映射；dynamic.collector.brandy 为建议扩展字段，需 Claude 接入。渲染顺序 empty → liquid（按剩余容量对应的 y 裁切，上方透明）→ front。0% 时完全隐藏 liquid。volume_to_y 是按瓶身近似旋转体截面积估计的 0–100% 查表，非实际 Regency 容量标定。使用最近项或插值。可选在液面位置按遮罩横截面加入极细椭圆高光，禁止灰化酒标或瓶身。
brandy.webp 是满瓶静态回退；数字和进度条始终以实际库存为准。此包只覆盖 collector/brandy，不能覆盖 kawaii 或其他品类。新瓶型尚未获得用户审美验收。正式网页不改。
