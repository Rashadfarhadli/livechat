require('dotenv').config();
const express = require("express");
const cors = require("cors");
const Groq = require("groq-sdk");
const Fuse = require("fuse.js"); 
const { products, creditInfo } = require("./products");

const app = express();
app.use(cors());
app.use(express.json());

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

const googleMapLink = "https://share.google/LAE1JVAlknJBx3H8f";
const fullShopInfo = `Techbar — Bakı şəhəri, 28 May küçəsi. techbar.az 📍`;

// --- 1. SİNONİMLƏR (İstifadəçi nə yaza bilər?) ---
const categoryMap = {
    mouse: ["mouse", "maus", "siçan", "sican", "mous", "siçanlar", "mus"],
    keyboard: ["keyboard", "klaviatura", "klavis", "klaviş", "knopka", "klavyatura", "klaviatura"],
    mousepad: ["mousepad", "pad", "altlıq", "altliq", "mat", "kovrik", "mouspad", "mosepad"],
    notebook: ["notebook", "noutbuk", "notbuk", "laptop", "komp", "kompyuter", "kompüter", "notbk", "noutbk"],
    monitor: ["monitor", "ekran", "display"]
};

// --- 2. FUSE.JS AYARLARI (Hərf səhvlərinə qarşı Çox Həssas) ---
const fuseOptions = {
    keys: ['name', 'category', 'feature'],
    threshold: 0.6, // 0.6 olması o deməkdir ki, ciddi hərf səhvlərini belə tapacaq
    distance: 100,
    ignoreLocation: true,
    minMatchCharLength: 2
};
const fuse = new Fuse(products, fuseOptions);

// --- 3. AI FUNKSİYASI ---
async function askAI(userQuestion, chatHistory = [], dataContext = "") {
    const systemPrompt = {
        role: "system",
        content: `Sən Techbar mağazasının rəsmi köməkçisisən. 
        MƏLUMAT BAZASI: [${dataContext}].
        QAYDALAR:
        1. YALNIZ sənə verilən bazadakı məhsullar haqqında danış. 
        2. Əgər dataContext-də məhsul siyahısı varsa, müştəriyə "Bəli, stokda var" de və modelləri sadala.
        3. Stokda olan məhsulun qiymətini və feature (özəllik) hissəsini olduğu kimi de.
        4. Səmimi, qısa və peşəkar ol.`
    };

    try {
        const response = await groq.chat.completions.create({
            messages: [systemPrompt, ...chatHistory.slice(-5), { role: "user", content: userQuestion }],
            model: "llama-3.3-70b-versatile",
            temperature: 0.1
        });
        return response.choices[0].message.content.trim();
    } catch (error) {
        return "Hazırda texniki nasazlıq var, az sonra yoxlayın.";
    }
}

// --- 4. ƏSAS CHAT ENDPOINT ---
app.post("/chat", async (req, res) => {
    try {
        const { message, history } = req.body;
        if (!message) return res.json({ reply: "Buyurun, Techbar sizə necə kömək edə bilər?" });

        const userMsg = message.toLowerCase().trim();

        // A. OPERATOR VƏ SİFARİŞ YÖNLƏNDİRMƏSİ
        const redirectKeywords = ["sifaris", "sifariş", "sifarish", "operator", "aperator", "bagla", "bağla", "canli", "canlı", "destek", "dəstək"];
        if (redirectKeywords.some(keyword => userMsg.includes(keyword))) {
            return res.json({ 
                reply: "Sizi sifariş və canlı dəstək üçün dərhal operatorumuza yönləndirirəm... 🎧", 
                redirect: true 
            });
        }

        // B. STATİK MƏLUMATLAR
        if (userMsg.includes("unvan") || userMsg.includes("ünvan")) return res.json({ reply: fullShopInfo, mapLink: googleMapLink });
        if (userMsg.includes("kredit")) return res.json({ reply: creditInfo });

        // C. AĞILLI AXTARIŞ (HƏM KATEQORİYA, HƏM MODEL)
        let matched = [];

        // 1. Öncə kateqoriya sinonimlərini yoxla
        let foundCategory = null;
        for (const [cat, synonyms] of Object.entries(categoryMap)) {
            if (synonyms.some(s => userMsg.includes(s))) {
                foundCategory = cat;
                break;
            }
        }

        if (foundCategory) {
            // Əgər kateqoriya tapıldısa, o kateqoriyadakı bütün stokda olanları götür
            matched = products.filter(p => p.category.toLowerCase() === foundCategory.toLowerCase() && p.stock);
        } 
        
        // 2. Əgər kateqoriya ilə tapılmadısa və ya spesifik model axtarılırsa (Məs: "Havit")
        if (matched.length === 0) {
            const results = fuse.search(userMsg);
            matched = results.map(r => r.item).filter(p => p.stock);
        }

        // D. DATA CONTEXT HAZIRLA
        const dataContext = matched.length > 0 
            ? matched.slice(0, 15).map(p => `${p.name} - ${p.price} [Özəlliklər: ${p.feature || "Məlumat yoxdur"}]`).join(" | ")
            : "Təəssüf ki, hazırda axtardığınız məhsul stokda tapılmadı.";

        // E. AI-DAN CAVAB AL
        const aiReply = await askAI(message, history || [], dataContext);
        res.json({ reply: aiReply });

    } catch (err) {
        console.error(err);
        res.status(500).json({ reply: "Sistem xətası baş verdi." });
    }
});

const PORT = 5000;
app.listen(PORT, () => console.log(`🚀 Techbar serveri ${PORT} portunda aktivdir!`));