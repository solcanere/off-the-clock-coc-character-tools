# 「非营业时间」 · COC 角色卡工作台

由原来的单文件 HTML v3 重构而来。三个功能（车卡指南、导入 Discord、成长数据回传）及原来的 hash 导航均保留。使用原生 HTML / CSS / JavaScript ES Modules，无前端框架、无运行时第三方依赖、无后端。角色资料仅在浏览器内处理。

## 快速开始

解压项目，在 VS Code 打开整个 `coc-character-tool` 文件夹。

在该文件夹的终端中运行：

```sh
python3 -m http.server 8000
```

Windows 可用 `py -m http.server 8000`；也可用 VS Code 的 Live Server。浏览器访问 <http://localhost:8000>。因为采用 ES Modules，直接双击 `index.html`（file://）不是受支持的预览方式。服务器只是读取本地静态文件，不会接收角色数据；如需限制到本机网络接口，可使用 `python3 -m http.server 8000 --bind 127.0.0.1`。

## 我想修改什么？

| 内容 | 编辑位置 |
| --- | --- |
| 首页文案 | `src/pages/home.html` |
| 车卡指南的布局、进度和导航 | `src/pages/guide.html` |
| 指南正文（一个页面一个文件，按数字排序） | `src/pages/guide/` |
| 指南的互动示例回复、固定属性样例 | `assets/js/data/guide-content.js` |
| 导入 Discord 页面文案 | `src/pages/import.html` |
| 成长回传页面文案 | `src/pages/growth.html` |
| 导航栏、页尾 | `src/layout.html` |
| 全站配色、字体、布局、角色卡样式 | `assets/css/base.css` |
| 指南视觉样式 | `assets/css/guide.css` |
| 成长回传的追加样式 | `assets/css/growth.css` |
| 图片预览样式 | `assets/css/png.css` |
| 成长回传的技能模板、别名 | `assets/js/data/growth-defaults.js` |
| 角色字段名称、备注映射 | `assets/js/data/character-fields.js` |
| 导入 Craft JSON 与校验 | `assets/js/core/craft-import.js` |
| 生成 HKTRPG 指令及分段 | `assets/js/core/hktrpg-commands.js` |
| 解析 .ch showall | `assets/js/core/hktrpg-parser.js` |
| 成长数据合并及导出 JSON | `assets/js/core/growth-model.js` |
| PNG 图像内容和绘制 | `assets/js/core/png-export.js` |
| 三个页面的按钮、交互、暂存状态和动态提示 | `assets/js/features/` |

### 指南 15 页

| 文件 | 标题 |
| --- | --- |
| 01-intro.html | 第一次跑团，你需要做什么？ |
| 02-ask-kp.html | 先问 KP，再车卡 |
| 03-occupations.html | 选一个容易开始的职业 |
| 04-motivation.html | 让角色有一个行动理由 |
| 05-attributes.html | 认识八项基础属性 |
| 06-attribute-generation.html | 选择一种属性生成方式 |
| 07-age.html | 年龄修正 |
| 08-derived-stats.html | 计算 HP、SAN、MP 和幸运 |
| 09-skill-basics.html | 先理解技能数值 |
| 10-occupation-budget.html | 确定职业技能和预算 |
| 11-occupation-points.html | 把职业点用在真正需要的地方 |
| 12-interest-points.html | 用兴趣点补足角色 |
| 13-credit-and-items.html | 信用评级与随身物品 |
| 14-background.html | 背景栏目只写几句话 |
| 15-checklist.html | 最后检查，准备开始跑团 |

### 修改 HTML 后重新生成

根目录的 `index.html` 是发布产物，由 Python 脚本组合 layout、页面和 15 个指南片段。**不要直接编辑 index.html**，下一次构建会覆盖它。

```sh
python3 scripts/build.py
```

修改 `src/` 后运行以上命令，再刷新浏览器。改 CSS 或 JS 不需要构建，直接刷新即可。添加指南页时，复制一个 article 文件并用数字前缀指定顺序；保留 `guide-slide`、`data-chapter` 和 `data-short` 等属性。不随意修改现有元素的 id，因为交互脚本依赖它们。

脚本使用 Python 标准库，无需 pip install。构建后的 index.html 已包含在仓库中，GitHub Pages 不需要运行 Python。

## GitHub Pages 发布

1. 创建 GitHub repository，将本文件夹**内部**所有项目文件上传到仓库根目录（不要额外套一层文件夹）。
2. 保留根目录的 `.nojekyll`、`index.html` 和 `assets/`。
3. 在仓库 Settings → Pages 中选择 Deploy from a branch，分支 main（或实际默认分支），目录 /(root)。
4. 保存并等待 GitHub Pages 生成链接。
5. 后续改完源码后，如果改了 HTML，先构建，再提交源码和生成的 index.html。仅改 CSS/JS 时直接提交即可。

所有站内静态资源使用相对路径，兼容部署在 GitHub Pages 项目子路径下。三个入口仍然是 `#guide`、`#import`、`#growth`，切换入口不会主动刷新页面。用户上传的角色 JSON、粘贴内容和生成的 PNG 不应提交到 GitHub。

## 开发结构

- `src/`：HTML 的唯一可编辑源码。
- `assets/css/`：按主题划分样式，链接顺序与原版一致。
- `assets/js/data/`：字段映射、技能模板、指南示例。
- `assets/js/core/`：转换、解析、校验、PNG 等可复用逻辑。
- `assets/js/features/`：各功能的 DOM 事件与独立状态。
- `assets/js/main.js`：功能初始化和 hash 路由。
- `scripts/build.py`：生成发布入口。
- `tests/`：纯逻辑测试和匿名测试数据。

## 测试

Node.js 支持原生 test runner 的版本（推荐 20 或更新）：

```sh
npm test
python3 scripts/build.py --check
```

不需要 npm install。测试覆盖 SAN 修正、技能预算、HKTRPG 长指令分段、带/不带原始 JSON 的成长数据转换、非法输入。重构时还核对了原版与新版页面元素属性，以及同一测试输入的指令与成长 JSON 一致性，并用模拟 DOM 检查主要交互路径。真实浏览器的端到端测试尚未完成（执行环境缺少可运行的浏览器）；发布前建议实际试跑三步，以及 PNG 下载、复制功能和手机布局。未用真实 Discord Bot 或 Cthulhu Craft 网站进行联调。

## 隐私与限制

没有将角色卡上传到任何服务的逻辑。静态站本身需从 GitHub Pages 或本地静态服务器加载。外部规则和车卡工具链接仅在用户主动点击时访问；剪贴板、图片下载等功能仍受浏览器权限约束。原始规则、转换算法未有意修改；这次主要拆分代码结构及调整“离线单文件”相关描述。
