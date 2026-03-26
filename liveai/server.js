require('dotenv').config();
const express = require("express");
const cors = require("cors");
const Groq = require("groq-sdk");
const { products, creditInfo } = require("./products");

const app = express();
app.use(cors());
app.use(express.json());

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

const googleMapLink = "https://share.google/LAE1JVAlknJBx3H8f";
const fullShopInfo = `Techbar — Bakı şəhəri, 28 May küçəsi. techbar.az 📍`;

// --- SALAMLAMA CAVABLARI ---
function getGreetingReply(message) {
    const greetings = ["salam", "sağol", "saol", "hello", "hi", "merhaba", "selam"];
    const lowerMsg = message.toLowerCase().trim();
    
    if (greetings.some(g => lowerMsg === g || lowerMsg.startsWith(g + " ") || lowerMsg.endsWith(" " + g))) {
        return true;
    }
    return false;
}

// --- QİYMƏT VƏ BÜDCƏ YOXLAMASI ---
function isPriceQuestion(message) {
    const lowerMsg = message.toLowerCase();
    const priceKeywords = ["manat", "azn", "budce", "büdçə", "qiymət", "pul", "neçəyə", "neceye", "ne qədər", "ne qeder", "kaça", "kaca"];
    const hasPriceKeyword = priceKeywords.some(k => lowerMsg.includes(k));
    const hasNumber = /\b\d{3,}\b/.test(lowerMsg);
    return hasPriceKeyword || hasNumber;
}

// --- KATEQORİYA TƏYİNİ (TƏKMİLLƏŞDİRİLMİŞ) ---
function detectCategory(message) {
    const lowerMsg = message.toLowerCase();
    
    if (lowerMsg.includes("mousepad") || lowerMsg.includes("pad") || lowerMsg.includes("altlıq") || lowerMsg.includes("mat")) {
        return "mousepad";
    }
    if (lowerMsg.includes("noutbuk") || lowerMsg.includes("notbuk") || lowerMsg.includes("laptop") || lowerMsg.includes("komp")) {
        return "notebook";
    }
    if (lowerMsg.includes("klaviatura") || lowerMsg.includes("klaviat")) {
        return "keyboard";
    }
    if (lowerMsg.includes("mouse") || lowerMsg.includes("maus") || lowerMsg.includes("siçan")) {
        return "mouse";
    }
    if (lowerMsg.includes("monitor") || lowerMsg.includes("ekran")) {
        return "monitor";
    }
    return null;
}

// --- MƏHSUL FİLTİRLƏMƏ (STOKDA OLANLAR) ---
function filterProducts(userMsg, categoryFilter, userPrice) {
    // Stokda olan məhsullar
    let matched = products.filter(p => p.stock === true);
    
    // Kateqoriya filtri (case-insensitive)
    if (categoryFilter) {
        matched = matched.filter(p => {
            if (!p.category) return false;
            return p.category.toLowerCase() === categoryFilter;
        });
        
        // Əgər kateqoriyada məhsul tapılmadısa, butun məhsulları göstər və AI-ya bildir
        if (matched.length === 0) {
            return { matched: [], noProductsInCategory: true, categoryName: categoryFilter };
        }
    }
    
    // Qiymət filtri
    if (userPrice && !categoryFilter) {
        matched = matched.filter(p => {
            const pPrice = parseInt(p.price.replace(/[^\d]/g, ""));
            return pPrice <= userPrice + 200 && pPrice >= userPrice - 200;
        });
        
        if (matched.length === 0 && userPrice) {
            matched = products.filter(p => p.stock === true).filter(p => {
                const pPrice = parseInt(p.price.replace(/[^\d]/g, ""));
                return pPrice <= userPrice + 500;
            }).slice(0, 5);
        }
    }
    
    return { matched, noProductsInCategory: false };
}

// --- AI FUNKSİYASI (TƏKMİLLƏŞDİRİLMİŞ) ---
async function askAI(userQuestion, chatHistory = [], dataContext = "", categoryInfo = null) {
    const safeHistory = Array.isArray(chatHistory) ? chatHistory : [];
    
    let categoryWarning = "";
    if (categoryInfo && categoryInfo.noProductsInCategory) {
        categoryWarning = `DİQQƏT: Müştəri ${categoryInfo.categoryName} kateqoriyasında məhsul soruşur. Lakin MƏLUMAT BAZASINDA bu kateqoriyaya aid STOKDA OLAN heç bir məhsul YOXDUR. Müştəriyə bu kateqoriyada hazırda məhsul olmadığını bildir. Əgər alternativ təklif edəcəksənsə, YALNIZ digər kateqoriyalardakı məhsulları göstər. Heç vaxt özündən məhsul uydurma!`;
    }
    
    const systemPrompt = {
        role: "system",
        content: `Sən Techbar mağazasının rəsmi köməkçisisən. Ciddi qaydalara əməl edirsən.

${categoryWarning}

MƏLUMAT BAZASI: [${dataContext}]

ƏSAS QAYDALAR:
1. YALNIZ yuxarıdakı MƏLUMAT BAZASINDA olan məhsullar haqqında danış. Məlumat bazasında olmayan heç bir məhsuldan, xüsusiyyətdən, qiymətdən BƏHS ETMƏ!
2. Məlumat bazasında məhsul yoxdursa, açıq şəkildə de: "Hazırda stokda belə məhsul yoxdur" və ya "Bu kateqoriyada məhsulumuz yoxdur".
3. Heç vaxt özündən prosessor, RAM, SSD modeli və ya qiymət UYDURMA!
4. Cavabların qısa, dəqiq və peşəkar olsun.
5. Müştəri "mousepad var?" deyə soruşursa və məlumat bazasında mousepad yoxdursa, "Hazırda stokda mousepad yoxdur" de.

UNUTMA: YALNIZ MƏLUMAT BAZASINDAKILARI DE!`
    };

    try {
        const response = await groq.chat.completions.create({
            messages: [systemPrompt, ...safeHistory.slice(-5), { role: "user", content: userQuestion }],
            model: "llama-3.3-70b-versatile",
            temperature: 0.1,
            max_tokens: 500
        });
        return response.choices[0].message.content.trim();
    } catch (error) {
        console.error("AI Error:", error);
        return "Hazırda cavab verə bilmirəm, bir az sonra yenidən yoxlayın.";
    }
}

