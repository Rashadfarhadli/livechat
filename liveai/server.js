const express = require("express");
const cors = require("cors");
const Fuse = require("fuse.js");
const { products, creditInfo } = require("./products");

const app = express();

app.use(cors());
app.use(express.json());

// 1️⃣ Fuse.js: Maksimum "bağışlayan" axtarış ayarları
const fuse = new Fuse(products, {
  keys: ["name", "category"],
  threshold: 0.4,       // 0.0 tam dəqiq, 1.0 hər şeyi tapır. 0.4-0.5 arası ideal "səhv tutma" balansıdır.
  distance: 100,        // Axtarılan sözün məhsul adının harasında olmasının önəmi yoxdur.
  ignoreLocation: true, // "Mənə rtx 4060 lazımdır" cümləsindəki "rtx 4060"-ı asanlıqla tapır.
  includeScore: true,   // Ən yaxın nəticəni hesablamaq üçün.
  minMatchCharLength: 2
});

app.post("/chat", (req, res) => {
  try {
    const { message } = req.body;
    if (!message) return res.json({ reply: "Zəhmət olmasa bir məhsul adı yazın." });

    const userMsg = message.toLowerCase().trim();

    // 2️⃣ Xüsusi hallar (Salam, Kredit)
    if (userMsg.includes("salam")) return res.json({ reply: "Salam! Sizə necə kömək edə bilərəm?" });
    if (userMsg.includes("kredit")) return res.json({ reply: creditInfo });

    // 3️⃣ Ağıllı Axtarış Məntiqi
    // Boşluqları silirik ki, "rtx4060" yazanda "RTX 4060"-ı tapsın
    const cleanMsg = userMsg.replace(/\s+/g, ""); 
    
    let results = fuse.search(userMsg);
    
    // Əgər normal axtarış tapmasa, bitişik versiya ilə bir daha yoxla
    if (results.length === 0) {
      results = fuse.search(cleanMsg);
    }

    if (results.length > 0) {
      const bestMatch = results[0].item;
      return res.json({
        reply: `${bestMatch.name} ${bestMatch.stock ? `stokda var. Qiyməti: ${bestMatch.price}` : "hazırda stokda yoxdur."}`
      });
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
      redirect: "https://tawk.to/chat/..."
    });

  } catch (err) {
    res.status(500).json({ reply: "Xəta baş verdi." });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server started on ${PORT}`));
module.exports = app;