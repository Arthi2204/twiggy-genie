const API_BASE_URL = "https://twiggy-genie-35v6.onrender.com";

const searchBtn = document.getElementById("searchBtn");
const cityInput = document.getElementById("cityInput");
const restaurantList = document.getElementById("restaurantList");

let authToken = "";
let confirmationId = "";
let backendCount = 0;
let orderState = "preview"; // preview / confirmed / cancelled

// ---------- IMAGES ----------
const shot = (id) => `https://images.unsplash.com/photo-${id}?w=600`;

const restaurantImages = [
    "1517248135467-4c7edcad34c4", "1414235077428-338989a2e8c0", "1555396273-367ea4eb4db5",
    "1514933651103-005eec06c04b", "1559339352-11d035aa65de", "1565299624946-b28f40a0ae38",
    "1552566626-52f8b828add9", "1515003197210-e0cd7184f8b5", "1559329007-40df8a9345d8",
    "1550966871-3ed3cdb5ed0c", "1544148103-0773bf10d330", "1546069901-ba9599a7e63c",
    "1563379091339-03246963d96c", "1589302168068-964664d93dc0", "1599043513900-ed6fe01d3833",
    "1510130387422-82bed34b37e9", "1603894584373-5ac82b2ae398", "1532550907401-a500c9a57435",
    "1573080496219-bb080dd4f877", "1518013431117-eb1465fa5752", "1625944525533-473f1a3d54e7",
    "1631452180519-c014fe946bc7", "1612929633738-8fe44f7ec841", "1569718212165-3a8278d5f624",
    "1603133872878-684f208fb84b", "1601050690597-df0568f70950"
].map(shot);

const SPECIAL_RESTAURANTS = {
    "Coastal Express 102": "1730451735972-1bb60ef92c93",
    "Tadka Point 84": "1782049075942-bf308bd96350",
    "Chaat House 48": "1689075326462-581d7705c0ef"
};

// Unga sondha photo venumna: "Dish name": "https://..."
const MY_PHOTOS = {};

const PICKED = {
    "Chocolate Milkshake": ["1572490122747-3968b75cc699", "1577805947697-89e18249d767", "1641665271888-575e46923776"].map(shot),
    "Strawberry Milkshake": ["1579954115545-a95591f28bfc", "1773709337576-b3df17f61d58"].map(shot),
    "Apple Juice": ["1509459331813-67a0c10e527c", "1583064313769-298cb7c85852"].map(shot)
};

