require('dotenv').config(); // .env faylındakı dəyişənləri yükləyir
const express = require("express");
const cors = require("cors");
const Groq = require("groq-sdk");
const { products, creditInfo } = require("./products");

const app = express();
app.use(cors());
app.use(express.json());

// API Key artıq .env faylından oxunur
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

const googleMapLink = "https://share.google/LAE1JVAlknJBx3H8f";
const fullShopInfo = `Techbar — Azərbaycanda fəaliyyət göstərən kompüter və elektronika mağazasıdır. 
📍 Ünvan: Bakı şəhəri, 28 May küçəsi. 
🌐 Sayt: techbar.az 
🗺️ Xəritədə bax: ${googleMapLink}`;

async function askAI(question, dataContext, systemRole = "terminal") {
  try {
    const response = await groq.chat.completions.create({
      messages: [
        {
          role: "system",
          content: systemRole === "greeting" 
            ? "Sən Techbar mağazasının köməkçisisən. Müştərini salamla."
            : `Sən Techbar terminalısan. STOK: [${dataContext}]. Bu məhsullar haqqında dəqiq məlumat ver. Qiyməti uydurma.`
        },
        { role: "user", content: question }
      ],
      model: "llama-3.3-70b-versatile",
      temperature: 0.0,
    });
    return response.choices[0].message.content.trim();
  } catch (error) {
    console.error("Groq AI Error:", error);
    return "Xəta baş verdi.";
  }
}

app.post("/chat", async (req, res) => {
  try {
    const { message } = req.body;
    if (!message) return res.json({ reply: "Buyurun?" });

    const userMsg = message.toLowerCase().trim();

    // 1. SALAMLAŞMA
    if (["necesen", "necəsən", "veziyyet necedir"].some(k => userMsg.includes(k))) {
      return res.json({ reply: "Sizə xidmət etməkdən məmnunam! 😊 Sizə necə kömək edə bilərəm?" });
    }
    if (["salam", "slm", "hi", "hello"].some(g => userMsg === g)) {
      const aiReply = await askAI(message, "", "greeting");
      return res.json({ reply: aiReply });
    }

    // 2. MAĞAZA MƏLUMATI
    const infoKeywords = ["unvan", "ünvan", "mekan", "məkan", "magaza", "mağaza", "sirket", "şirkət", "haqqında", "haqqinda", "hardasiz", "harada yerlesir", "yeriniz"];
    if (infoKeywords.some(keyword => userMsg.includes(keyword))) {
      return res.json({ reply: fullShopInfo, mapLink: googleMapLink });
    }

    // 3. KREDİT VƏ OPERATOR
    if (userMsg.includes("kredit")) return res.json({ reply: creditInfo });
    if (["almaq", "sifaris", "operator", "bagla"].some(k => userMsg.includes(k))) {
      return res.json({ reply: "Sizi dərhal satış təmsilçimizə yönləndirirəm... 🎧", redirect: true });
    }

    // 4. KATEQORİYA TƏYİNİ
    let detectedCat = null;
    const lowerMsg = userMsg;
    if (lowerMsg.includes("noutbuk") || lowerMsg.includes("notebook") || lowerMsg.includes("notbuk") || lowerMsg.includes("laptop")) {
      detectedCat = "Notebook";
    } else if (lowerMsg.includes("qulaq") || lowerMsg.includes("nausnik") || lowerMsg.includes("headphone")) {
      detectedCat = "Headphone";
    } else if (lowerMsg.includes("mousepad") || lowerMsg.includes("pad") || lowerMsg.includes("altliq")) {
      detectedCat = "Mousepad";
    } else if (lowerMsg.includes("klaviatura") || lowerMsg.includes("keyboard")) {
      detectedCat = "Keyboard";
    } else if (lowerMsg.includes("mouse") || lowerMsg.includes("sican")) {
      detectedCat = "Mouse";
    }

    // 5. MƏHSUL FİLTRLƏMƏ
    let matched = products.filter(p => {
      const pName = p.name.toLowerCase();
      const pCat = p.category.toLowerCase();
      return (detectedCat && pCat === detectedCat.toLowerCase()) || pName.includes(userMsg);
    });

    // 6. QİYMƏT ANALİZİ
    const numbers = userMsg.match(/\d+/g);
    if (numbers && matched.length > 0) {
        if (userMsg.includes("manat") || userMsg.includes("azn") || (numbers[0].length >= 2 && numbers[0].length <= 4)) {
            const targetPrice = parseInt(numbers[0]);
            const isProbablyModel = userMsg.match(/[a-z]\d/i) || targetPrice < 5;
            if (!isProbablyModel) {
                matched = matched.filter(p => parseInt(p.price.replace(/\D/g, "")) <= targetPrice);
            }
        }
    }

    if (matched.length === 0) {
      return res.json({ reply: "Təəssüf ki, axtardığınız məhsul Techbar stokunda tapılmadı. ❌" });
    }

    const dataContext = matched.slice(0, 10).map(p => `${p.name} - ${p.price}`).join(", ");
    const aiReply = await askAI(message, dataContext);
    
    res.json({ reply: aiReply });

  } catch (err) {
    console.error("Server Error:", err);
    res.status(500).json({ reply: "Sistem xətası baş verdi." });
  }
});

// Yalnız local üçün port açılır
if (process.env.NODE_ENV !== "production") {
  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => console.log(`🚀 Local Techbar sistemi port ${PORT}-da aktivdir!`));
}

// Serverless üçün vacib
module.exports = app;