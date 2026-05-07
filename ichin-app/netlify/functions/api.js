exports.handler = async function(event, context) {
    // 允许跨域请求或预检请求
    if (event.httpMethod === "OPTIONS") {
        return { statusCode: 200, body: "OK" };
    }
    if (event.httpMethod !== "POST") {
        return { statusCode: 405, body: "Method Not Allowed" };
    }

    try {
        const requestBody = JSON.parse(event.body);
        
        // 自动识别系统变量：优先使用 Gemini，若没有则尝试 DeepSeek
        const geminiKey = process.env.GEMINI_API_KEY;
        const deepseekKey = process.env.DEEPSEEK_API_KEY;
        
        let API_KEY = geminiKey;
        let API_URL = "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions";
        let modelName = "gemini-1.5-flash";
        
        // 如果只配了 DeepSeek 没配 Gemini
        if (!geminiKey && deepseekKey) {
            API_KEY = deepseekKey;
            API_URL = "https://api.deepseek.com/v1/chat/completions";
            modelName = "deepseek-chat";
        }

        if (!API_KEY) {
            return { 
                statusCode: 500, 
                body: JSON.stringify({ 
                    error: { message: '服务器未配置 API 密钥。请在 Netlify / Vercel 环境变量中添加 GEMINI_API_KEY 或 DEEPSEEK_API_KEY。' } 
                }) 
            };
        }

        const response = await fetch(API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_KEY}`
            },
            body: JSON.stringify({
                model: modelName,
                messages: requestBody.messages,
                temperature: 0.75
            })
        });

        const data = await response.json();

        // 处理大模型接口返回的非200状态(如402欠费等)
        if (!response.ok) {
            return { statusCode: response.status, body: JSON.stringify(data) };
        }

        return { statusCode: 200, body: JSON.stringify(data) };

    } catch (error) {
        console.error('API Error:', error);
        return { statusCode: 500, body: JSON.stringify({ error: { message: '云端中转站处理异常' }, details: error.message }) };
    }
};