// products.js

const products = [
  // --- MOUSELAR ---
  { id: 1, name: "Havit MS76GT Plus Wireless", price: "18 AZN", stock: true, category: "Mouse" },
  { id: 2, name: "Havit MS57GT Wireless", price: "15 AZN", stock: true, category: "Mouse" },
  { id: 3, name: "Xtrike Me GM-203 Backlit", price: "12 AZN", stock: true, category: "Mouse" },
  { id: 4, name: "Havit MS959S Wireless Gaming", price: "35 AZN", stock: true, category: "Mouse" },
  { id: 5, name: "Defender Skull GM-180L", price: "14 AZN", stock: false, category: "Mouse" },
  { id: 6, name: "Everest Mercury X8 Gaming", price: "19 AZN", stock: true, category: "Mouse" },
  { id: 7, name: "Glorious Model O Wired Pink", price: "115 AZN", stock: true, category: "Mouse" },
  { id: 8, name: "Corsair M55 Pro RGB Black", price: "75 AZN", stock: true, category: "Mouse" },
  { id: 9, name: "Corsair Harpoon RGB Black", price: "65 AZN", stock: true, category: "Mouse" },
  { id: 10, name: "Asus TUF Gaming M4 Air", price: "95 AZN", stock: true, category: "Mouse" },
  { id: 11, name: "Polygold PG-885 White", price: "10 AZN", stock: true, category: "Mouse" },
  { id: 12, name: "Havit MS72 USB Gaming", price: "11 AZN", stock: true, category: "Mouse" },
  { id: 13, name: "Rampage Defilade SMX-R111", price: "38 AZN", stock: true, category: "Mouse" },
  { id: 14, name: "Katsuta M-762 RGB", price: "22 AZN", stock: true, category: "Mouse" },
  { id: 15, name: "Redragon Nemeanlion 2", price: "28 AZN", stock: true, category: "Mouse" },
  { id: 16, name: "Glorious Model I Black", price: "125 AZN", stock: true, category: "Mouse" },
  { id: 17, name: "E-Yooso X19 Gaming Mouse", price: "32 AZN", stock: true, category: "Mouse" },
  { id: 18, name: "Asus ROG Keris P509", price: "145 AZN", stock: true, category: "Mouse" },
  { id: 19, name: "Havit MS963WB RGB Wireless Mouse", price: "45 AZN", stock: true, category: "Mouse" },

  // --- KLAVIATURALAR ---
  { id: 20, name: "E-Yooso A68 RGB Mechanical", price: "55 AZN", stock: true, category: "Keyboard" },
  { id: 21, name: "Havit KB501CM 4-in-1 Combo", price: "45 AZN", stock: true, category: "Combo" },
  { id: 22, name: "Z-94 Transparent Keyboard", price: "85 AZN", stock: true, category: "Keyboard" },
  { id: 23, name: "E-Yooso Z-686 RGB White", price: "60 AZN", stock: true, category: "Keyboard" },
  { id: 24, name: "Havit KB488L RGB Gaming", price: "30 AZN", stock: true, category: "Keyboard" },
  { id: 25, name: "E-Yooso Z-19 Mechanical", price: "70 AZN", stock: true, category: "Keyboard" },
  { id: 26, name: "Havit KB885L RGB Mechanical", price: "85 AZN", stock: true, category: "Keyboard" },
  { id: 27, name: "Defender Element HB-520", price: "12 AZN", stock: true, category: "Keyboard" },

  // --- MOUSEPADLAR ---
  { id: 28, name: "HyperX Pulsefire Mat L", price: "35 AZN", stock: true, category: "Mousepad" },
  { id: 29, name: "Asus ROG Sheath Black XL", price: "65 AZN", stock: true, category: "Mousepad" },
  { id: 30, name: "2E Gaming Pro Speed D04", price: "22 AZN", stock: true, category: "Mousepad" },
  { id: 31, name: "Havit HV-MP860 Gaming Pad", price: "18 AZN", stock: true, category: "Mousepad" },
  { id: 32, name: "Havit HV-MP802 Mousepad", price: "5 AZN", stock: true, category: "Mousepad" },

  // --- NOUTBUKLAR (Gündəlik və Ofis) ---
  { id: 33, name: "Asus Vivobook E1504FA-L1013W", price: "1,049 AZN", stock: true, category: "Notebook", feature: "Ryzen 3 7320U, 8GB RAM, 256GB SSD" },
  { id: 34, name: "Lenovo ThinkBook 16 G6", price: "1,602 AZN", stock: true, category: "Notebook", feature: "Intel Core i5-1335U, 16GB RAM, 512GB SSD" },
  { id: 35, name: "HP Laptop 15-fd0323ci", price: "1,259 AZN", stock: true, category: "Notebook", feature: "Intel Core i5-1335U, 8GB RAM, 512GB SSD" },
  { id: 36, name: "Asus Vivobook 16 M1605YA", price: "1,399 AZN", stock: true, category: "Notebook", feature: "Ryzen 5 7530U, 16GB RAM, 512GB SSD" },
  { id: 37, name: "HP Laptop 15-fd0065ci", price: "1,187 AZN", stock: true, category: "Notebook", feature: "Intel Core i3-1315U, 8GB RAM, 256GB SSD" },
  { id: 38, name: "Lenovo V15 G4 AMN", price: "1,361 AZN", stock: true, category: "Notebook", feature: "Ryzen 5 7520U, 8GB RAM, 512GB SSD" },
  { id: 39, name: "HP 250 G9", price: "1,688 AZN", stock: true, category: "Notebook", feature: "Intel Core i7-1255U, 16GB RAM, 512GB SSD" },
  { id: 40, name: "Asus Vivobook Go E1504FA", price: "1,249 AZN", stock: true, category: "Notebook", feature: "Ryzen 5 7520U, 8GB RAM, 512GB SSD" },
  { id: 41, name: "Acer Aspire 3 A315", price: "999 AZN", stock: true, category: "Notebook", feature: "Intel Core i3-1215U, 8GB RAM, 256GB SSD" },
  { id: 42, name: "Lenovo IdeaPad Slim 3", price: "1,150 AZN", stock: true, category: "Notebook", feature: "Intel Core i3-N305, 8GB RAM, 512GB SSD" },


  {id:43,name:"ASUS TUF GeForce RTX™ 5060 OC",price:"798 AZN", stock:true,category:"Videokart",Gb:"8GB"},
  {id:44,name:"ASUS PRIME GeForce RTX™ 5080 16GB GDDR7 OC Edition",price:"4454 AZN",stock:true,category:"Videokart",Gb:"16GB"},
];

const creditInfo = `Daxili kredit 24 ayadək mümkündür. Rəsmi gəlir mənbəyi tələb olunmur. Şərtlər: 20+ yaş, gecikmə borcları olmamalıdır. Təsdiqdən sonra kredit ayrılır.`;

/**
 * Məhsul axtarışı üçün təkmilləşdirilmiş funksiya
 */
const productInfo = (productName) => {
  const product = products.find(p => p.name.toLowerCase().includes(productName.toLowerCase()));
  
  if (!product) {
    return `Təəssüf ki, "${productName}" Techbar stokunda tapılmadı. ❌`;
  }

  const featureText = product.feature ? `📌 Özəlliklər: ${product.feature}.` : "";
  const memoryText =  product.Gb ? `Özəlliklər: ${product.Gb}.` :"";
  const stockStatus = product.stock ? "Mövcuddur ✅" : "Tükənib ❌";

  return `${product.name} — Qiymət: ${product.price}. ${featureText} Stokda: ${stockStatus}`;
};

module.exports = { products, creditInfo, productInfo };