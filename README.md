# 颐和园 · 踏雪寻幽

Three.js 3D 冬雪颐和园交互体验（含 Blender 精雕模型、4K HDRI 天空、冰下深水生态、第三人称 Q 版角色与多时段光影）。

- **在线体验**：https://garye42854-sudo.github.io/summer-palace-snow/
- **操作**：`WASD` 漫步 · `Shift` 疾行 · `V` 蹲姿 · `T` 第一/第三人称 · `1-4` 切换天时 · `E` 交互 · `G` 烟花 · `L` 宫灯 · `Tab` 舆图 · `P` 摄影 · `Q` 画质切换

## 本地运行

ES module + importmap 在 `file://` 下会被 CORS 拦截，必须起静态服务器：

```bash
python3 -m http.server 8000
# 打开 http://localhost:8000
```

## 说明

- 资产约 134MB（GLB 模型 + HDRI + PBR 贴图），首次加载较慢，建议桌面 Chrome / Edge 并开启硬件加速；卡顿时按 `Q` 切流畅画质。
- PBR 贴图与 HDRI 来自 Poly Haven（CC0）。
