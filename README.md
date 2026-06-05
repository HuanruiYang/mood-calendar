# Mood Calendar 情绪日历 H5

这是一个根据“AI + 心理”产品设计板块修改后的 H5 情绪日历 MVP，适合课程展示或产品原型验证。

## 已调整内容

- 首页改为治愈系莫兰迪色系，并加入“今日正向练习”轻量心理自助小浮窗
- 打卡页改为居中卡片式表单，心情评分与睡眠时长均使用滑块
- 新增自定义压力源输入框
- 新增“清空当前填写”按钮
- 情绪日历加入本周 / 本月 / 全年 / 全部筛选 Tab
- 情绪卡片顶部使用马卡龙情绪色条
- 数据看板调整为更轻量的统计卡片、柔和折线图和圆角进度条
- AI 月报支持通过 Vercel 后端接口调用硅基流动 API，也保留“生成本地月报 Prompt”和“生成模拟月报”两种备用展示方式

## 功能

- 首页介绍
- 今日情绪打卡
- 浏览器本地保存记录 localStorage
- 情绪日历卡片和时间筛选
- 数据看板：记录天数、平均心情、高频情绪、主要压力源、趋势图、情绪分布
- AI 月报 Prompt 生成、复制、本地模拟报告，以及硅基流动 API 自动生成报告
- 部署后可自行生成二维码，用于海报、PPT 或微信群展示
- 简单危机关键词提醒

## 本地运行

直接双击 `index.html` 打开即可。

或者用 VS Code 的 Live Server 插件打开。

## 本地调试 AI 月报

直接双击 `index.html` 可以使用打卡、日历、看板、Prompt 和模拟月报功能。

但是“生成 AI 月报”按钮需要访问 `/api/monthly-report` 后端接口。这个接口部署在 Vercel 后才能正常工作；如果本地直接双击打开，AI 月报会提示接口不可用，这是正常现象。

## 部署成 H5 网站并接入硅基流动 API

推荐使用 Vercel + GitHub：

1. 把整个文件夹上传到一个 GitHub 仓库，文件结构需要保留：
   - `index.html`
   - `styles.css`
   - `app.js`
   - `api/monthly-report.js`
2. 登录 Vercel，选择 Import Git Repository。
3. 选择这个 GitHub 仓库。
4. Framework Preset 选择 Other 或保持默认。
5. 在 Environment Variables 中新增：
   - `SILICONFLOW_API_KEY`：填写你的硅基流动 API Key
   - `SILICONFLOW_MODEL`：可选，默认是 `deepseek-ai/DeepSeek-V3`
6. 点击 Deploy。
7. 部署完成后打开网站，先添加几条本月情绪记录，再进入“AI月报”页面点击“生成 AI 月报”。

部署后获得公开链接，再用二维码工具生成二维码。

## 注意

这个版本的数据保存在用户自己的浏览器本地，不会上传服务器。适合演示，不适合多人正式使用。

正式产品升级建议：

- 接 Supabase / Airtable 保存数据
- 加登录系统
- 接硅基流动 API 自动生成月报
- 加隐私政策和安全说明
- 完善危机响应逻辑