// Photo load aagalana colour card
function makeCardImage(name, emoji) {
    let hue = 0;
    for (const ch of name) hue = (hue * 31 + ch.charCodeAt(0)) % 360;
    const label = name.replace(/&/g, "&amp;").replace(/</g, "&lt;");
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400">
        <rect width="600" height="400" fill="hsl(${hue},70%,45%)"/>
        <text x="300" y="200" font-size="110" text-anchor="middle">${emoji}</text>
        <text x="300" y="300" font-size="34" font-family="sans-serif" fill="white" text-anchor="middle">${label}</text>
    </svg>`;
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function setImage(img, urls, name, emoji) {
    img.style.cssText = "display:block;width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:12px;background:#fff1dc";
    const list = [].concat(urls).filter(Boolean);
    let i = 0;
    img.onerror = () => {
        i++;
        if (i >= list.length) img.onerror = null;
        img.src = list[i] || makeCardImage(name, emoji);
    };
    img.src = list[0] || makeCardImage(name, emoji);
}

const isDrink = (name) => /juice|shake|milk|jigarthanda|lassi|lemonade/i.test(name);

function makeFrame(img) {
    const frame = document.createElement("div");
    frame.style.cssText = "position:relative;width:100%;aspect-ratio:4/3;overflow:hidden;border-radius:12px";
    const back = document.createElement("img");
    const side = document.createElement("img");
    const badge = document.createElement("span");
    back.alt = side.alt = "";
    img.replaceWith(frame);
    frame.append(back, img, side, badge);
    img.addEventListener("load", () => { back.src = img.src; });

    return (name, size, pick, split) => {
        const base = "position:absolute;margin:0;max-width:none;";
        const fill = base + "left:0;top:0;height:100%;";
        const half = split && pick;
        back.style.cssText = fill + "width:100%;object-fit:cover;filter:blur(18px);transform:scale(1.2)";
        img.style.cssText = fill + `width:${half ? "50%" : "100%"};object-fit:${isDrink(name) && !half ? "contain" : "cover"}`;
        side.style.cssText = base + (half
            ? "right:0;top:0;width:50%;height:100%;border-left:3px solid white;box-sizing:border-box;"
            : "right:8px;bottom:8px;width:34%;height:42%;border:3px solid white;border-radius:12px;")
            + `object-fit:cover;display:${pick ? "block" : "none"}`;
        if (pick) {
            side.onerror = () => { side.onerror = null; side.src = makeCardImage(pick.label, "🍽️"); };
            side.src = pick.url;
        }
        badge.textContent = size === "Special" ? "★ SPECIAL" : size.toUpperCase();
        badge.style.cssText = base + "left:8px;top:8px;padding:4px 10px;border-radius:20px;"
            + `background:${size === "Special" ? "#b8860b" : "#e65100"};color:white;font-weight:bold;font-size:13px`;
    };
}

// ---------- MENUS: oru restaurant-ku 6 dishes, engayum repeat illa ----------
// "Name|price|v (veg) / n (nonveg)|Wikipedia title"
// mudhal 3 = Combo dishes, adutha 3 = avangaloda jodi
// Ovvoru menu-kum extra 6 dishes (MENUS order-laye)
const MORE_DISHES = [
 "Laddu|60|v|Laddu;Barfi|90|v|Barfi;Soan Papdi|80|v|Soan papdi;Rasgulla|80|v|Rasgulla;Peda|70|v|Peda;Halwa|100|v|Halva",
 "Tamarind Rice|80|v|Tamarind Rice;Tomato Rice|80|v|Tomato Rice;Rasam|40|v|Rasam;Kootu|60|v|Kootu;Avial|70|v|Avial;Poriyal|50|v|Poriyal",
 "Shahi Paneer|230|v|Shahi Paneer;Malai Kofta|220|v|Malai Kofta;Chana Masala|160|v|Chana Masala;Rajma|150|v|Rajma;Aloo Gobi|140|v|Aloo Gobi;Kulcha|60|v|Kulcha",
 "Keema|260|n|Keema;Nihari|320|n|Nihari;Seekh Kebab|240|n|Seekh Kebab;Haleem|220|n|Haleem;Paratha|50|v|Paratha;Shahi Tukda|110|v|Shahi tukra",
 "Coleslaw|90|v|Coleslaw;Fruit Salad|120|v|Fruit Salad;Hummus Bowl|150|v|Hummus;Oatmeal|100|v|Oatmeal;Tomato Soup|90|v|Tomato Soup;Sweet Corn|80|v|Sweet Corn",
 "Kulfi|70|v|Kulfi;Falooda|110|v|Falooda;Sorbet|100|v|Sorbet;Frozen Yogurt|120|v|Frozen Yogurt;Crepe|130|v|Crêpe;Banana Split|160|v|Banana Split",
 "Kabsa|280|n|Kabsa;Mandi|320|n|Mandi (food);Mirchi Salan|80|v|Mirchi ka salan;Qubani Ka Meetha|100|v|Qubani-ka-Meetha;Boiled Egg|30|n|Boiled Egg;Khichdi|120|v|Khichdi",
 "Kachori|50|v|Kachori;Aloo Tikki|70|v|Aloo Tikki;Vada Pav|40|v|Vada Pav;Dhokla|70|v|Dhokla;Papri Chaat|80|v|Papri Chaat;Chole Bhature|130|v|Chole Bhature",
 "Puttu|70|v|Puttu;Modak|60|v|Modak;Adai|80|v|Adai;Pesarattu|90|v|Pesarattu;Poha|60|v|Poha;Sevai|70|v|Rice vermicelli",
 "Mutton Curry|300|n|Mutton Curry;Kothu Parotta|160|n|Kothu Parotta;Chicken Curry|220|n|Chicken Curry;Omelette|60|n|Omelette;Ghee Rice|130|v|Ghee Rice;Tapioca|90|v|Tapioca",
 "Chilli Paneer|190|v|Chilli Paneer;Manchow Soup|110|v|Manchow Soup;Sweet and Sour Chicken|220|n|Sweet and sour;Kung Pao Chicken|240|n|Kung Pao chicken;Mapo Tofu|190|v|Mapo Tofu;Wontons|140|n|Wonton",
 "Lobster|450|n|Lobster;Mussels|300|n|Mussel;Fish Curry|240|n|Fish Curry;Clam Chowder|180|n|Clam Chowder;Grilled Fish|320|n|Fish as food",
 "Muffin|70|v|Muffin;Bagel|90|v|Bagel;Cookies|60|v|Cookie;Danish Pastry|110|v|Danish Pastry;Apple Pie|140|v|Apple Pie;Black Forest Cake|170|v|Black Forest gateau",
 "Banana Chips|50|v|Banana Chips;Thattai|40|v|Thattai;Suzhiyam|50|v|Suzhiyam;Bombay Mixture|40|v|Bombay mix;Paruppu Vada|40|v|Paruppu Vada;Cheese Balls|90|v|Cheese balls",
 "Cold Coffee|90|v|Iced coffee;Cappuccino|100|v|Cappuccino;Rose Milk|60|v|Rose Milk;Jigarthanda|90|v|Jigarthanda;Rusk|30|v|Rusk;Toast|50|v|Toast (food)",
 "Club Sandwich|170|n|Club Sandwich;Fried Chicken|280|n|Fried Chicken;Nachos|160|v|Nachos;Cheese Fries|150|v|Cheese Fries;Tacos|180|n|Taco;Burrito|200|n|Burrito",
 "Fish Fingers|230|n|Fish finger;Crab Cakes|280|n|Crab cake;Ceviche|300|n|Ceviche;Fish Molee|260|n|Fish Molee;Tuna Salad|220|n|Tuna Salad;Smoked Salmon|350|n|Smoked Salmon",
 "Chicken Tikka|240|n|Chicken Tikka;BBQ Ribs|380|n|Ribs (food);Satay|220|n|Satay;Shish Taouk|260|n|Shish Taouk;Adana Kebab|270|n|Adana kebabı;Pita|60|v|Pita",
 "Risotto|260|v|Risotto;Gnocchi|240|v|Gnocchi;Ravioli|250|v|Ravioli;Minestrone|140|v|Minestrone;Panna Cotta|160|v|Panna Cotta;Cannoli|150|v|Cannoli",
 "Bibimbap|260|n|Bibimbap;Kimchi Fried Rice|220|n|Kimchi Fried Rice;Tempura|230|n|Tempura;Laksa|250|n|Laksa;Mango Sticky Rice|150|v|Mango sticky rice;Teriyaki Chicken|270|n|Teriyaki"
];

const EXTRA_DISHES = [
 "Sandesh|90|v|Sandesh (confectionery);Ghevar|110|v|Ghevar;Imarti|70|v|Imarti;Balushahi|60|v|Balushahi",
 "Coconut Rice|80|v|Coconut Rice;Chapati|40|v|Chapati;Kuzhambu|70|v|Kuzhambu;Thoran|60|v|Thoran",
 "Matar Paneer|200|v|Mattar paneer;Kadai Paneer|230|v|Kadai Paneer;Baingan Bharta|160|v|Baingan Bharta;Sweet Lassi|80|v|Lassi",
 "Galouti Kebab|280|n|Galouti Kebab;Sheermal|60|v|Sheermal;Paya Soup|220|n|Paya (food);Chicken Do Pyaza|260|n|Do pyaza",
 "Quinoa Bowl|190|v|Quinoa;Avocado Toast|180|v|Avocado Toast;Muesli|130|v|Muesli;Carrot Juice|90|v|Carrot Juice",
 "Affogato|150|v|Affogato;Churros|140|v|Churro;Choco Lava Cake|160|v|Molten chocolate cake;Macarons|180|v|Macaron",
 "Shorba|120|n|Shorba;Kofta|230|n|Kofta;Dum Aloo|160|v|Dum Aloo;Sheer Khurma|100|v|Sheer Khurma",
 "Ragda Pattice|90|v|Ragda Pattice;Misal Pav|100|v|Misal;Jhal Muri|50|v|Jhalmuri;Aloo Chaat|70|v|Aloo Chaat",
 "Ragi Mudde|80|v|Ragi Mudde;Akki Roti|70|v|Akki rotti;Puran Poli|60|v|Puran Poli;Ada|50|v|Ada (food)",
 "Pathiri|60|v|Pathiri;Unniyappam|70|v|Unni appam;Egg Bhurji|90|n|Egg Bhurji;Sadya|250|v|Sadya",
 "Hot and Sour Soup|110|v|Hot and Sour Soup;Dumplings|160|n|Jiaozi;Peking Duck|450|n|Peking Duck;Char Siu|320|n|Char Siu",
 "Scallops|420|n|Scallop;Salmon Steak|480|n|Salmon as food;Paella|350|n|Paella;Octopus|390|n|Octopus as food",
 "Eclair|90|v|Éclair;Pretzel|80|v|Pretzel;Swiss Roll|100|v|Swiss Roll;Fruit Tart|120|v|Tart",
 "Omapodi|50|v|Sev (food);Adhirasam|50|v|Adhirasam;Kozhukattai|60|v|Kozhukattai;Potato Chips|50|v|Potato chip",
 "Ginger Tea|30|v|Ginger Tea;Hot Chocolate|110|v|Hot Chocolate;Espresso|90|v|Espresso;Biscuits|30|v|Biscuit",
 "Chicken Wrap|160|n|Wrap (food);Quesadilla|170|v|Quesadilla;Vanilla Shake|120|v|Milkshake;Potato Wedges|120|v|Potato Wedges",
 "Fish Tikka|280|n|Fish Tikka;Sashimi|380|n|Sashimi;Prawn Cocktail|260|n|Prawn Cocktail;Fish Soup|180|n|Fish Soup",
 "Mixed Grill|420|n|Mixed Grill;Souvlaki|260|n|Souvlaki;Shashlik|250|n|Shashlik;Doner Kebab|190|n|Doner Kebab",
 "Calzone|240|v|Calzone;Focaccia|150|v|Focaccia;Caprese Salad|190|v|Caprese Salad;Arancini|180|v|Arancini",
 "Nasi Goreng|240|n|Nasi Goreng;Pho|260|n|Pho;Udon|230|v|Udon;Green Curry|250|v|Green Curry"
];

// Card-la kaatura cuisine, menu-oda match aagum
const MENU_TYPES = ["Sweets", "Home Meals", "North Indian", "Mughlai", "Healthy", "Ice Cream & Desserts",
    "Biryani", "Chaat", "Tiffin", "Chettinad & Kerala", "Chinese", "Seafood", "Bakery", "Snacks",
    "Cafe", "Burgers", "Seafood", "Grill", "Italian", "Asian"];

const MENUS = [
 // 1 Madhuram Sweets
 "Gulab Jamun|80|v|Gulab jamun;Jalebi|70|v|Jalebi;Mysore Pak|90|v|Mysore pak;Rasmalai|100|v|Ras malai;Rabri|90|v|Rabri;Kaju Katli|120|v|Kaju katli",
 // 2 Namma Veedu Virundhu
 "Curd Rice|80|v|Curd rice;Lemon Rice|80|v|Lemon rice;Sambar Rice|90|v|Sambar (dish);Papad|30|v|Papadam;Payasam|60|v|Kheer;Buttermilk|40|v|Chaas",
 // 3 Saffron Courtyard
 "Paneer Butter Masala|220|v|Paneer makhani;Dal Makhani|180|v|Dal makhani;Palak Paneer|200|v|Palak paneer;Butter Naan|50|v|Naan;Jeera Rice|110|v|Jeera rice;Tandoori Roti|30|v|Tandoori roti",
 // 4 The Royal Lantern
 "Butter Chicken|280|n|Butter chicken;Mutton Rogan Josh|340|n|Rogan josh;Chicken Korma|270|n|Korma;Rumali Roti|40|v|Rumali roti;Veg Pulao|140|v|Pilaf;Phirni|90|v|Phirni",
 // 5 Pasumai Leaf Kitchen
 "Greek Salad|160|v|Greek salad;Caesar Salad|180|n|Caesar salad;Sprout Salad|110|v|Sprouting;Vegetable Soup|100|v|Vegetable soup;Green Smoothie|130|v|Smoothie;Watermelon Juice|70|v|Watermelon",
 // 6 Honey Spoon
 "Chocolate Brownie|130|v|Chocolate brownie;Waffle|150|v|Waffle;Pancake|130|v|Pancake;Ice Cream Sundae|140|v|Sundae;Gelato|120|v|Gelato;Chocolate Milkshake|120|v|Chocolate milk",
 // 7 Dum Story
 "Chicken Biryani|220|n|Biryani;Hyderabadi Biryani|280|n|Hyderabadi biryani;Thalassery Biryani|260|n|Thalassery cuisine;Chicken 65|180|n|Chicken 65;Raita|40|v|Raita;Double Ka Meetha|80|v|Double ka meetha",
 // 8 Chaat Chowpatty Garden
 "Pani Puri|60|v|Panipuri;Bhel Puri|70|v|Bhelpuri;Pav Bhaji|120|v|Pav bhaji;Sev Puri|70|v|Sevpuri;Dahi Vada|80|v|Dahi vada;Samosa|40|v|Samosa",
 // 9 Thinnai Tiffins
 "Masala Dosa|90|v|Masala dosa;Idli|50|v|Idli;Pongal|80|v|Pongal (dish);Medu Vada|60|v|Medu vada;Uttapam|90|v|Uttapam;Kesari|60|v|Kesari bat",
 // 10 Spice Malligai
 "Parotta|80|v|Parotta;Appam|70|v|Appam;Idiyappam|70|v|Idiyappam;Chicken Chettinad|240|n|Chicken Chettinad;Egg Curry|120|n|Egg curry;Vegetable Stew|110|v|Ishtu",
 // 11 Red Bamboo
 "Fried Rice|160|v|Fried rice;Hakka Noodles|140|v|Chow mein;Schezwan Noodles|150|v|Lo mein;Gobi Manchurian|140|v|Gobi manchurian;Chilli Chicken|200|n|Chilli chicken;Spring Roll|120|v|Spring roll",
 // 12 Marina Pearl
 "Fish Fry|250|n|Fried fish;Prawn Curry|290|n|Prawn curry;Crab Masala|320|n|Chilli crab;Steamed Rice|60|v|Cooked rice;Neer Dosa|70|v|Neer dosa;Sol Kadhi|50|v|Sol kadhi",
 // 13 (bakery)
 "Croissant|90|v|Croissant;Puff|40|v|Puff pastry;Sandwich|100|v|Sandwich;Cupcake|60|v|Cupcake;Doughnut|80|v|Doughnut;Cheesecake|160|v|Cheesecake",
 // 14 Thoppu Vilas
 "Bajji|50|v|Bajji;Pakora|60|v|Pakora;Bonda|50|v|Bonda (snack);Murukku|40|v|Murukku;Paniyaram|70|v|Paddu;Sundal|40|v|Sundal",
 // 15 Kaveri Kaapi House
 "Kal Dosa|80|v|Dosa;Poori|80|v|Puri (food);Rava Dosa|90|v|Rava dosa;Filter Coffee|40|v|Indian filter coffee;Masala Chai|30|v|Masala chai;Badam Milk|70|v|Badam milk",
 // 16 Blue Wave Diner
 "Cheese Burger|190|n|Cheeseburger;Veg Burger|130|v|Veggie burger;Hot Dog|150|n|Hot dog;French Fries|100|v|French fries;Onion Rings|110|v|Onion ring;Nuggets|140|n|Chicken nugget",
 // 17 Kadal Thendral Park
 "Fish and Chips|280|n|Fish and chips;Fried Prawns|260|n|Fried prawn;Calamari|270|n|Squid as food;Lemonade|50|v|Lemonade;Tender Coconut|60|v|Coconut water;Mojito|110|v|Mojito",
 // 18 Charcoal Nawab
 "Grill Chicken|220|n|Barbecue chicken;Chicken Shawarma|140|n|Shawarma;Tandoori Chicken|240|n|Tandoori chicken;Chicken Kebab|210|n|Kebab;Paneer Tikka|180|v|Paneer tikka;Falafel|130|v|Falafel",
 // 19 Coral Bay Table
 "Double Cheese Pizza|320|v|Pizza;Pasta|220|v|Pasta;Lasagne|260|n|Lasagne;Garlic Bread|120|v|Garlic bread;Bruschetta|140|v|Bruschetta;Tiramisu|180|v|Tiramisu",
 // 20 Lotus Wok
 "Chicken Katsu|320|n|Chicken katsu;Ramen|260|n|Ramen;Pad Thai|240|n|Pad thai;Momos|130|v|Momo (food);Dim Sum|160|n|Dim sum;Bubble Tea|140|v|Bubble tea"
].map((menu, i) => `${menu};${MORE_DISHES[i]};${EXTRA_DISHES[i]}`.split(";").filter((x) => x.trim()).map((item) => {
    const [name, price, veg, title] = item.split("|");
    return { name, price: Number(price), veg: veg === "v" ? "veg" : "nonveg", title };
}));

const RESTAURANT_NAMES = {
    "Sweet House 6": "Madhuram Sweets", "Desi House 12": "Namma Veedu Virundhu",
    "Masala Junction 18": "Saffron Courtyard", "Urban Darbar 24": "The Royal Lantern",
    "Green Express 30": "Pasumai Leaf Kitchen", "Sweet Kitchen 36": "Honey Spoon",
    "Biryani Co 42": "Dum Story", "Chaat House 48": "Chaat Chowpatty Garden",
    "Tiffin Corner 54": "Thinnai Tiffins", "Masala House 60": "Spice Malligai",
    "Dragon Hub 66": "Red Bamboo", "Biryani Cafe 72": "Marina Pearl",
    "Tadka Point 84": "Thoppu Vilas", "Tiffin Junction 90": "Kaveri Kaapi House",
    "Biryani Hub 96": "Blue Wave Diner", "Coastal Express 102": "Kadal Thendral Park",
    "Grill Darbar 108": "Charcoal Nawab", "Coastal Point 114": "Coral Bay Table",
    "Urban Point 120": "Lotus Wok"
};

let wikiPhotos;

function loadPhotos() {
    if (wikiPhotos) return wikiPhotos;
    const titles = MENUS.flat().map((d) => d.title);
    const batches = [];
    for (let i = 0; i < titles.length; i += 40) batches.push(titles.slice(i, i + 40));

    wikiPhotos = Promise.all(batches.map(async (batch) => {
        const params = new URLSearchParams({
            action: "query", format: "json", origin: "*", redirects: "1",
            prop: "pageimages", piprop: "thumbnail", pithumbsize: "640",
            pilimit: "50", titles: batch.join("|")
        });
        const data = await (await fetch(`https://en.wikipedia.org/w/api.php?${params}`)).json();
        const renamed = {};
        [...(data.query.normalized || []), ...(data.query.redirects || [])]
            .forEach((r) => { renamed[r.from] = r.to; });
        const byTitle = {};
        Object.values(data.query.pages).forEach((p) => { byTitle[p.title] = p.thumbnail?.source; });
        return batch.map((title) => {
            let t = title;
            while (renamed[t] && renamed[t] !== t) t = renamed[t];
            return [title, byTitle[t]];
        });
    })).then((lists) => new Map(lists.flat()))
        .catch((error) => { console.error(error); wikiPhotos = null; return new Map(); });
    return wikiPhotos;
}

