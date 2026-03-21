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

// --- AI FUNKSİYASI (Yaddaş və Kontekst İdarəetməsi) ---
async function askAI(userQuestion, chatHistory = [], dataContext = "") {
  const safeHistory = Array.isArray(chatHistory) ? chatHistory : [];
  
  const systemPrompt = {
    role: "system",
    content: `Techbar köməkçisisən. Stok: [${dataContext}]. Səmimi ol, uydurma.`
  };

  // TOKENƏ QƏNAƏT: Son 10 yox, son 5 mesajı göndəririk ki, limit dolmasın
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
      max_tokens: 150 // Cavabın uzunluğunu qısaltdıq (Token qənaəti)
    });
    
    return response.choices[0].message.content.trim();
  } catch (error) {
    if (error.status === 429) {
      return "Hazırda çox aktivlik var, 1 dəqiqə sonra yenidən yazın. Amma mən burdayam! 😊";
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

    // 1. KRİTİK ƏMRLƏR (Operatora bağlama)
    // "Almaq istəyirəm" deyəndə bağlamır, yalnız konkret "Sifariş" və ya "Operator" dedikdə bağlayır.
    const strictOperatorKeywords = [
      "sifaris", "sifariş", "sifarish", 
      "operatora bagla", "operatora bağla", 
      "canli destek", "canlı dəstək", "canli kunc"
    ];
    
    const needsOperator = strictOperatorKeywords.some(keyword => userMsg.includes(keyword));
    
    if (needsOperator) {
      return res.json({ 
        reply: "Sizi sifarişin tamamlanması üçün dərhal canlı operatorumuza yönləndirirəm... 🎧", 
        redirect: true 
      });
    }

    // 2. STATİK MƏLUMATLAR (Ünvan, Kredit)
    const addressKeywords = ["unvan", "ünvan", "hardasiz", "yeriniz", "mekan", "məkan", "magaza", "mağaza"];
    if (addressKeywords.some(k => userMsg.includes(k))) {
      return res.json({ 
        reply: fullShopInfo, 
        mapLink: googleMapLink 
      });
    }

    if (userMsg.includes("kredit")) {
      return res.json({ reply: creditInfo });
    }

    // 3. MƏHSUL AXTARIŞI VƏ KATEGORİYA ANALİZİ
    let detectedCat = null;
    if (userMsg.includes("noutbuk") || userMsg.includes("notbuk") || userMsg.includes("laptop")) {
        detectedCat = "Notebook";
    } else if (userMsg.includes("qulaq") || userMsg.includes("nausnik") || userMsg.includes("headphone")) {
        detectedCat = "Headphone";
    } else if (userMsg.includes("klaviatura") || userMsg.includes("keyboard")) {
        detectedCat = "Keyboard";
    } else if (userMsg.includes("mouse") || userMsg.includes("siçan")) {
        detectedCat = "Mouse";
    }

    // Stokda axtarış
    let matched = products.filter(product => {
      const name = product.name.toLowerCase();
      const category = product.category.toLowerCase();
      
      // Həm kateqoriya üzrə, həm də ismin hissələri üzrə axtarış
      const isMatch = userMsg.split(" ").some(word => word.length > 2 && name.includes(word));
      const isCatMatch = detectedCat && category === detectedCat.toLowerCase();
      
      return isMatch || isCatMatch;
    });

    // Qiymət analizi (Məs: 1500 manatlıq noutbuk)
    const numbers = userMsg.match(/\d+/g);
    if (numbers && matched.length > 0) {
      const priceVal = parseInt(numbers[0]);
      if (priceVal > 20) { // Model nömrələri ilə qarışmasın deyə
        matched = matched.filter(p => parseInt(p.price.replace(/\D/g, "")) <= priceVal);
      }
    }

    // 4. AI-YA KONTEKST HAZIRLANMASI
    const dataContext = matched.length > 0 
      ? matched.slice(0, 8).map(p => `${p.name} - ${p.price}`).join(", ")
      : "Hal-hazırda stokda tam uyğun məhsul yoxdur, amma digər modellər haqqında məlumat verə bilərsən.";

    // 5. AI CAVABININ ALINMASI (Tarixçə bura ötürülür)
    const aiReply = await askAI(message, history || [], dataContext);
    
    // Nəticəni göndər
    res.json({ reply: aiReply });

  } catch (err) {
    console.error("Server Global Error:", err);
    res.status(500).json({ reply: "Sistem xətası baş verdi. Zəhmət olmasa yenidən yoxlayın." });
  }
});

// Portun təyin olunması
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Techbar sistemi ${PORT} portunda uğurla işə düşdü!`);
});

module.exports = app;