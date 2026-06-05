const SILICONFLOW_URL = "https://api.siliconflow.cn/v1/chat/completions";

const SYSTEM_PROMPT = `你是一个面向大学生的情绪日历反思助手。你不是心理医生，不能诊断疾病，也不能提供医疗建议。

请根据用户提供的本月情绪记录，生成一份温和、支持性、非医疗性质的月度情绪总结。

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
7. 一句温和鼓励`;

function sendJson(res, status, payload) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(payload));
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return sendJson(res, 405, { error: "只支持 POST 请求。" });
  }

  const apiKey = process.env.SILICONFLOW_API_KEY;
  const model = process.env.SILICONFLOW_MODEL || "deepseek-ai/DeepSeek-V3";

  if (!apiKey) {
    return sendJson(res, 500, {
      error: "服务器还没有配置 SILICONFLOW_API_KEY 环境变量。",
    });
  }

  let body = {};
  try {
    body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
  } catch {
    return sendJson(res, 400, { error: "请求体不是有效 JSON。" });
  }
  const { prompt } = body;
  if (!prompt || typeof prompt !== "string") {
    return sendJson(res, 400, { error: "缺少月报 Prompt。" });
  }

  try {
    const sfResponse = await fetch(SILICONFLOW_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: prompt },
        ],
        temperature: 0.7,
        top_p: 0.7,
        max_tokens: 1200,
      }),
    });

    const data = await sfResponse.json().catch(() => ({}));

    if (!sfResponse.ok) {
      const message = data?.error?.message || `硅基流动接口返回 HTTP ${sfResponse.status}`;
      return sendJson(res, sfResponse.status, { error: message });
    }

    const content = data?.choices?.[0]?.message?.content?.trim();
    if (!content) {
      return sendJson(res, 502, { error: "AI 没有返回有效月报内容。" });
    }

    return sendJson(res, 200, { report: content, model });
  } catch (error) {
    return sendJson(res, 500, {
      error: error?.message || "调用硅基流动接口失败，请稍后再试。",
    });
  }
}