const hashOf = (text) => [...String(text)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
const niceRating = (key) => (4.1 + (hashOf(key) % 5) / 10).toFixed(1);
const restaurantNumber = (r) => Math.floor(Number(r.name.match(/\d+/)?.[0] || 0) / 6 || hashOf(r.id));

// ---------- MISSING PHOTOS: Wikimedia Commons-la thedum ----------
// Dish: photo thedura vaarthai (Wikimedia Commons)
const PHOTO_SEARCH = {
    "Cold Coffee": "Cold Coffee",
    "Rose Milk": "Rose Milk",
    "Badam Milk": "Badam Milk",
    "Jigarthanda": "Jigarthanda",
    "Cheese Fries": "Cheese Fries",
    "Mandi": "chicken mandi rice",
    "Keema": "keema matar curry bowl",
    "Watermelon Juice": "watermelon juice glass",
    "Sevai": "lemon sevai",
    "Carrot Juice": "fresh carrot juice glass",
    "Peking Duck": "Peking duck sliced plate",
    "Sundal": "chickpea sundal",
    "Suzhiyam": "susiyam sweet",
    "Bombay Mixture": "Bombay mix snack",
    "Cheese Balls": "fried cheese balls",
    "Hot Chocolate": "hot chocolate mug",
    "Rusk": "rusk toast biscuits",
    "Potato Wedges": "potato wedges plate",
    "Pasta": "penne pasta tomato sauce",
    "Double Cheese Pizza": "cheese pizza",
    "Chicken Katsu": "chicken katsu plate",
    "Mango Sticky Rice": "mango sticky rice",
    "Bubble Tea": "bubble tea glass tapioca pearls",
    "Fish Fry": "fish fry plate",
    "Prawn Curry": "prawn curry bowl",
    "Crab Masala": "crab masala curry",
    "Lobster": "cooked lobster plate",
    "Mussels": "cooked mussels dish",
    "Fish Curry": "fish curry bowl",
    "Clam Chowder": "clam chowder bowl",
    "Grilled Fish": "grilled fish plate",
    "Scallops": "seared scallops plate",
    "Salmon Steak": "grilled salmon fillet plate",
    "Paella": "seafood paella",
    "Octopus": "grilled octopus dish",
    "Fish and Chips": "fish and chips plate",
    "Fried Prawns": "fried prawns plate",
    "Calamari": "fried calamari rings",
    "Fish Fingers": "fish fingers plate",
    "Crab Cakes": "crab cakes plate",
    "Ceviche": "ceviche dish",
    "Fish Molee": "fish molee",
    "Tuna Salad": "tuna salad plate",
    "Smoked Salmon": "smoked salmon plate",
    "Fish Tikka": "fish tikka",
    "Sashimi": "sashimi platter",
    "Prawn Cocktail": "prawn cocktail glass",
    "Fish Soup": "fish soup bowl"
};
// Photo pidikkalana: "Dish name": 1 (illa 2, 3...) - adutha photo varum
const PHOTO_PICK = {};
const searched = new Set();

async function fillPhotos(menu, found) {
    await Promise.all(menu.map(async (dish) => {
        if (searched.has(dish.name) || MY_PHOTOS[dish.name] || PICKED[dish.name]) return;
        if (found.get(dish.title) && !PHOTO_SEARCH[dish.name]) return;
        const params = new URLSearchParams({
            action: "query", format: "json", origin: "*", generator: "search",
            gsrsearch: `${PHOTO_SEARCH[dish.name] || dish.name} filetype:bitmap`, gsrnamespace: "6", gsrlimit: "8",
            prop: "imageinfo", iiprop: "url", iiurlwidth: "640"
        });
        try {
            const data = await (await fetch(`https://commons.wikimedia.org/w/api.php?${params}`)).json();
            const results = Object.values(data.query?.pages || {}).sort((a, b) => a.index - b.index);
            const url = (results[PHOTO_PICK[dish.name] || 0] || results[0])?.imageinfo?.[0]?.thumburl;
            if (url) found.set(dish.title, url);
            searched.add(dish.name);
        } catch (error) { console.error(error); }
    }));
}

// ---------- BUILD MENU ----------
const menuIndex = (r) => (restaurantNumber(r) + MENUS.length - 1) % MENUS.length;

function buildMenu(restaurant, found) {
    const number = restaurantNumber(restaurant);
    const menu = MENUS[menuIndex(restaurant)];
    const photoOf = (d) => MY_PHOTOS[d.name] || (PICKED[d.name] || [])[0] || found.get(d.title);

    const groups = menu.map((dish, i) => {
        const make = (size, price, extra = {}) => ({
            id: `local-${restaurant.id}-${dish.name}-${size}`, local: true, size, price,
            name: `${dish.name} (${size})`, veg_type: dish.veg,
            prep_minutes: 10 + hashOf(dish.name) % 16, ...extra
        });
        const group = { famous: i === 0, name: dish.name, photos: [photoOf(dish)], variants: [make("Classic", dish.price)] };

        if (i < 3) { // Combo + Special
            const pair = menu[i + 3];
            const other = menu[i + 6]; // Special-ku vera jodi, vera photo
            const sideOf = (d) => ({ label: d.name, url: photoOf(d) || makeCardImage(d.name, "🍽️") });
            const combo = dish.price + Math.round(pair.price * 0.8);
            group.variants.push(
                make("Combo", combo, {
                    name: `${dish.name} + ${pair.name} (Combo)`,
                    side: sideOf(pair), split: false
                }),
                make("Special", dish.price + Math.round(other.price * 0.8) + 60, {
                    name: `${dish.name} + ${other.name} (Special)`,
                    side: sideOf(other), split: true
                })
            );
        } else if ([3, 4, 5, 9, 10, 11, 12, 13, 14].includes(i)) { // 5, 11 = Buy 1 Get 1; mathadhu 20% OFF
            const v = group.variants[0];
            const bogo = i === 5 || i === 11 || i === 14;
            if (bogo) v.bogo = true;
            else { v.oldPrice = v.price; v.price = Math.round(v.price * 0.8); }
            v.id = `${bogo ? "bogo" : "off"}-${v.id}`;
            v.name += bogo ? " - Buy 1 Get 1" : " - 20% Offer";
        }
        return group;
    });

    // shuffle: offers eppavum mudhalla varaadhu
    const order = (g) => hashOf(`${restaurant.id}|${g.name}`);
    return groups.sort((a, b) => order(a) - order(b));
}

// ---------- REVIEWS ----------
function readStore(key) {
    try { return JSON.parse(localStorage.getItem(key)) || []; } catch { return []; }
}
function writeStore(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { console.error(e); }
}

function addReviewBox(card, key) {
    const box = document.createElement("details");
    box.innerHTML = `
        <summary>⭐ Review / Feedback</summary>
        <select>
            <option value="5">⭐⭐⭐⭐⭐</option><option value="4">⭐⭐⭐⭐</option>
            <option value="3">⭐⭐⭐</option><option value="2">⭐⭐</option><option value="1">⭐</option>
        </select>
        <textarea rows="2" placeholder="Unga feedback"></textarea>
        <button>Submit</button>
        <div></div>
    `;
    const list = box.querySelector("div");
    const show = () => {
        list.innerHTML = "";
        readStore(key).forEach((r) => {
            const p = document.createElement("p");
            p.textContent = `${"⭐".repeat(r.stars)} ${r.text}`;
            list.appendChild(p);
        });
    };
    box.querySelector("button").addEventListener("click", () => {
        const text = box.querySelector("textarea").value.trim();
        if (!text) return alert("Feedback type pannunga!");
        writeStore(key, [...readStore(key), { stars: Number(box.querySelector("select").value), text }]);
        box.querySelector("textarea").value = "";
        show();
    });
    show();
    card.appendChild(box);
}

// ---------- API ----------
async function createUserToken() {
    const response = await fetch(`${API_BASE_URL}/api/eval/token`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ diet: "veg", allergens: [], city: "Chennai", budget: 500 })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.detail || "Token creation failed");
    authToken = data.token;
}

