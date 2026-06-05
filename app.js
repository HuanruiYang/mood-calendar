const STORAGE_KEY = "mood-calendar-records-v2";
let currentFilter = "week";

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => Array.from(document.querySelectorAll(selector));

const tasks = [
  "闭眼深呼吸三次。",
  "给桌上的植物浇点水。",
  "把手机放下，安静坐 1 分钟。",
  "写下今天一个值得感谢的小瞬间。",
  "站起来伸展肩颈 30 秒。",
  "给一位朋友发送一句问候。",
  "整理桌面上最显眼的一件小物品。"
];

const emotionColors = {
  "平静": "#cfe6d9",
  "开心": "#f5e6a8",
  "焦虑": "#e8d9de",
  "难过": "#d8e3ec",
  "愤怒": "#efcfc4",
  "疲惫": "#ded9d0",
  "孤独": "#dcd6ec",
  "麻木": "#dcdcdc",
  "压力大": "#e4d6cf",
  "期待": "#cfe4ee"
};

const $safe = (selector) => document.querySelector(selector);

function todayISO() {
  const d = new Date();
  const offset = d.getTimezoneOffset();
  const local = new Date(d.getTime() - offset * 60 * 1000);
  return local.toISOString().slice(0, 10);
}

function getRecords() {
  try {
    const v2 = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    const v1 = JSON.parse(localStorage.getItem("mood-calendar-records-v1")) || [];
    return v2.length ? v2 : v1;
  } catch (e) {
    return [];
  }
}

function saveRecords(records) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
}

function moodEmoji(score) {
  if (score <= 2) return "😭";
  if (score <= 4) return "😟";
  if (score === 5) return "😐";
  if (score <= 7) return "🙂";
  return "😄";
}

function moodClass(score) {
  if (score <= 4) return "low";
  if (score <= 6) return "mid";
  return "good";
}

function formatDate(iso) {
  const d = new Date(`${iso}T00:00:00`);
  return `${d.getMonth() + 1}月${d.getDate()}日`;
}

function countBy(records, key) {
  return records.reduce((acc, item) => {
    const value = item[key] || "未填写";
    acc[value] = (acc[value] || 0) + 1;
    return acc;
  }, {});
}

function topValue(obj) {
  const entries = Object.entries(obj);
  if (!entries.length) return "--";
  return entries.sort((a, b) => b[1] - a[1])[0][0];
}

function sortRecords(records) {
  return [...records].sort((a, b) => new Date(b.date) - new Date(a.date));
}

function filterRecords(records) {
  if (currentFilter === "all") return records;
  const now = new Date(`${todayISO()}T23:59:59`);

  return records.filter((r) => {
    const date = new Date(`${r.date}T00:00:00`);
    if (date > now) return false;

    if (currentFilter === "month") {
      return date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth();
    }

    if (currentFilter === "year") {
      return date.getFullYear() === now.getFullYear();
    }

    const start = new Date(now);
    start.setDate(now.getDate() - 6);
    return date >= start;
  });
}

function route() {
  const target = location.hash?.replace("#", "") || "home";
  $$(".page").forEach((page) => page.classList.remove("active"));
  const page = document.getElementById(target) || $("#home");
  page.classList.add("active");
  renderAll();
}

function renderCalendar() {
  const records = filterRecords(sortRecords(getRecords()));
  const list = $("#calendarList");
  const empty = $("#emptyState");
  if (!list || !empty) return;
  list.innerHTML = "";
  if (!records.length) {
    empty.style.display = "block";
    return;
  }
  empty.style.display = "none";
  records.forEach((r) => {
    const card = document.createElement("article");
    card.className = `day-card ${moodClass(r.score)}`;
    card.style.setProperty("--mood-color", emotionColors[r.emotion] || "#dbeee5");
    card.innerHTML = `
      <div class="day-top">
        <div>
          <div class="day-date">${formatDate(r.date)}</div>
          ${r.name ? `<div class="day-name">${escapeHTML(r.name)}</div>` : ""}
          <div class="tag-row"><span class="tag">${escapeHTML(r.emotion)}</span><span class="tag">${escapeHTML(r.stress)}</span>${r.sleep ? `<span class="tag">睡眠 ${escapeHTML(r.sleep)}h</span>` : ""}</div>
        </div>
        <div class="day-score">${moodEmoji(r.score)} ${r.score}</div>
      </div>
      <p>${escapeHTML(r.journal)}</p>
      ${r.smallWin ? `<p><strong>微小幸事：</strong>${escapeHTML(r.smallWin)}</p>` : ""}
    `;
    list.appendChild(card);
  });
}

