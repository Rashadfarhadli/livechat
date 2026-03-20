// server.js
const express = require("express");
const cors = require("cors");
const Fuse = require("fuse.js");
const { products, creditInfo } = require("./products");

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// --- TECHBAR MƏLUMATI ---
const techbarInfo = `Techbar — Azərbaycanda fəaliyyət göstərən kompüter və elektronika mağazasıdır.

📌 Ümumi məlumat: Techbar.az həm onlayn, həm də fiziki mağaza olaraq noutbuklar, monitorlar və digər periferik cihazların satışı ilə məşğul olur.
🛒 Məhsul çeşidi: Gaming və iş kompüterləri, noutbuklar, komponentlər (RAM, SSD, GPU) və s.
💳 Satış: Nağd, kredit və taksitlə alış mümkündür. 1 iş günü ərzində çatdırılma edilir.
📍 Ünvan: Bakı şəhəri, 28 May küçəsi.
🌐 Sayt: techbar.az`;

// 1️⃣ Fuse.js: Axtarış
const fuse = new Fuse(products, {
  keys: ["name", "category"],
  threshold: 0.4,
  distance: 100,
  ignoreLocation: true,
  includeScore: true,
  minMatchCharLength: 2
});

const getPriceNumber = (price) => parseInt(price.replace(/\D/g, ""));

// 2️⃣ Chat endpoint
app.post("/chat", (req, res) => {
  try {
    const { message } = req.body;
    if (!message) return res.json({ reply: "Zəhmət olmasa bir məhsul adı yazın." });

    const userMsg = message.toLowerCase().trim();

    // Salam, kredit, şirkət haqqında cavablar
    if (userMsg.includes("salam")) return res.json({ reply: "Salam! Techbar-a xoş gəlmisiniz. Sizə necə kömək edə bilərəm?" });
    if (userMsg.includes("kredit")) return res.json({ reply: `Kredit şərtlərimiz: ${creditInfo}` });
    if (["techbar", "mağaza", "magaza", "haqqında", "ünvan", "unvan", "harada", "şirkət", "sirket"].some(k => userMsg.includes(k))) {
      return res.json({ reply: techbarInfo });
    }

    // 3️⃣ Fuse.js axtarış
    let results = fuse.search(userMsg);
    if (results.length === 0) results = fuse.search(userMsg.replace(/\s+/g, "")); // boşluqları silərək yenidən axtarış

    if (results.length > 0) {
      const bestMatch = results[0].item;
      if (!bestMatch.stock) return res.json({ reply: `Təəssüf ki, "${bestMatch.name}" hazırda stokda yoxdur.` });
      return res.json({ reply: `${bestMatch.name} stokda var. Qiyməti: ${bestMatch.price}` });
    }

    // 4️⃣ Qiymət sorğusu
    const priceMatch = userMsg.match(/\d+/);
    if (priceMatch && (userMsg.includes("azn") || userMsg.includes("manat"))) {
      const budget = parseInt(priceMatch[0]);
      const cheapItems = products.filter(p => getPriceNumber(p.price) <= budget && p.stock).slice(0, 3);
      if (cheapItems.length > 0) {
        const list = cheapItems.map(i => `${i.name} (${i.price})`).join(", ");
        return res.json({ reply: `Büdcənizə uyğun məhsullar: ${list}` });
      }
    }

    // 5️⃣ Tapılmadı → LiveChat iframe açmaq üçün frontend-ə redirect göndəririk
    return res.json({
      reply: "Təəssüf ki, bu məhsul haqqında məlumat tapa bilmədim. Operatorla canlı danışmaq üçün aşağıdakı pəncərə açılacaq:",
      redirect: "https://tawk.to/chat/684f356639b70919105f02d0/1itqmh6pc"
    });

  } catch (err) {
    console.error(err);
    return res.status(500).json({ reply: "Server xətası baş verdi." });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 Server ${PORT}-da aktivdir!`));

module.exports = app;