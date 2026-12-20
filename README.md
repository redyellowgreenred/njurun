# 南大酷跑

七点五十九分，从宿舍赶去上早八。走校门，还是走校巴车顶？

[在线试玩 · 稳定版](https://redyellowgreenred.github.io/njurun/)　[性能对照](docs/performance.md)　[结算与恢复演练](docs/reliability.md)　[设计记录](docs/design.md)

<img src="docs/screens/home.png" width="23%" alt="宿舍出发"> <img src="docs/screens/run.png" width="23%" alt="仙林雪景"> <img src="docs/screens/gulou.png" width="23%" alt="鼓楼南园"> <img src="docs/screens/finish.png" width="23%" alt="迟到结算">

手机左右滑动换道，上滑起跳，下滑翻滚。电脑可用方向键。仙林的长直道适合跨车连跳，鼓楼从南园穿过汉口路，沿坡道上北大楼草坪。截图取自本分支离线实测，线上保留当前稳定版。

## 一场跑酷怎样运行

```mermaid
flowchart LR
 Pages[GitHub Pages] --> App[浏览器入口]
 App --> Campus{所选校区}
 Campus --> X[仙林]
 Campus --> G[鼓楼]
 X --> Render[Three.js 分块场景]
 G --> Render
 Input[触屏和键盘] --> Sim[本地游戏逻辑]
 Sim --> Render
 Sim --> Queue[本地待同步记录]
 Queue --> Fn[CloudBase 云函数]
 Fn --> DB[(PostgreSQL)]
 DB --> Rank[分校区个人纪录和共用钱包]
```

地图参考校方平面图和 [OpenStreetMap 贡献者](https://www.openstreetmap.org/copyright) 提供的路网，采用 ODbL。路线含共用路段，长度按游戏距离计算。建筑与高差按跑酷视角调整。

## 开放后的第一个完整观察窗口

2026 年 12 月 16 日 05:42 至 18 日 05:42（北京时间），2,058 个账号共发起 20,316 局，其中 515 个账号至少开局 10 次。数据来自历史对局记录，跨备份按开局凭据去重。账号可能包含匿名身份，开局也包含中途退出。玩家明细留在私有环境。

## 本地验证

本仓库提供静态发行物、此次前端改动的可读差异和测量工具。在线地址连接正式服务，本地检查请使用隔离脚本，避免产生真实对局。

```sh
node tests/render.mjs
node tools/release.mjs 0d46910 /tmp/njurun-preview
```

浏览器对照见性能报告。数据库压测依赖私有服务端工程和隔离夹具，公开保留脚本与汇总结果。游戏由南京大学学生策划、测试和运营，开发中使用 OpenAI Codex 辅助实现、调试与回归。
