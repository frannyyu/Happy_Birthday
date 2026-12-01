# 🎂 生日星光邮局 · Birthday Starlight Post

以复古火漆信封、3D 抽象星光粒子生日蛋糕、**Tone.js 多层次声效**与「神秘礼物」惊喜揭幕打造的生日祝福网页。纯静态零依赖架构，**所有资源本地自托管（含 `vendor/Tone.js`），针对华为手机（鸿蒙 / EMUI 华为浏览器与微信）深度丝滑适配，原生支持 GitHub Pages 一键部署**。

---

## ✨ 特色亮点

1. **复古火漆拆封仪式**：暖米色肌理信笺、蕾丝波浪封口与立体火漆蜡封，点击后触发 Tone.js 拆封纸张摩擦声与竖琴星光琶音，柔和转场进入星空。
2. **3D 抽象粒子星光生日蛋糕**：金色彗星伴随星尘上升音效螺旋勾勒出三层悬浮抽象星光蛋糕、流动光丝糖霜与五支发光烛火，绽放星芒与柔和烟火声效；轻触蛋糕可撒落星光并奏出五声音阶八音盒星点。
3. **Tone.js 专业声效与背景音乐（`./vendor/Tone.js`）**：
   - 内置 `Tone.js` 合成器、空间混响（Reverb）与乒乓延迟（PingPongDelay），完整编排温柔八音盒《生日快乐》变奏曲。
   - 每个互动均配独立声效：蜡封拆封、粒子螺旋上升、顶端星芒绽放、远景烟火绽放、许愿流星、翻开信笺纸声、神秘礼物缎带解封与惊喜和弦。
4. **三大底部互动徽章（中间「生日来信」主视觉突出）**：
   - **许愿工坊**（左）：输入生日愿望，化作流星挂上 3D 蛋糕周围环绕。
   - **生日来信**（中 · 主角焦点）：尺寸更大、带金色旋转星光光环与悬浮「有一封专属来信 · 点击拆阅 ✦」气泡提示，点开展现火漆信笺与温柔打字机动画。
   - **神秘礼物**（右）：点开后先呈现丝绒金缎带神秘礼幕，点击拆开伴随惊喜声效与烟火揭晓你放在 `images/` 中的专属抽象画作（支持任意比例完整展示与点击放大全图查看）。
5. **右上角一键「保存画面」高清导出 & 华为手机丝滑适配**：
   - 主舞台右上角提供 **「✦ 保存画面」** 按钮，将此刻的 3D 抽象星光蛋糕、夜空烟火与点亮星愿无遮挡合成为高清纪念图，支持 **竖版壁纸 (9:16)** 与 **横版纪念图 (16:10)** 一键切换。
   - 专为华为手机（鸿蒙 / 华为浏览器 / 微信内置浏览器）优化：扁平化兼容 CSS、`vh + dvh` 双视口回退、动态移动端粒子密度与 GPU 零卡顿渲染、切后台自动节能暂停、支持华为手机／微信**直接长按预览图保存到相册**。

---

## 📝 如何自定义祝福语与替换「神秘礼物」图片

只需编辑根目录的 [`config.js`](./config.js)：

- **更换神秘礼物图片**：
  1. 把你设计好的正式图片放进 `images/` 文件夹（例如 `images/mum-gift.png`），或直接覆盖 `images/sample.png`。
  2. 在 `config.js` 的 `mysteryGift` 区块修改 `imageUrl` 与图片配文 `caption`：
     ```js
     mysteryGift: {
       imageUrl: './images/sample.png', // 改成你的图片路径，支持 png/jpg/webp/gif
       caption: '锵锵！献上这张限量版专属抽象大作……',
       useRevealCurtain: true,          // true = 点击拆礼幕后揭晓图片；false = 点开直接显示图片
     }
     ```
- **编辑个人称呼、信封风格与祝福长信**：修改 `recipient`、`sender`、`theme`、`letter.paragraphs`、`wishes.initialWishes`。
- **调整声音与自定义背景音乐**：在 `music` 区块可独立开关背景音乐（`musicEnabled`）或 Tone.js 声效（`sfxEnabled`），也可填入 `customAudioUrl: './assets/bgm.mp3'` 改播自己的音乐文件。

---

## 🚀 三步部署到 GitHub Pages

本项目已含 `.nojekyll` 且全数使用相对路径（`./...`），无需任何构建工具：

1. 在 GitHub 创建仓库并推送代码至 `main` 分支（`.gitignore` 已默认忽略 `sourceReference/` 参考视频）：
   ```bash
   git init
   git add .
   git commit -m "feat: birthday starlight post with Tone.js SFX, mystery gift, and poster export"
   git branch -M main
   git remote add origin https://github.com/<你的账号>/<仓库名>.git
   git push -u origin main
   ```
2. 进入仓库 **Settings → Pages**。
3. **Source** 选 **Deploy from a branch**，Branch 选 **`main`** 与 **`/ (root)`**，点 **Save**。
4. 约 1 分钟即可获得 `https://<你的账号>.github.io/<仓库名>/`，直接分享到微信或华为浏览器打开即可！