async function api(path, options = {}, errorMessage = "Request failed") {
    const response = await fetch(`${API_BASE_URL}${path}`, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...(authToken && { "Authorization": `Bearer ${authToken}` })
        }
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.detail || errorMessage);
    return data;
}

// ---------- CART ----------
const extrasTotal = () => readStore("extraCart").reduce((sum, x) => sum + x.subtotal, 0);

async function loadCart() {
    try {
        const data = await api("/api/cart", {}, "Unable to load cart");
        backendCount = data.items?.length || 0;
        data.items = [...(data.items || []), ...readStore("extraCart")];
        data.total_price = Number(data.total_price || 0) + extrasTotal();
        const cartList = document.getElementById("cartList");
        cartList.innerHTML = data.items.length ? "" : "<p>Your cart is empty.</p>";

        data.items.forEach((item) => {
            const card = document.createElement("div");
            card.className = "restaurant-card";
            card.innerHTML = `
                <h3>${item.name}</h3>
                <p>Price: ₹${item.price}</p>
                <p>Quantity: ${item.quantity}</p>
                <p>Subtotal: ₹${item.subtotal}</p>
                <button class="remove-cart-btn">Remove ❌</button>
            `;
            card.querySelector(".remove-cart-btn").addEventListener("click", async () => {
                if (!confirm("Remove this item from your cart?")) return;
                if (item.local) {
                    writeStore("extraCart", readStore("extraCart").filter((x) => x.dish_id !== item.dish_id));
                    return loadCart();
                }
                try {
                    await api(`/api/cart/remove/${encodeURIComponent(item.dish_id)}`,
                        { method: "DELETE" }, "Unable to remove item");
                    alert("Item removed successfully!");
                    await loadCart();
                } catch (error) {
                    alert(error.message);
                }
            });
            cartList.appendChild(card);
        });

        document.getElementById("cartTotal").textContent = `Total: ₹${data.total_price}`;
    } catch (error) {
        console.error("Cart error:", error);
    }
}

