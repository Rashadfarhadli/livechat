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

// --- AI FUNKSİYASI ---
async function askAI(userQuestion, chatHistory = [], dataContext = "") {
  const safeHistory = Array.isArray(chatHistory) ? chatHistory : [];
  
  const systemPrompt = {
    role: "system",
    content: `Techbar köməkçisisən. Stok: [${dataContext}]. Səmimi ol, uydurma.`
  };

  const limitedHistory = safeHistory.slice(-5);

  const messages = [
    systemPrompt, 
    ...limitedHistory, 
    { role: "user", content: userQuestion }
  ];

  try {
    const response = await groq.chat.completions.create({
      messages: messages,
      model: "llama-3.3-70b-versatile",
      temperature: 0.6,
      max_tokens: 150 
    });
    
    return response.choices[0].message.content.trim();
  } catch (error) {
    if (error.status === 429) {
      return "Hazırda çox aktivlik var, 1 dəqiqə sonra yenidən yazın. 😊";
    }
    return "Sistemdə ləngimə var, zəhmət olmasa bir az sonra yoxlayın.";
  }
}

// --- ƏSAS CHAT ENDPOINT ---
app.post("/chat", async (req, res) => {
  try {
    const { message, history } = req.body;
    
    if (!message) {
      return res.json({ reply: "Buyurun, Techbar sizə necə kömək edə bilər?" });
    }

    const userMsg = message.toLowerCase().trim();

    // 🎯 1. OPERATORA YÖNLƏNDİRMƏ (Yalnız Sifariş və Operator sözləri)
    // "almaq" sözü bura daxil deyil, ona görə də bot onu AI-ya göndərəcək.
    const strictOperatorKeywords = [
      "sifaris", "sifariş", "sifarish", 
      "operator", "bagla", "bağla", 
      "canli", "canlı", "destek", "dəstək"
    ];
    
    const needsOperator = strictOperatorKeywords.some(keyword => userMsg.includes(keyword));
    
    if (needsOperator) {
      return res.json({ 
        reply: "Sizi sifarişin tamamlanması və canlı dəstək üçün dərhal operatorumuza yönləndirirəm... 🎧", 
        redirect: true 
      });
    }

    // 2. STATİK MƏLUMATLAR (Ünvan, Kredit)
    const addressKeywords = ["unvan", "ünvan", "hardasiz", "yeriniz", "mekan", "məkan", "magaza", "mağaza"];
    if (addressKeywords.some(k => userMsg.includes(k))) {
      return res.json({ reply: fullShopInfo, mapLink: googleMapLink });
    }

    if (userMsg.includes("kredit")) {
      return res.json({ reply: creditInfo });
    }

    // 3. MƏHSUL AXTARIŞI
    let detectedCat = null;
    if (userMsg.includes("noutbuk") || userMsg.includes("notbuk") || userMsg.includes("laptop")) {
        detectedCat = "Notebook";
    }

    let matched = products.filter(product => {
      const name = product.name.toLowerCase();
      const category = product.category.toLowerCase();
      const isMatch = userMsg.split(" ").some(word => word.length > 2 && name.includes(word));
      const isCatMatch = detectedCat && category === detectedCat.toLowerCase();
      return isMatch || isCatMatch;
    });

    // 4. AI KONTEKSTİ
    const dataContext = matched.length > 0 
      ? matched.slice(0, 8).map(p => `${p.name} - ${p.price}`).join(", ")
      : "Hal-hazırda stokda tam uyğun məhsul yoxdur.";

    // 5. AI CAVABI
    const aiReply = await askAI(message, history || [], dataContext);
    
    res.json({ reply: aiReply });

  } catch (err) {
    console.error("Server Global Error:", err);
    res.status(500).json({ reply: "Sistem xətası baş verdi." });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Techbar sistemi ${PORT} portunda uğurla işə düşdü!`);
});

module.exports = app;