// --- ƏSAS CHAT ENDPOINT ---
app.post("/chat", async (req, res) => {
    try {
        const { message, history } = req.body;
        
        if (!message || message.trim() === "") {
            return res.json({ reply: "Buyurun, necə kömək edə bilərəm?" });
        }

        const userMsg = message.toLowerCase().trim();

        // 1. SALAMLAMA
        if (getGreetingReply(message)) {
            return res.json({ 
                reply: "Salam! 👋 Techbar mağazasına xoş gəlmisiniz. Sizə məhsullar, qiymətlər, ünvan və ya kredit haqqında məlumat verə bilərəm. Necə kömək edim?" 
            });
        }

        // 2. OPERATOR
        const operatorKeywords = ["sifaris", "sifariş", "operator", "aperator", "bağla", "canlı", "destek", "dəstək", "insan", "menecer"];
        if (operatorKeywords.some(k => userMsg.includes(k))) {
            return res.json({ 
                reply: "Sizi sifariş və canlı dəstək üçün operatorumuza yönləndirirəm. Zəhmət olmasa bir neçə dəqiqə gözləyin... 🎧", 
                redirect: true 
            });
        }

        // 3. STATİK MƏLUMATLAR
        if (userMsg.includes("unvan") || userMsg.includes("ünvan") || userMsg.includes("harada")) {
            return res.json({ reply: fullShopInfo, mapLink: googleMapLink });
        }
        
        if (userMsg.includes("kredit") || userMsg.includes("kart") || userMsg.includes("ödəniş")) {
            return res.json({ reply: creditInfo });
        }
        
        if (userMsg.includes("iş saatı") || userMsg.includes("is saati")) {
            return res.json({ reply: "Techbar mağazamız həftənin 7 günü saat 10:00-dan 20:00-dək açıqdır. 🕙" });
        }

        // 4. KATEQORİYA VƏ QİYMƏT TƏYİNİ
        const categoryFilter = detectCategory(message);
        
        let userPrice = null;
        const priceNumbers = userMsg.match(/\b\d{3,}\b/g);
        if (priceNumbers && priceNumbers.length > 0) {
            userPrice = Math.max(...priceNumbers.map(n => parseInt(n)));
        }

        // 5. MƏHSUL FİLTİRLƏMƏ
        const { matched, noProductsInCategory, categoryName } = filterProducts(userMsg, categoryFilter, userPrice);
        
        // 6. DATA CONTEXT HAZIRLA
        let dataContext = "";
        let categoryInfo = null;
        
        if (noProductsInCategory) {
            // Kateqoriyada heç bir məhsul yoxdur
            dataContext = `Stokda ${categoryName} kateqoriyasında heç bir məhsul YOXDUR. Bütün stokdakı məhsullar: ${products.filter(p => p.stock === true).slice(0, 10).map(p => `${p.name} (${p.category})`).join(", ")}`;
            categoryInfo = { noProductsInCategory: true, categoryName: categoryName };
        } 
        else if (matched.length > 0) {
            dataContext = matched.slice(0, 15).map(p => 
                `Məhsul: ${p.name} | Qiymət: ${p.price} | Kateqoriya: ${p.category || "Məlumat yox"} | Xüsusiyyətlər: ${p.feature || "Məlumat yoxdur"}`
            ).join(" | ");
        } 
        else {
            dataContext = "Hal-hazırda stokda tam uyğun məhsul yoxdur.";
        }

        // 7. MÖVZU YOXLAMASI
        const techbarKeywords = ["techbar", "mağaza", "magaza", "məhsul", "mehsul", "noutbuk", "laptop", "klaviatura", "mouse", "monitor", "mousepad", "qiymət"];
        const isTechbarRelated = techbarKeywords.some(k => userMsg.includes(k));
        const isPriceQuery = isPriceQuestion(message);
        
        if (!isTechbarRelated && !isPriceQuery && !categoryFilter && 
            !userMsg.includes("unvan") && !userMsg.includes("kredit") && !userMsg.includes("iş saatı")) {
            return res.json({ 
                reply: "Mən yalnız Techbar mağazası və məhsullarımız haqqında məlumat verirəm. Başqa mövzularda kömək edə bilmərəm." 
            });
        }

        // 8. AI CAVABI
        const aiReply = await askAI(message, history || [], dataContext, categoryInfo);
        
        res.json({ reply: aiReply });

    } catch (err) {
        console.error("Global Error:", err);
        res.status(500).json({ reply: "Sistem xətası baş verdi. Zəhmət olmasa bir az sonra yenidən cəhd edin." });
    }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 Techbar serveri ${PORT} portunda aktivdir!`));

module.exports = app;