function addExtra(v) {
    const items = readStore("extraCart");
    let item = items.find((x) => x.dish_id === v.id);
    if (!item) items.push(item = { dish_id: v.id, name: v.name, price: v.price, quantity: 0, local: true });
    const step = v.bogo ? 2 : 1;
    item.quantity += step;
    item.subtotal = item.price * item.quantity / step;
    writeStore("extraCart", items);
    alert("Item added to cart! 🛒");
    loadCart();
}

async function addToCart(dishId, button) {
    try {
        button.disabled = true;
        button.textContent = "Adding...";
        await api("/api/cart/add", {
            method: "POST",
            body: JSON.stringify({ dish_id: dishId, quantity: 1 })
        }, "Unable to add item");
        alert("Item added to cart! 🛒");
        await loadCart();
    } catch (error) {
        alert(error.message);
    } finally {
        button.disabled = false;
        button.textContent = "Add to Cart 🛒";
    }
}

// ---------- ORDER ----------
async function previewOrder() {
    ["orderPreview", "trackResult", "cancelResult"].forEach((id) => {
        document.getElementById(id).innerHTML = "";
    });
    try {
        await loadCart();
        if (!backendCount && !extrasTotal()) return alert("Your cart is empty.");
        const data = backendCount
            ? await api("/api/order/preview", { method: "POST" }, "Preview failed")
            : { confirmation_id: `DEMO-${Date.now()}`, total_price: 0, status: "preview" };
        data.total_price = Number(data.total_price) + extrasTotal();
        confirmationId = data.confirmation_id;
        orderState = "preview";
        document.getElementById("orderPreview").innerHTML = `
            <h3>Order Summary 🛍️</h3>
            <p>Total: ₹${data.total_price}</p>
            <p>Status: ${data.status}</p>
            <p>Confirmation ID: ${data.confirmation_id}</p>
        `;
    } catch (error) {
        alert(error.message);
    }
}

