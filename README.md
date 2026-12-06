# 关系五维

移动端优先的简体中文静态测评站：用公有领域 **IPIP-50** 大五人格问卷 + 8 道情境题，在浏览器本地计分并立即生成完整「关系五维」报告，可保存适合手机分享的报告长图。

- **不上传答案、无后端、无账号**；完整报告测评后立即生成
- 不是心理诊断，不能预测关系成败；不是官方 NEO 量表
- **示例报告**可免费查看；**完整测评**需兑换码（小红书个人售卖发货）。静态站前端校验哈希，**不能**在服务端标记「已使用」，码可被转发——不要假装成一次一码

## 本地运行

```bash
npm install
npm run dev      # 开发预览
npm run build    # 产出 dist/
npm run preview  # 预览构建结果（默认 http://127.0.0.1:4173）
npm test         # 计分与兑换校验
npm run generate:codes -- --count 200  # 生成兑换码：哈希进仓库，明文写到仓库外
```

### 兑换码（重要）

- 仓库内只保存哈希：`src/data/redeemHashes.js`（由 `npm run generate:codes` 生成）
- **明文兑换码不得提交到本仓库**；生成脚本默认写到同级目录外的 `../guanxi-wuwei-secrets/redeem-codes-YYYYMMDD.txt`
- 校验逻辑见 `src/redeem.js`：规范化为 `GXW-XXXX-XXXX` 后做 SHA-256（带固定前缀），再与哈希表比对
- 这一版是纯静态前端校验：**无法**服务端核销或作废；适合个人售卖冷启动，不适合当成防转发的一次一码系统
- 更新码表后需重新 `build` / push，GitHub Pages 部署完成后新码才生效；旧哈希被覆盖则旧码失效


## 部署到公网（纯静态）

`npm run build` 后，把 **`dist/` 目录**整份上传到任意静态托管即可，**不需要 Node 服务或后端**。

### Cloudflare Pages

1. 把本仓库推到 GitHub / GitLab
2. Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git
3. Build command: `npm run build`
4. Build output directory: `dist`
5. 保存并部署；之后每次 push 会自动构建

或用 Wrangler 直接上传已构建产物：

```bash
npm run build
npx wrangler pages deploy dist --project-name=guanxi-wuwei
```

### Netlify

本仓库根目录已含 `netlify.toml`。连接仓库后：

- Build command: `npm run build`
- Publish directory: `dist`

或拖拽上传：把本地 `dist/` 拖到 [Netlify Drop](https://app.netlify.com/drop)。

### GitHub Pages

1. 仓库 Settings → Pages → Source: GitHub Actions（或 Deploy from branch）
2. 若站点地址为 `https://<user>.github.io/<repo>/`，构建前设置 base：

```bash
# vite.config.js 里把 base 改成 '/<repo>/' 后：
npm run build
```

3. 把 `dist/` 内容推到 `gh-pages` 分支，或使用官方 `actions/upload-pages-artifact` workflow。

示例 workflow（`.github/workflows/pages.yml`）：

```yaml
name: Deploy Pages
on:
  push:
    branches: [main]
permissions:
  contents: read
  pages: write
  id-token: write
concurrency:
  group: pages
  cancel-in-progress: true
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
      - run: npm ci
      - run: npm run build
      - uses: actions/upload-pages-artifact@v3
        with:
          path: dist
  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - id: deployment
        uses: actions/deploy-pages@v4
```

> 若 Pages 站点在子路径（`/<repo>/`），请在 `vite.config.js` 设置 `base: '/<repo>/'` 后再构建。

### 其它静态主机

Vercel、对象存储 + CDN、Nginx / Caddy 静态目录等均可：只需把 `dist/` 作为网站根目录。单页应用无服务端路由，默认即可。

## 题源与许可

| 部分 | 说明 |
|------|------|
| IPIP-50 英文原题与 key | [ipip.ori.org](https://ipip.ori.org/New_IPIP-50-item-scale.htm)，公有领域；计分见 [Scoring Instructions](https://ipip.ori.org/newScoringInstructions.htm) 与 [Big Five keys](https://ipip.ori.org/newBigFive5broadKey.htm) |
| 理论 | 大五人格 / Goldberg (1992) |
| 中文题目 | 本产品根据英文原题自译，**不是** NEO 中文版权译本 |
| 本仓库代码 | MIT |

## 计分规则（官方）

- 5 点量表：非常不准确=1 … 非常准确=5
- **+keyed**：按 1–5 计；**-keyed**：反向为 5–1
- 每个因子 10 题求和，分数范围 **10–50**（报告条形图中点为 30，表示量表位置，**不是**常模百分位）

### 可重复校验夹具

对全部 50 题统一作答时，期望总分如下（已写入 `src/scoring.test.js`）：

| 统一作答 | E | A | C | ES | O |
|----------|---|---|---|----|---|
| 全部 5（非常准确） | 30 | 34 | 34 | 18 | 38 |
| 全部 1（非常不准确） | 30 | 26 | 26 | 42 | 22 |
| 全部 3（不确定） | 30 | 30 | 30 | 30 | 30 |

说明：情绪稳定（ES）官方 key 中仅题 9、19 为 +，其余 8 题为 −，因此「全选非常准确」时 ES 会偏低——这与官方 keying 一致，不是实现错误。

## 报告如何生成

- **相处关键词**：取相对中点 30 偏离最大的 2–3 个维度，用规则表匹配称呼（例如情绪稳定偏低 + 宜人性偏高 →「高敏感的温和派」）
- **三条建议**：按情境题第 3 题（卡点）与第 8 题（希望建议帮什么）查表；若第 2 题选「还没有具体对象…」，建议改写为面向自己的模式
- **报告长图**：报告页「保存报告图」用浏览器端 html2canvas 生成 PNG（关键词、五维分数、靠近/冲突/承诺、三条建议、免责声明），不上传答案

## 流程

首页 → 8 道情境题（文案固定）→ 50 道 IPIP（每页 5 题）→ 完整报告（可保存长图 / 打印）
