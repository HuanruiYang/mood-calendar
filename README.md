# 情绪日历 · Mood Calendar

考试周里，睡得少的那几天，心情评分也更低吗？这款面向大学生的移动网页把睡眠、情绪和压力来源记在一起，让使用者可以回看每天的记录，再结合整月趋势做自我复盘。

[在线体验](https://mood-calendar-nine.vercel.app) · [本地运行](#本地运行)

## 用一条虚构记录试一遍

1. 打开「情绪打卡」，选择心情 7 分、睡眠 7 小时、主要情绪「平静」、压力来源「学业」。
2. 保存后，在「情绪日历」找到这一天，再打开「数据看板」查看平均心情和压力来源。多记录几天后，可以对照趋势和当天的文字记录。
3. 进入「AI 月报」，先生成本地提示词，检查汇总内容。也可以选择模拟月报，预览报告结构。

<img src="docs/checkin.png" width="320" alt="移动端情绪打卡页，包含心情评分和睡眠时长滑块">

## 数据如何进入月报

浏览器用 localStorage 保存打卡记录，并计算平均分、情绪分布和高频压力来源。基础统计无需调用模型。选择在线生成时，网页会通过 Vercel 后端请求硅基流动 API。体验时请使用虚构数据，避免填写可识别个人身份的信息。

趋势只供自我观察，无法证明睡眠和情绪存在因果关系。月报不提供心理诊断或治疗建议。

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

清除浏览器数据可能导致记录丢失。在线月报涉及外部服务，演示时可选择本地模拟。

正式产品升级建议：

- 接 Supabase / Airtable 保存数据
- 加登录系统
- 加隐私政策和安全说明
- 完善危机响应逻辑