function renderDashboard() {
  const records = sortRecords(getRecords());
  const count = records.length;
  const avg = count ? (records.reduce((sum, r) => sum + r.score, 0) / count).toFixed(1) : "--";
  $("#statDays").textContent = count;
  $("#statAvg").textContent = avg === "--" ? "--" : `${avg}分`;
  $("#statEmotion").textContent = topValue(countBy(records, "emotion"));
  $("#statStress").textContent = topValue(countBy(records, "stress"));
  $("#homeAvgScore").textContent = avg === "--" ? "--" : `${avg} 分`;
  if (records[0]) $("#homeTodayScore").textContent = `${moodEmoji(records[0].score)} ${records[0].score} 分`;
  renderTrendChart(records.slice().reverse().slice(-14));
  renderEmotionBars(records);
  renderMiniBars(records.slice().reverse().slice(-10));
}

function renderTrendChart(records) {
  const canvas = $("#trendChart");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = "#f8fbfc";
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "#e4ddd5";
  ctx.lineWidth = 1;
  for (let i = 1; i <= 10; i++) {
    const y = h - 45 - (i - 1) * ((h - 85) / 9);
    ctx.beginPath();
    ctx.moveTo(50, y);
    ctx.lineTo(w - 24, y);
    ctx.stroke();
  }
  ctx.fillStyle = "#7d736b";
  ctx.font = "16px sans-serif";
  if (!records.length) {
    ctx.fillText("暂无数据，完成一次打卡后会显示趋势。", 50, 180);
    return;
  }
  const xStep = (w - 92) / Math.max(records.length - 1, 1);
  const points = records.map((r, i) => ({
    x: 50 + i * xStep,
    y: h - 45 - (r.score - 1) * ((h - 85) / 9),
    record: r,
  }));
  const gradient = ctx.createLinearGradient(50, 0, w - 24, 0);
  gradient.addColorStop(0, "#8fbfd1");
  gradient.addColorStop(1, "#b8d8c8");
  ctx.shadowColor = "rgba(93,150,170,.25)";
  ctx.shadowBlur = 10;
  ctx.strokeStyle = gradient;
  ctx.lineWidth = 6;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  points.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
  ctx.stroke();
  ctx.shadowBlur = 0;
  points.forEach((p) => {
    ctx.fillStyle = "#8fbfd1";
    ctx.beginPath();
    ctx.arc(p.x, p.y, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#2f2925";
    ctx.font = "14px sans-serif";
    ctx.fillText(String(p.record.score), p.x - 4, p.y - 14);
  });
}

function renderEmotionBars(records) {
  const target = $("#emotionBars");
  if (!target) return;
  const counts = countBy(records, "emotion");
  const entries = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  const max = Math.max(...entries.map(([, v]) => v), 1);
  if (!entries.length) {
    target.innerHTML = `<p class="muted">暂无数据。</p>`;
    return;
  }
  target.innerHTML = entries.map(([name, value]) => `
    <div class="bar-row">
      <strong>${escapeHTML(name)}</strong>
      <div class="bar-track"><div class="bar-fill" style="width:${Math.round(value / max * 100)}%; background:linear-gradient(90deg, ${emotionColors[name] || "#8fbfd1"}, #8fbfd1)"></div></div>
      <span>${value}</span>
    </div>
  `).join("");
}

function renderMiniBars(records) {
  const target = $("#homeMiniBars");
  if (!target) return;
  target.innerHTML = "";
  const data = records.length ? records : [4, 6, 5, 7, 8, 6, 7].map((score, i) => ({ score, date: i }));
  data.forEach((r) => {
    const bar = document.createElement("div");
    bar.style.height = `${12 + r.score * 9}px`;
    target.appendChild(bar);
  });
}

function getMonthRecords() {
  const now = new Date(todayISO());
  return sortRecords(getRecords()).filter((r) => {
    const date = new Date(`${r.date}T00:00:00`);
    return date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth();
  }).reverse();
}

function summarize(records) {
  const count = records.length;
  const avg = count ? (records.reduce((sum, r) => sum + r.score, 0) / count).toFixed(1) : "--";
  return {
    count,
    avg,
    emotion: topValue(countBy(records, "emotion")),
    stress: topValue(countBy(records, "stress")),
  };
}

function buildMonthlyReportPrompt(records) {
  const lines = records.map((r) => `${r.date}｜心情${r.score}/10｜${r.emotion}｜压力来源：${r.stress}｜睡眠：${r.sleep || "未填"}小时｜日记：${r.journal}｜今日小事：${r.smallWin || "未填"}`);
  return `你是一个面向大学生的情绪日历反思助手。你不是心理医生，不能诊断疾病，也不能提供医疗建议。

请根据以下本月情绪记录，生成一份温和、支持性、非医疗性质的月度情绪总结。

要求：
1. 不要诊断抑郁症、焦虑症或任何心理疾病。
2. 不要说“你一定是”“你患有”这类表达。
3. 重点是观察情绪模式，而不是治疗。
4. 建议要轻量、具体、可执行，最好在 15 分钟内可以完成。
5. 如果记录中出现自伤、自杀或严重危险表达，请提醒用户立即联系可信任的人、当地紧急服务或专业心理支持。

请输出：
1. 本月情绪概览
2. 最常见的情绪
3. 主要压力来源
4. 一个可能的情绪模式
5. 本月值得肯定的地方
6. 下个月一个小目标
7. 一句温和鼓励

以下是我的情绪记录：
${lines.length ? lines.join("\n") : "暂无记录，请先完成几次情绪打卡。"}`;
}

function setReportStatus(message) {
  const status = $("#reportStatus");
  if (status) status.textContent = message || "";
}

function generatePrompt() {
  const prompt = buildMonthlyReportPrompt(getMonthRecords());
  $("#promptOutput").value = prompt;
  setReportStatus("已生成本地月报 Prompt，可复制或作为 API 调用内容。");
}

function generatePreview() {
  const button = $("#generatePreview");
  setReportStatus("");
  button.textContent = "AI正在深度思考中...";
  button.classList.add("is-loading");
  button.disabled = true;
  setTimeout(() => {
    const records = getMonthRecords();
    const s = summarize(records);
    const preview = records.length ? `【AI情绪深度月报｜本地模拟版】\n\n1. 本月情绪概览\n本月共记录 ${s.count} 天，平均心情为 ${s.avg}/10。整体记录显示，你已经开始用更稳定的方式观察自己的情绪变化。\n\n2. 高频情绪\n本月出现较多的情绪是「${s.emotion}」。这不代表固定结论，只说明它在已记录内容中更常被提到。\n\n3. 主要压力来源\n较常出现的压力来源是「${s.stress}」。后续可以继续观察它是否与睡眠、学习/工作节奏或人际互动有关。\n\n4. 可能的情绪模式\n当记录中出现压力源时，心情评分可能更容易下降；当你写下“今日小事”时，记录内容通常会更温和。\n\n5. 值得肯定的地方\n你愿意记录情绪本身，就是一种自我觉察。小事记录也能帮助你把注意力从压力中暂时移回可掌控的生活细节。\n\n6. 下个月一个小目标\n每天只花 1 分钟记录：心情分数 + 一个压力源 + 一件小事。不要追求完美，坚持轻量即可。\n\n7. 温和鼓励\n情绪不是需要被立刻解决的问题，它也可以先被看见、被理解、被慢慢整理。` : "暂无本月记录。请先完成几次情绪打卡，再生成模拟月报。";
    $("#promptOutput").value = preview;
    button.textContent = "生成模拟月报";
    button.classList.remove("is-loading");
    button.disabled = false;
  }, 650);
}

async function generateAIReport() {
  const button = $("#generateAIReport");
  const records = getMonthRecords();

  if (!records.length) {
    $("#promptOutput").value = "暂无本月记录。请先完成几次情绪打卡，再生成 AI 月报。";
    setReportStatus("暂无本月记录，请先去“今日情绪打卡”保存几条数据。");
    return;
  }

  const prompt = buildMonthlyReportPrompt(records);
  button.textContent = "AI正在生成月报...";
  button.classList.add("is-loading");
  button.disabled = true;
  setReportStatus("正在通过 Vercel 后端调用硅基流动 API，请稍候。");

  try {
    const response = await fetch("/api/monthly-report", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt }),
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data.error || "生成失败，请检查 API Key、网络或硅基流动账号额度。");
    }

    $("#promptOutput").value = `【AI情绪深度月报｜硅基流动生成】\n\n${data.report}`;
    setReportStatus(`生成成功。使用模型：${data.model || "硅基流动模型"}`);
  } catch (error) {
    $("#promptOutput").value = `生成失败：${error.message}\n\n如果你正在本地直接打开 index.html，这是正常的：AI 月报需要部署到 Vercel，并配置 SILICONFLOW_API_KEY 环境变量后才能使用。\n\n你也可以先点击“生成本地月报 Prompt”，复制后手动发给 AI 工具生成月报。`;
    setReportStatus("AI 月报生成失败，请查看右侧错误说明。");
  } finally {
    button.textContent = "生成 AI 月报";
    button.classList.remove("is-loading");
    button.disabled = false;
  }
}

