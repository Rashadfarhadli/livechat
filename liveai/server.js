const express = require("express");
const cors = require("cors");
const Fuse = require("fuse.js");
const { products, creditInfo } = require("./products");

const app = express();

// --- 1. CORS TƏNZİMLƏMƏSİ ---
// Vercel-də brauzer xətalarının qarşısını almaq üçün ən etibarlı yol:
app.use(cors({
    origin: "*", 
    methods: ["GET", "POST", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"]
}));

app.use(express.json());

// --- 2. FUSE.JS AXTARIŞ ---
const fuse = new Fuse(products, {
  keys: ["name", "category"],
  threshold: 0.5,
  distance: 100,
  ignoreLocation: true,
  minMatchCharLength: 2
});

// --- 3. ROUTES ---

// Ana səhifə (Yoxlamaq üçün: Linki açanda "Chatbot Server is running!" görməlisən)
app.get("/", (req, res) => {
  res.status(200).send("Chatbot Server is running!");
});

// Chat Endpoint
app.post("/chat", (req, res) => {
  try {
    const body = req.body || {};
    const originalMessage = (body.message || "").toString().trim();
    const userMessage = originalMessage.toLowerCase();

    if (!userMessage) {
      return res.status(200).json({ reply: "Zəhmət olmasa, sualınızı qeyd edin." });
    }

    // A. Qiymət analizi (Rəqəm yoxlanışı)
    const priceMatch = userMessage.match(/\d+/);
    if (priceMatch && (userMessage.includes("azn") || userMessage.includes("manat") || userMessage.includes("qiymet"))) {
      const targetPrice = parseInt(priceMatch[0]);
      
      const budgetProducts = products.filter(p => {
        const pPrice = parseInt(p.price); 
        return pPrice <= targetPrice && pPrice >= (targetPrice - 20);
      });

      if (budgetProducts.length > 0) {
        const productList = budgetProducts.slice(0, 3).map(p => `${p.name} (${p.price})`).join(", ");
        return res.status(200).json({ 
          reply: `Büdcənizə uyğun təkliflər: ${productList}. Maraqlıdır?` 
        });
      } else {
        return res.status(200).json({ 
          reply: `${targetPrice} AZN civarında uyğun məhsul tapılmadı. Digər modellərə baxaq?` 
        });
      }
    }

    // B. Sabit cavablar
    if (userMessage.includes("salam") || userMessage.includes("hello")) {
      return res.status(200).json({ reply: "Salam əziz müştəri! Sizə necə kömək edə bilərəm?" });
    }

    if (userMessage.includes("kredit")) {
      return res.status(200).json({ reply: creditInfo });
    }

    // C. Məhsul axtarışı (Fuse.js)
    const cleanMessage = userMessage.replace(/\s+/g, ""); 
    let results = fuse.search(userMessage);
    
    if (results.length === 0) {
      results = fuse.search(cleanMessage);
    }

    if (results.length > 0) {
      const product = results[0].item;
      return res.status(200).json({
        reply: `${product.name} ${product.stock ? `stokda var. Qiyməti: ${product.price}` : "hazırda stokda yoxdur."}`
      });
    }

    // D. Tapılmadıqda yönləndirmə
    return res.status(200).json({
      reply: "Təəssüf ki, buna uyğun məhsul tapmadım. Operatora qoşulmaq istəyirsiniz?",
      redirect: "https://tawk.to/chat/684f356639b70919105f02d0/1itqmh6pc" 
    });

  } catch (error) {
    console.error("Server Error:", error);
    res.status(500).json({ reply: "Daxili server xətası baş verdi." });
  }
});

// --- 4. EXPORT ---
const PORT = process.env.PORT || 5000;

// Local-da yoxlamaq üçün
if (process.env.NODE_ENV !== "production") {
    app.listen(PORT, () => {
        console.log(`✅ Server ${PORT} portunda işləyir`);
    });
}

module.exports = app;