async function placeOrder() {
    if (!confirmationId) return alert("Please preview your order first!");
    if (!confirm("Are you sure you want to place this order?")) return;
    try {
        if (!confirmationId.startsWith("DEMO-")) {
            await api("/api/order/place", {
                method: "POST",
                body: JSON.stringify({ confirmation_id: confirmationId })
            }, "Order placement failed");
        }
        writeStore("extraCart", []);
        orderState = "confirmed";
        showStatus("cancelResult", "");
        showStatus("trackResult", "Order Confirmed ✅");
        alert("Order placed successfully! ❤️");
        await loadCart();
    } catch (error) {
        alert(error.message);
    }
}

const STATUS_TEXT = {
    preview: "Order not placed yet",
    confirmed: "Order Confirmed ✅",
    cancelled: "Order Cancelled ❌"
};

function showStatus(id, text) {
    document.getElementById(id).innerHTML = text ? `<p>Status: ${text}</p>` : "";
}


function trackOrder() {
    if (!confirmationId) {
        alert("Please preview your order first!");
        return;
    }

    const status = STATUS_TEXT[orderState] || "Order status unavailable";
    const result = document.getElementById("trackResult");

    result.innerHTML = `
        <h3>📦 Order Tracking</h3>
        <p>Confirmation ID: ${confirmationId}</p>
        <p>Status: ${status}</p>
        <p>Last checked: ${new Date().toLocaleTimeString()}</p>
    `;

    result.scrollIntoView({ behavior: "smooth", block: "center" });
}


