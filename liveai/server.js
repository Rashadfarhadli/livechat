const express = require("express");
const cors = require("cors");
const Fuse = require("fuse.js");
const { products, creditInfo } = require("./products");

const app = express();

app.use(cors());
app.use(express.json());

// --- TECHBAR MƏLUMATI ---
const techbarInfo = `Techbar — Azərbaycanda fəaliyyət göstərən kompüter və elektronika mağazasıdır.

📌 **Ümumi məlumat:** Techbar.az həm onlayn, həm də fiziki mağaza olaraq noutbuklar, monitorlar və digər periferik cihazların satışı ilə məşğul olur.
🛒 **Məhsul çeşidi:** Gaming və iş kompüterləri, noutbuklar, komponentlər (RAM, SSD, GPU) və s.
💳 **Satış:** Nağd, kredit və taksitlə alış mümkündür. 1 iş günü ərzində çatdırılma edilir.
📍 **Ünvan:** Bakı şəhəri, 28 May küçəsi.
🌐 **Sayt:** techbar.az`;

// 1️⃣ Fuse.js: Maksimum "bağışlayan" axtarış ayarları
const fuse = new Fuse(products, {
  keys: ["name", "category"],
  threshold: 0.4,       
  distance: 100,        
  ignoreLocation: true, 
  includeScore: true,   
  minMatchCharLength: 2
});

app.post("/chat", (req, res) => {
  try {
    const { message } = req.body;
    if (!message) return res.json({ reply: "Zəhmət olmasa bir məhsul adı yazın." });

    const userMsg = message.toLowerCase().trim();

    // 2️⃣ Xüsusi hallar (Techbar haqqında, Salam, Kredit)
    const companyKeywords = ["techbar", "mağaza", "magaza", "haqqında", "ünvan", "unvan", "harada", "şirkət", "sirket"];
    
    if (companyKeywords.some(keyword => userMsg.includes(keyword))) {
      return res.json({ reply: techbarInfo });
    }

    if (userMsg.includes("salam")) return res.json({ reply: "Salam! Techbar-a xoş gəlmisiniz. Sizə necə kömək edə bilərəm?" });
    if (userMsg.includes("kredit")) return res.json({ reply: creditInfo });

    // 3️⃣ Ağıllı Axtarış Məntiqi və Çoxlu Nəticə Göstərilməsi
    const cleanMsg = userMsg.replace(/\s+/g, ""); 
    let results = fuse.search(userMsg);
    
    if (results.length === 0) {
      results = fuse.search(cleanMsg);
    }

    if (results.length > 0) {
      // Ən uyğun ilk 5 nəticəni götürürük
      const topResults = results.slice(0, 5);

      if (topResults.length === 1) {
        // Cəmi 1 məhsul tapılarsa
        const bestMatch = topResults[0].item;
        if (bestMatch.stock === false) {
          return res.json({ reply: `Təəssüf ki, axtardığınız "${bestMatch.name}" hazırda stokda yoxdur.` });
        }
        return res.json({ reply: `${bestMatch.name} stokda var. Qiyməti: ${bestMatch.price}` });
      } else {
        // Birdən çox məhsul tapılarsa siyahı düzəldirik
        const productList = topResults.map(r => {
          const p = r.item;
          const status = p.stock ? p.price : "Stokda yoxdur";
          return `• ${p.name} - ${status}`;
        }).join(",");

        return res.json({ 
          reply: `Axtarışınıza uyğun bunları tapdım:${productList}` 
        });
      }
    }

    // 4️⃣ Qiymət analizi (əgər rəqəm varsa)
    const priceMatch = userMsg.match(/\d+/);
    if (priceMatch && (userMsg.includes("azn") || userMsg.includes("manat"))) {
      const budget = parseInt(priceMatch[0]);
      const items = products.filter(p => parseInt(p.price) <= budget).slice(0, 2);
      if (items.length > 0) {
        return res.json({ reply: `Büdcənizə uyğun: ${items.map(i => i.name).join(", ")}. Maraqlıdır?` });
      }
    }

    return res.json({
      reply: "Təəssüf ki, tam anlaya bilmədim. Operatora bağlayım?",
      redirect: "https://tawk.to/chat/684f356639b70919105f02d0/1itqmh6pc"
    });

  } catch (err) {
    res.status(500).json({ reply: "Xəta baş verdi." });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server started on ${PORT}`));
module.exports = app;