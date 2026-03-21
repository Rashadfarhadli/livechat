const express = require("express");
const cors = require("cors");
const Groq = require("groq-sdk");
const { products, creditInfo } = require("./products");

const app = express();
app.use(cors());
app.use(express.json());

const groq = new Groq({ apiKey: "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" });

// Ünvan məlumatı və Google Xəritə linki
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
    return "Xəta baş verdi.";
  }
}

app.post("/chat", async (req, res) => {
  try {
    const { message } = req.body;
    if (!message) return res.json({ reply: "Buyurun?" });

    const userMsg = message.toLowerCase().trim();

    // 1. HAL-ƏHVAL VƏ SALAMLAŞMA
    if (["necesen", "necəsən", "veziyyet necedir"].some(k => userMsg.includes(k))) {
      return res.json({ reply: "Sizə xidmət etməkdən məmnunam! 😊 Sizə necə kömək edə bilərəm?" });
    }
    if (["salam", "slm", "hi", "hello"].some(g => userMsg === g)) {
      const aiReply = await askAI(message, "", "greeting");
      return res.json({ reply: aiReply });
    }

    // 2. ÜNVAN, MAĞAZA, HARADA YERLƏŞİR (Xəritə linki ilə)
    const infoKeywords = ["unvan", "ünvan", "mekan", "məkan", "magaza", "mağaza", "sirket", "şirkət", "haqqında", "haqqinda", "hardasiz", "harada yerlesir", "yeriniz"];
    if (infoKeywords.some(keyword => userMsg.includes(keyword))) {
      return res.json({ 
        reply: fullShopInfo,
        mapLink: googleMapLink // Frontend-də xüsusi düymə çıxarmaq üçün
      });
    }

    // 3. KREDİT VƏ OPERATOR
    if (userMsg.includes("kredit")) return res.json({ reply: creditInfo });
    if (["almaq", "sifaris", "operator", "bagla"].some(k => userMsg.includes(k))) {
      return res.json({ reply: "Sizi dərhal satış təmsilçimizə yönləndirirəm... 🎧", redirect: true });
    }

    // 4. KATEQORİYA TƏYİNİ
    let detectedCat = null;
    if (userMsg.includes("noutbuk") || userMsg.includes("notebook") || userMsg.includes("notbuk") || userMsg.includes("laptop")) {
      detectedCat = "Notebook";
    } else if (userMsg.includes("qulaq") || userMsg.includes("nausnik") || userMsg.includes("headphone")) {
      detectedCat = "Headphone";
    } else if (userMsg.includes("mousepad") || userMsg.includes("pad") || userMsg.includes("altliq")) {
      detectedCat = "Mousepad";
    } else if (userMsg.includes("klaviatura") || userMsg.includes("keyboard")) {
      detectedCat = "Keyboard";
    } else if (userMsg.includes("mouse") || userMsg.includes("sican")) {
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

    // 7. CAVABIN GÖNDƏRİLMƏSİ
    if (matched.length === 0) {
      return res.json({ reply: "Təəssüf ki, axtardığınız məhsul Techbar stokunda tapılmadı. ❌" });
    }

    const dataContext = matched.slice(0, 10).map(p => `${p.name} - ${p.price}`).join(", ");
    const aiReply = await askAI(message, dataContext);
    
    res.json({ reply: aiReply });

  } catch (err) {
    res.status(500).json({ reply: "Sistem xətası baş verdi." });
  }
});

const PORT = 5000;
app.listen(PORT, () => console.log(`🚀 Techbar sistemi port ${PORT}-da aktivdir!`));