async function cancelOrder() {
    if (!confirmationId) return alert("Please preview your order first!");
    if (!confirm("Are you sure you want to cancel this order?")) return;
    try {
        if (!confirmationId.startsWith("DEMO-")) {
            await api(`/api/order/cancel/${encodeURIComponent(confirmationId)}`,
                { method: "POST" }, "Order cancellation failed");
        }
        orderState = "cancelled";
        showStatus("trackResult", "");
        showStatus("cancelResult", STATUS_TEXT.cancelled);
    } catch (error) {
        alert(error.message);
    }
}

document.getElementById("previewOrderBtn").addEventListener("click", previewOrder);
document.getElementById("placeOrderBtn").addEventListener("click", placeOrder);
document.getElementById("trackOrderBtn").addEventListener("click", trackOrder);
document.getElementById("cancelOrderBtn").addEventListener("click", cancelOrder);

// ---------- MENU ----------
let menuRequest = 0;

async function showMenu(restaurant) {
    const request = ++menuRequest;
    const menuSection = document.getElementById("menuSection");
    const menuList = document.getElementById("menuList");

    menuSection.style.display = "block";
    menuList.innerHTML = "<p>Loading menu...</p>";
    menuSection.scrollIntoView({ behavior: "smooth" });

    try {
        const found = await loadPhotos();
        await fillPhotos(MENUS[menuIndex(restaurant)], found);
        if (request !== menuRequest) return;
        menuList.innerHTML = "";

        buildMenu(restaurant, found).forEach((group) => {
            const card = document.createElement("div");
            card.className = "restaurant-card";
            const options = group.variants
                .map((v, n) => `<option value="${n}">${v.size} - ₹${v.price}</option>`)
                .join("");
            card.innerHTML = `
                <img class="dish-image" alt="${group.name}">
                <h3>🍴 ${group.name}</h3>
                <select>${options}</select>
                <p class="dish-info"></p>
                <button class="add-cart-btn">Add to Cart 🛒</button>
            `;
            const img = card.querySelector("img");
            const select = card.querySelector("select");
            const info = card.querySelector(".dish-info");
            const decorate = makeFrame(img);
            const line = (text) => {
                const span = document.createElement("span");
                span.style.cssText = "display:block;font-weight:bold;color:#2e7d32";
                span.textContent = text;
                info.appendChild(span);
            };
            const update = () => {
                const n = Number(select.value);
                const v = group.variants[n];
                info.textContent =
                    `⭐ ${niceRating(restaurant.id + group.name)} • ⏱️ ${v.prep_minutes} minutes • ${v.veg_type}`;
                setImage(img, group.photos, group.name, "🍲");
                if (group.famous) line("🏆 Famous dish");
                if (v.side) line(`🎁 ${group.name} + ${v.side.label}`);
                if (v.oldPrice) line(`🔥 20% OFF: ₹${v.oldPrice} → ₹${v.price}`);
                if (v.bogo) line("🎉 Buy 1 Get 1 FREE");
                decorate(group.name, v.size, v.side, v.split);
            };
            select.addEventListener("change", update);
            update();

            const button = card.querySelector(".add-cart-btn");
            button.addEventListener("click", () => {
                const v = group.variants[select.value];
                v.local ? addExtra(v) : addToCart(v.id, button);
            });

            addReviewBox(card, `review|${restaurant.id}|${group.name}`);
            menuList.appendChild(card);
        });
    } catch (error) {
        menuList.innerHTML = `<p>${error.message}</p>`;
        console.error(error);
    }
}

