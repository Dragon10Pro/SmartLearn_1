// server.js - خادم بسيط لتشغيل دوال API
const express = require('express');
const app = express();

app.use(express.json());

// نقطة نهاية Unsplash API
app.post('/api/unsplash', async (req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    if (req.method === 'OPTIONS') return res.status(204).end();

    try {
        const { word } = req.body;
        if (!word) return res.status(400).json({ error: 'Word is required' });

        // قراءة المفتاح من متغير البيئة
        const UNSPLASH_ACCESS_KEY = process.env.UNSPLASH_ACCESS_KEY;
        if (!UNSPLASH_ACCESS_KEY) {
            return res.status(500).json({ error: 'Unsplash API key not configured' });
        }

        const response = await fetch(
            `https://api.unsplash.com/search/photos?query=${encodeURIComponent(word)}&per_page=1&orientation=landscape`,
            { headers: { 'Authorization': `Client-ID ${UNSPLASH_ACCESS_KEY}` } }
        );

        const data = await response.json();
        const imageUrl = data.results?.[0]?.urls?.small || null;

        res.json({ success: true, imageUrl });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// نقطة نهاية DeepSeek API
app.post('/api/deepseek', async (req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    if (req.method === 'OPTIONS') return res.status(204).end();

    try {
        const { action, text, word, term } = req.body;
        const DEEPSEEK_API_KEY = process.env.DEEPSEEK_API_KEY;
        if (!DEEPSEEK_API_KEY) {
            return res.status(500).json({ error: 'DeepSeek API key not configured' });
        }

        let prompt = '';
        if (action === 'translate' && text) {
            prompt = `Translate to Arabic: ${text}`;
        } else if (action === 'example' && word) {
            prompt = `Create an example sentence for: ${word}`;
        } else if (action === 'explain' && term) {
            prompt = `Explain the term: ${term} in simple Arabic`;
        } else if (action === 'flashcard' && word) {
            prompt = `Create a flashcard for "${word}" in JSON format: {"translation":"...", "example":"...", "synonyms":["...","...","..."]}`;
        } else {
            return res.status(400).json({ error: 'Invalid request' });
        }

        const response = await fetch('https://api.deepseek.com/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${DEEPSEEK_API_KEY}`
            },
            body: JSON.stringify({
                model: 'deepseek-chat',
                messages: [{ role: 'user', content: prompt }],
                temperature: 0.7,
                max_tokens: 1000
            })
        });

        const data = await response.json();
        const reply = data.choices[0].message.content;

        if (action === 'flashcard') {
            try {
                const parsed = JSON.parse(reply);
                return res.json({ success: true, data: parsed });
            } catch (e) {
                return res.json({ success: true, raw: reply });
            }
        }

        res.json({ success: true, result: reply });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// خدمة الملفات الثابتة (HTML, CSS, JS)
app.use(express.static('.'));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));