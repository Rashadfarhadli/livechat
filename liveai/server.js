const express = require("express");
const cors = require("cors");
const Fuse = require("fuse.js");
const { products, creditInfo } = require("./products");

const app = express();

// --- MIDDLEWARE ---

// Local-da hər yerə icazə verir, deploy-dan sonra bura frontend linkini yaza bilərsən
app.use(cors()); 
app.use(express.json());

// --- FUSE.JS AYARLARI ---

const fuse = new Fuse(products, {
  keys: ["name", "category"], // Kateqoriya üzrə də axtarış edə bilsin
  threshold: 0.5,
  distance: 100,
  ignoreLocation: true,
  minMatchCharLength: 2
});

// --- ROUTES ---

app.get("/", (req, res) => {
  res.send("Chatbot Server is running!");
});

app.post("/chat", (req, res) => {
  try {
    const body = req.body || {};
    const originalMessage = (body.message || "").toString().trim();
    const userMessage = originalMessage.toLowerCase();

    if (!userMessage) {
      return res.json({ reply: "Zəhmət olmasa, sualınızı qeyd edin." });
    }

    // 1️⃣ Qiymət analizi
    const priceMatch = userMessage.match(/\d+/);
    if (priceMatch && (userMessage.includes("azn") || userMessage.includes("manat") || userMessage.includes("qiymet"))) {
      const targetPrice = parseInt(priceMatch[0]);
      
      const budgetProducts = products.filter(p => {
        const pPrice = parseInt(p.price); 
        return pPrice <= targetPrice && pPrice >= (targetPrice - 20); // 20 AZN aralığında axtarır
      });

      if (budgetProducts.length > 0) {
        const productList = budgetProducts.slice(0, 3).map(p => `${p.name} (${p.price})`).join(", ");
        return res.json({ 
          reply: `Büdcənizə uyğun təkliflər: ${productList}. Maraqlıdır?` 
        });
      } else {
        return res.json({ 
          reply: `${targetPrice} AZN civarında uyğun məhsul tapılmadı. Digər modellərə baxaq?` 
        });
      }
    }

    // 2️⃣ Sabit cavablar (Salam, Kredit)
    if (userMessage.includes("salam") || userMessage.includes("hello")) {
      return res.json({ reply: "Salam əziz müştəri! Sizə necə kömək edə bilərəm?" });
    }

    if (userMessage.includes("kredit")) {
      return res.json({ reply: creditInfo });
    }

    // 3️⃣ Məhsul axtarışı (Fuse.js)
    const cleanMessage = userMessage.replace(/\s+/g, ""); 
    let results = fuse.search(userMessage);
    
    if (results.length === 0) {
      results = fuse.search(cleanMessage);
    }

    if (results.length > 0) {
      const product = results[0].item;
      return res.json({
        reply: `${product.name} ${product.stock ? `stokda var. Qiyməti: ${product.price}` : "hazırda stokda yoxdur."}`
      });
    }

    // 4️⃣ Tapılmadıqda yönləndirmə
    return res.json({
      reply: "Təəssüf ki, buna uyğun məhsul tapmadım. Operatora qoşulmaq istəyirsiniz?",
      redirect: "https://tawk.to/chat/684f356639b70919105f02d0/1itqmh6pc" 
    });

  } catch (error) {
    console.error("Server Error:", error);
    res.status(500).json({ reply: "Daxili server xətası baş verdi." });
  }
});

// --- SERVER START ---

// Render üçün vacibdir: process.env.PORT
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`✅ Server ${PORT} portunda uğurla işə düşdü`);
});

module.exports = app;