// ---------- SEARCH RESTAURANTS ----------
searchBtn.addEventListener("click", async () => {
    const city = cityInput.value.trim();
    if (!city) return alert("Please enter your city!");

    restaurantList.innerHTML = "<p>Finding restaurants...</p>";

    try {
        if (!authToken) await createUserToken();

        const data = await api(`/api/restaurants?city=${encodeURIComponent(city)}`,
            {}, "Unable to fetch restaurants");

        restaurantList.innerHTML = "";

        if (!data.restaurants || data.restaurants.length === 0) {
            restaurantList.innerHTML = "<p>No restaurants found in this city.</p>";
            return;
        }

        data.restaurants.forEach((restaurant, index) => {
            const card = document.createElement("div");
            card.className = "restaurant-card";
            const title = RESTAURANT_NAMES[restaurant.name] || restaurant.name;
            card.innerHTML = `
                <img class="dish-image" alt="${title}">
                <h3>${title}</h3>
                <p>${MENU_TYPES[menuIndex(restaurant)]}</p>
                <p>📍 ${restaurant.city || city}</p>
                <p>⭐ ${niceRating(restaurant.id)}</p>
                <button class="view-menu-btn">View Menu 🍽️</button>
            `;

            setImage(card.querySelector("img"), SPECIAL_RESTAURANTS[restaurant.name]
                ? shot(SPECIAL_RESTAURANTS[restaurant.name]) : restaurantImages[index], restaurant.name, "🍽️");

            card.querySelector(".view-menu-btn")
                .addEventListener("click", () => showMenu(restaurant));

            restaurantList.appendChild(card);
        });
    } catch (error) {
        restaurantList.innerHTML = `<p>${error.message}</p>`;
        console.error(error);
    }
});