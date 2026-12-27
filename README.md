# AI Companion World（小夏 · 跨世界互动剧场）

请先阅读完整交接文档：[HANDOFF.md](HANDOFF.md)。

## 目录结构
- `HANDOFF.md` — 完整项目愿景、V2/V3 进展总结、用户实机反馈与云端下一步建议
- `v2-shinkai-room/` — V2 新海诚夏日和室坐桌互动与门帘换装（含 `film.html`、`shinkai_room_v2_seated.mp4`、32 张关键帧/遮罩、音频母带与时间轴）
- `v3-2d-rig-vs-hd2d/` — V3 60fps 双形态原型（形态一 2D 多层视差 vs 形态二 2.5D Three.js 纵深剧场，已离线内置 Three.js r170 与 7 组精绘透明部件）
- `feedback-screenshots/` — V3 实机拼接问题截图与精绘部件总览图（云端迭代必看避坑参考）

## 快速本地/云端预览
- **V2 互动页**：`cd v2-shinkai-room && python3 -m http.server 4189` → 打开 `http://127.0.0.1:4189/film.html`
- **V3 双形态对比页**：`cd v3-2d-rig-vs-hd2d && node serve.mjs` → 打开 `http://127.0.0.1:4188/`
