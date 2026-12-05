# 星图手记 STARLOG

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/kornztt/best-space-exploration-game/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/kornztt/best-space-exploration-game/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

深空勘测游戏：驾驶勘测船「鹞鹰号」，在手绘星图风格的长庚星域里航行、
扫描、登陆、采集，把每次发现写进船长手记，回灯塔站补给升级，
最终绘完 8 颗星球的完整星图。

## 玩法

- **WASD / 方向键**：推进转向（牛顿漂移，推进烧燃料）；**S** 减速
- **E**：扫描最近的星球，弹出真实感天文数据卡，写进船长手记
- **F**：登陆采集（5 秒，需要先扫描）
- **Q**：靠近灯塔站时停靠：加油、修船、卖矿、升级
- **P**：暂停 · **M**：音效开关
- 胜利：勘测全部 8 颗星球、写满 12 条手记
- 失败：燃料耗尽漂流，或船体归零；小行星带和太阳风暴都会伤船
- **星鲸**：一头金色的星座鲸在附近伴航，靠近它的眼睛就能写下一次「星鲸目击」（+15 信用点）；勘测过的星球之间会连起金色的星图线，顶栏的星座丝带实时显示 8 颗星的勘测进度

## 结构

- `game/index.html` + `game/style.css`：界面（顶栏 / 船况登记簿 / 星图 / 船长手记 / 操作栏）
- `game/src/config.js`：数值与 8 颗星球的天文数据
- `game/src/galaxy.js`：按种子生成星域（星空、轨道、陨石带、异象、灯塔站）
- `game/src/ship.js`：飞船物理（推进、漂移、燃料、船体）
- `game/src/log.js`：船长手记
- `game/src/economy.js`：灯塔站经济（加油、修理、卖矿、升级）
- `game/src/render.js`：手绘星图渲染（墨蓝底、羊皮纸线、虚线轨道、罗盘玫瑰）
- `game/src/audio.js`：WebAudio 合成音效，无音频文件
- `game/src/input.js`：键盘输入
- `game/src/main.js`：状态机、主循环、HUD、停靠菜单
- `game/src/shots.js`：截图场景（自动驾驶真实游玩推进）
- `main.ts`：把 `game/` 与 `screenshots/` 交到 `/output` 并写 `dossier.json`
- `DESIGN.md`：10 个真实参照、3 稿设计、陌生人评委打分

## 本地运行

```sh
node serve.ts          # 打开 http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

比赛：make.fun `best-space-exploration-game-20261204-1200`（$175，前 50 名分）。
