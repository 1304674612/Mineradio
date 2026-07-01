# Mineradio for macOS

![Mineradio 暗场启动页](./docs/assets/readme/cinema-beat-smoke.png)

macOS 沉浸式音乐播放器，把天气电台、搜索播放、歌词舞台、粒子视觉和 3D 歌单架组合成一个更接近现场感的私人音乐空间。

> 基于 [XxHuberrr/Mineradio](https://github.com/XxHuberrr/Mineradio) v1.1.1 的 macOS 深度优化版本。

## 下载

| 下载入口 | 链接 |
| --- | --- |
| GitHub Release | [v1.1.1 macOS](https://github.com/1304674612/Mineradio/releases/tag/v1.1.1) |

## macOS 专属功能

| 功能 | 说明 |
| --- | --- |
| 菜单栏迷你播放器 | 菜单栏图标，点击弹出播放控制 |
| Dock 右键菜单 | 右键 Dock 图标快速切歌 |
| 媒体键 | F7/F8/F9 控制播放 |
| 原生全屏 | Space 过渡动画，红绿灯按钮 |
| 10 段均衡器 | 流行/摇滚/爵士/古典等 8 种预设 |
| 定时停止 | 15/30/45/60 分钟自动暂停 |
| 本地音频 | 播放本地 MP3/FLAC/WAV/AAC/OGG |
| Last.fm 记录 | 自动记录听歌历史 |
| 悬浮歌词窗 | 始终置顶的迷你歌词窗口 |
| 防 App Nap | 播放时不休眠 |

## 安装

1. 下载 `Mineradio.dmg`
2. 双击打开，拖到 `/Applications`
3. 首次启动：**右键 → 打开**（未签名应用需手动放行）

## 开发

```bash
npm install
npm start
npm run build
```

## 致谢

- [XxHuberrr/Mineradio](https://github.com/XxHuberrr/Mineradio) — 原始 Windows 版本
- 本项目为 macOS 独立分支，不与上游合并
