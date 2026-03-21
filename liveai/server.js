const express = require("express");
const cors = require("cors");
const Fuse = require("fuse.js");
const Groq = require("groq-sdk");
const { products } = require("./products");

const app = express();
app.use(cors());
app.use(express.json());

const groq = new Groq({ apiKey: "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" });

// 1. AXTARIŞ MOTORLARI (Threshold optimizasiya edildi)
const fuse = new Fuse(products, {
  keys: ["name", "category"],
  threshold: 0.3,
  ignoreLocation: true
});

const operatorFuse = new Fuse([{ term: "operator" }, { term: "bagla" }, { term: "canli destek" }], { 
  keys: ["term"], threshold: 0.3 
});

const locationFuse = new Fuse([{ term: "unvan" }, { term: "mekan" }, { term: "magaza" }, { term: "hardasiz" }], { 
  keys: ["term"], threshold: 0.3 
});

const shopInfo = `Techbar — Azərbaycanda fəaliyyət göstərən kompüter və elektronika mağazasıdır. 📌 Ümumi məlumat: Techbar.az həm onlayn, həm də fiziki mağaza olaraq noutbuklar, monitorlar və digər periferik cihazların satışı ilə məşğul olur. 🛒 Məhsul çeşidi: Gaming və iş kompüterləri, noutbuklar, komponentlər (RAM, SSD, GPU) və s. 💳 Satış: Nağd, kredit və taksitlə alış mümkündür. 1 iş günü ərzində çatdırılma edilir. 📍 Ünvan: Bakı şəhəri, 28 May küçəsi. 🌐 Sayt: techbar.az`;
const creditTerms = `Daxili kredit 24 ayadək mümkündür. Rəsmi gəlir mənbəyi tələb olunmur və adınıza böyük kredit gecikməsi və küllü miqdarda kredit borcu olmamalıdır. Əlavə olaraq 20+ yaş tələb olunur. Bu şərtlər daxilində müraciət ünvanlanır, təsdiqləndikdən sonra sizə kredit ayrılır.`;

async function askAI(question, dataContext) {
  try {
    const response = await groq.chat.completions.create({
      messages: [
        {
          role: "system",
          content: `Sən Techbar mağazasının terminalısan. 
          STOK: [${dataContext}]
          QAYDALAR:
          1. Əgər stokda məhsullar varsa, mütləq onları müştəriyə təqdim et. "Yoxdur" demə.
          2. Siyahıda olmayan qiyməti və ya məhsulu uydurma.
          3. Müştəri büdcə deyibsə (məs: 40 manat), ona yalnız stokdakı uyğun məhsulları vurğula.`
        },
        { role: "user", content: question }
      ],
      model: "llama-3.3-70b-versatile",
      temperature: 0.0,
    });
    return response.choices[0].message.content.trim();
  } catch (error) {
    return "Texniki xəta baş verdi.";
  }
}

app.post("/chat", async (req, res) => {
  try {
    const { message } = req.body;
    if (!message) return res.json({ reply: "Buyurun?" });

    const userMsg = message.toLowerCase().trim();

    // --- 1. ÜNVAN YOXLANILIR (Operatorla qarışmaması üçün ən başda) ---
    const isLocation = userMsg.includes("unvan") || userMsg.includes("ünvan") || locationFuse.search(userMsg).length > 0;
    if (isLocation) return res.json({ reply: shopInfo });

    // --- 2. OPERATOR YOXLANILIR (DÜZƏLDİLDİ: BİRBAŞA QAYTARIR) ---
    const isOperator = userMsg.includes("operator") || 
                       userMsg.includes("aperator") || 
                       (userMsg.includes("bagla") && userMsg.length < 20) || 
                       operatorFuse.search(userMsg).length > 0;

    if (isOperator) {
      return res.json({ 
        reply: "Oldu! Sizi dərhal satış təmsilçimizə yönləndirirəm... 🎧", 
        redirect: true 
      });
    }

    // --- 3. KREDİT ---
    if (userMsg.includes("kredit")) return res.json({ reply: creditTerms });

    // --- 4. QİYMƏT VƏ KATEQORİYA ANALİZİ ---
    const priceMatch = userMsg.match(/\d+/);
    const targetPrice = priceMatch ? parseInt(priceMatch[0]) : null;

    const categoryMap = {
      "keyboard": ["klaviatura", "klavis", "keyboard"],
      "mouse": ["mouse", "mous", "siçan", "sican"],
      "mousepad": ["pad", "altlıq", "altliq", "mousepad"]
    };

    let detectedCat = null;
    for (let cat in categoryMap) {
      if (categoryMap[cat].some(k => userMsg.includes(k))) {
        detectedCat = cat;
        break;
      }
    }

    // --- 5. ULTRA-FİLTR (Məntiqi Düzəliş) ---
    let matched = products.filter(p => {
      const pPrice = parseInt(p.price.replace(/\D/g, ""));
      const pName = p.name.toLowerCase();
      const pCat = p.category.toLowerCase();

      const isCatMatch = detectedCat ? (pCat.includes(detectedCat) || pName.includes(detectedCat)) : true;
      const isTextMatch = !detectedCat ? pName.includes(userMsg) : true;
      const isPriceOk = targetPrice ? (pPrice <= targetPrice) : true;

      return (isCatMatch || isTextMatch) && isPriceOk;
    });

    if (matched.length === 0) {
      const fuseResults = fuse.search(userMsg);
      matched = fuseResults.map(r => r.item);
      if (targetPrice) {
        matched = matched.filter(p => parseInt(p.price.replace(/\D/g, "")) <= targetPrice);
      }
    }

    // --- 6. AI-YA GÖNDƏRİŞ ---
    const dataContext = matched.length > 0 
      ? matched.slice(0, 10).map(p => `${p.name} - ${p.price}`).join(", ") 
      : "STOKDA YOXDUR";

    const aiReply = await askAI(message, dataContext);
    res.json({ reply: aiReply });

  } catch (err) {
    console.error(err);
    res.status(500).json({ reply: "Xəta baş verdi." });
  }
});

const PORT = 5000;
app.listen(PORT, () => console.log(`🚀 Techbar sistemi tam gücü ilə işləyir!`));