function escapeHTML(value) {
  return String(value || "").replace(/[&<>'"]/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#039;", '"': "&quot;"
  }[char]));
}

function hasCrisisLanguage(text) {
  const terms = ["不想活", "自杀", "轻生", "结束生命", "伤害自己", "想死", "活不下去"];
  return terms.some((term) => text.includes(term));
}

function randomTask() {
  const item = tasks[Math.floor(Math.random() * tasks.length)];
  $("#dailyTask").textContent = item;
}

function renderAll() {
  renderCalendar();
  renderDashboard();
}

function bindEvents() {
  window.addEventListener("hashchange", route);
  $("#date").value = todayISO();
  randomTask();
  $("#refreshTask").addEventListener("click", randomTask);
  $("#score").addEventListener("input", (e) => $("#scoreLabel").textContent = e.target.value);
  $("#sleep").addEventListener("input", (e) => $("#sleepLabel").textContent = e.target.value);
  $("#stress").addEventListener("change", (e) => {
    $("#customStressWrap").classList.toggle("hidden", e.target.value !== "其他");
  });
  $$(".tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      currentFilter = tab.dataset.filter;
      $$(".tab").forEach((item) => item.classList.remove("active"));
      tab.classList.add("active");
      renderCalendar();
    });
  });
  $("#resetForm").addEventListener("click", () => {
    $("#moodForm").reset();
    $("#date").value = todayISO();
    $("#scoreLabel").textContent = "7";
    $("#sleepLabel").textContent = "7";
    $("#customStressWrap").classList.add("hidden");
    $("#formMessage").textContent = "当前填写已清空。";
  });
  $("#moodForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const stressValue = $("#stress").value === "其他" ? ($("#customStress").value.trim() || "其他") : $("#stress").value;
    const record = {
      id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
      date: $("#date").value,
      name: $("#name").value.trim(),
      score: Number($("#score").value),
      emotion: $("#emotion").value,
      stress: stressValue,
      sleep: $("#sleep").value,
      journal: $("#journal").value.trim(),
      smallWin: $("#smallWin").value.trim(),
      createdAt: new Date().toISOString(),
    };
    const records = getRecords();
    const existingIndex = records.findIndex((r) => r.date === record.date && (r.name || "") === (record.name || ""));
    if (existingIndex >= 0) records[existingIndex] = record;
    else records.push(record);
    saveRecords(records);
    if (hasCrisisLanguage(`${record.journal} ${record.smallWin}`)) {
      $("#formMessage").textContent = "记录已保存。检测到你可能正在经历严重痛苦：请立即联系当地紧急服务、可信任的人或专业心理支持。";
    } else {
      $("#formMessage").textContent = "保存成功！你可以去情绪日历查看记录。";
    }
    renderAll();
  });

  $("#generatePrompt").addEventListener("click", generatePrompt);
  $("#generateAIReport").addEventListener("click", generateAIReport);
  $("#generatePreview").addEventListener("click", generatePreview);
  $("#copyPrompt").addEventListener("click", async () => {
    if (!$("#promptOutput").value) generatePrompt();
    await navigator.clipboard.writeText($("#promptOutput").value);
    $("#copyPrompt").textContent = "已复制";
    setTimeout(() => $("#copyPrompt").textContent = "复制文本", 1400);
  });
  $("#clearData").addEventListener("click", () => {
    if (confirm("确定清空所有本地情绪记录吗？")) {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem("mood-calendar-records-v1");
      $("#promptOutput").value = "";
      renderAll();
    }
  });
  $("#addDemoData").addEventListener("click", () => {
    const demo = [
      { date: "2026-05-20", score: 6, emotion: "平静", stress: "学业", sleep: "7", journal: "今天复习进度还可以，心情比较稳定。", smallWin: "整理了书桌。" },
      { date: "2026-05-21", score: 4, emotion: "焦虑", stress: "未来规划", sleep: "6", journal: "想到之后的事情有点乱，担心自己准备不够。", smallWin: "和朋友聊了十分钟。" },
      { date: "2026-05-22", score: 7, emotion: "期待", stress: "无明显压力", sleep: "8", journal: "完成了一个小任务，感觉轻松了一些。", smallWin: "喝到喜欢的饮料。" },
      { date: "2026-05-23", score: 5, emotion: "疲惫", stress: "睡眠", sleep: "5.5", journal: "昨晚没睡好，今天效率一般。", smallWin: "午休了一会儿。" },
      { date: "2026-05-24", score: 8, emotion: "开心", stress: "无明显压力", sleep: "7.5", journal: "和朋友出去吃饭，状态不错。", smallWin: "拍了一张喜欢的照片。" },
      { date: todayISO(), score: 7, emotion: "平静", stress: "学业", sleep: "7", journal: "今天完成了网页修改，整体状态比较稳定。", smallWin: "喝了一杯热饮。" }
    ].map((r, i) => ({ id: `demo-${Date.now()}-${i}`, name: "Demo", createdAt: new Date().toISOString(), ...r }));
    saveRecords([...getRecords(), ...demo]);
    renderAll();
  });
}

bindEvents();
route();
