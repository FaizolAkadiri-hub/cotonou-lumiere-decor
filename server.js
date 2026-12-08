const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');

const app = express();
const PORT = process.env.PORT || 3001;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'cotonou2026';
const adminSessions = new Set();

function requireAdmin(req, res, next) {
  const token = req.headers['x-admin-token'] || '';
  if (!token || !adminSessions.has(token)) {
    return res.status(401).json({ error: 'Admin authentication required' });
  }
  return next();
}

app.use(cors());
app.use(express.json());

const UPLOADS_DIR = path.join(__dirname, 'public', 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}
app.use('/uploads', express.static(UPLOADS_DIR));

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOADS_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname) || '.jpg';
    const safeName = `${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`;
    cb(null, safeName);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype && file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'));
    }
  },
});

const DATA_DIR = path.join(__dirname, 'data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');

const DEFAULT_DELIVERY_ZONES = [
  {
    id: 'zone-pickup',
    type: 'pickup',
    nameFr: 'Retrait en boutique (Cotonou)',
    nameEn: 'In-Store Pickup (Cotonou)',
    areasFr: 'Récupérez votre commande préparée au showroom',
    areasEn: 'Collect your prepared order at our showroom',
    etaFr: 'Prêt en 1h – 2h',
    etaEn: 'Ready in 1–2 hrs',
    price: 0,
    active: true,
  },
  {
    id: 'zone-cotonou',
    type: 'delivery',
    nameFr: 'Livraison Cotonou Centre',
    nameEn: 'Cotonou City Delivery',
    areasFr: 'Ganhi, Dantokpa, Haie Vive, Cadjèhoun, Fidjrossè, Akpakpa',
    areasEn: 'Ganhi, Dantokpa, Haie Vive, Cadjèhoun, Fidjrossè, Akpakpa',
    etaFr: 'Express 2h – 4h (Livreur à domicile)',
    etaEn: 'Express 2–4 hrs (Doorstep courier)',
    price: 2000,
    active: true,
  },
  {
    id: 'zone-grand-cotonou',
    type: 'delivery',
    nameFr: 'Grand Cotonou & Environs',
    nameEn: 'Greater Cotonou & Suburbs',
    areasFr: 'Abomey-Calavi, Godomey, Cocotomey, Sèmè-Podji, Pahou',
    areasEn: 'Abomey-Calavi, Godomey, Cocotomey, Sèmè-Podji, Pahou',
    etaFr: 'Sous 24h (Coursier / Tricycle)',
    etaEn: 'Same day / 24h (Courier / Tricycle)',
    price: 3500,
    active: true,
  },
  {
    id: 'zone-benin',
    type: 'delivery',
    nameFr: 'Autres Villes du Bénin (Expédition)',
    nameEn: 'Other Cities in Benin (Shipping)',
    areasFr: 'Porto-Novo, Ouidah, Bohicon, Abomey, Parakou, Natitingou...',
    areasEn: 'Porto-Novo, Ouidah, Bohicon, Abomey, Parakou, Natitingou...',
    etaFr: '24h – 48h (Transport sécurisé / Colis)',
    etaEn: '24–48 hrs (Inter-city courier / Bus parcel)',
    price: 6000,
    active: true,
  },
];

const SEED_DATA = {
  storeInfo: {
    name: 'Éclat & Bâtiment Cotonou',
    taglineFr: 'Luminaires de Luxe & Matériaux de Construction Modernes',
    taglineEn: 'Luxury Decorative Lighting & Modern Construction Materials',
    address: 'Cotonou, Bénin',
    phone: '+229 01 96 41 14 76',
    whatsapp: '+229 96 41 14 76',
    hours: 'Lun - Sam: 08h30 - 19h00',
    paymentAccounts: {
      accountName: 'Éclat & Bâtiment Cotonou',
      mtnMomo: '+229 01 96 41 14 76',
      moovMoney: '+229 96 41 14 76',
      celtiisCash: '+229 01 96 41 14 76',
    },
  },
  products: [
    {
      id: 'prod-1',
      nameEn: '3-Tier Crystal & Gold Ring LED Chandelier',
      nameFr: 'Lustre LED 3 Anneaux Cristal & Or',
      category: 'lighting',
      subcategory: 'Chandeliers',
      price: 165000,
      unit: 'pièce',
      stock: 6,
      inStock: true,
      isNew: true,
      badge: 'Nouveau',
      image: '/images/chandelier-gold.jpg',
      descriptionEn: '3-tier brushed gold LED ring chandelier with crystal diffusers and remote control.',
      descriptionFr: 'Lustre LED 3 anneaux en or brossé avec cristal et télécommande (3 modes de lumière).',
      specs: '80cm + 60cm + 40cm • 96W LED • 220V',
    },
    {
      id: 'prod-2',
      nameEn: 'Trio Smoked-Glass & Brass Pendant Lights',
      nameFr: 'Suspension Trio Verre Fumé & Laiton',
      category: 'lighting',
      subcategory: 'Pendants',
      price: 78000,
      unit: 'set',
      stock: 9,
      inStock: true,
      isNew: true,
      badge: 'Nouveau',
      image: '/images/pendant-glass.jpg',
      descriptionEn: 'Set of 3 smoked-glass globe pendants with brushed brass sockets for dining or kitchen.',
      descriptionFr: 'Ensemble de 3 suspensions en verre fumé et laiton brossé pour salon ou salle à manger.',
      specs: '3 x E27 • Câble réglable 1.2m',
    },
    {
      id: 'prod-3',
      nameEn: 'Alabaster & Brass Wall Sconce',
      nameFr: 'Applique Murale Albâtre & Laiton',
      category: 'lighting',
      subcategory: 'Wall Lights',
      price: 34500,
      unit: 'pièce',
      stock: 18,
      inStock: true,
      isNew: true,
      badge: 'Nouveau',
      image: '/images/wall-sconce.jpg',
      descriptionEn: 'Alabaster stone wall sconce with warm 3000K LED light for hallways and bedrooms.',
      descriptionFr: 'Applique murale en albâtre avec lumière LED chaude 3000K pour couloirs et chambres.',
      specs: 'Hauteur 45cm • LED 12W',
    },
    {
      id: 'prod-4',
      nameEn: 'Matte-Black Outdoor Solar Garden Bollard',
      nameFr: 'Borne Solaire Extérieure Noir Mat',
      category: 'lighting',
      subcategory: 'Outdoor Solar',
      price: 24000,
      unit: 'pièce',
      stock: 25,
      inStock: true,
      isNew: true,
      badge: 'Nouveau',
      image: '/images/solar-garden-light.jpg',
      descriptionEn: 'Weatherproof IP65 aluminum solar pathway light. Automatic dusk-to-dawn.',
      descriptionFr: 'Borne solaire extérieure IP65 en aluminium noir mat. Allumage automatique le soir.',
      specs: 'IP65 • 60cm • Solaire',
    },
    {
      id: 'prod-5',
      nameEn: 'Calacatta Gold Porcelain Floor Tiles (60x120cm)',
      nameFr: 'Carreaux Porcelaine Effet Marbre (60x120cm)',
      category: 'materials',
      subcategory: 'Tiles & Flooring',
      price: 16500,
      unit: 'm²',
      stock: 140,
      inStock: true,
      isNew: true,
      badge: 'Nouveau',
      image: '/images/marble-tiles.jpg',
      descriptionEn: 'Glossy rectified porcelain marble-effect tiles with gold veining.',
      descriptionFr: 'Carrelage porcelaine rectifié effet marbre blanc et veines dorées.',
      specs: '60 x 120 cm • 1.44 m² / carton',
    },
    {
      id: 'prod-6',
      nameEn: 'Matte-Black & Gold Waterfall Basin Faucet',
      nameFr: 'Mitigeur Cascade Noir Mat & Or',
      category: 'materials',
      subcategory: 'Sanitary & Plumbing',
      price: 42000,
      unit: 'pièce',
      stock: 12,
      inStock: true,
      isNew: true,
      badge: 'Nouveau',
      image: '/images/faucet-matte.jpg',
      descriptionEn: 'Solid brass bathroom basin mixer with ceramic cartridge and waterfall spout.',
      descriptionFr: 'Robinet mitigeur en laiton finition noir mat et or avec cartouche céramique.',
      specs: 'Laiton massif • Eau chaude/froide',
    },
    {
      id: 'prod-7',
      nameEn: '3D Fluted Wood & Acoustic Decorative Wall Panels',
      nameFr: 'Panneaux Muraux 3D Bois Cannelé & LED',
      category: 'materials',
      subcategory: 'Wall Finishes',
      price: 19500,
      unit: 'panneau',
      stock: 45,
      inStock: true,
      isNew: true,
      badge: 'New Arrival',
      image: '/images/wall-panels.jpg',
      descriptionEn: 'Modern WPC/wood fluted decorative wall panels for TV backgrounds, living rooms, and reception walls. Quick adhesive or clip install.',
      descriptionFr: 'Panneaux muraux décoratifs en bois cannelé 3D pour mur TV, salon et réception. Pose rapide et propre.',
      specs: '280 x 16 cm • Moisture Resistant • Natural Oak',
    },
    {
      id: 'prod-8',
      nameEn: 'Brushed Brass Recessed LED Downlight (Pack of 6)',
      nameFr: 'Spots Encastrables LED Laiton (Lot de 6)',
      category: 'lighting',
      subcategory: 'Ceiling Spots',
      price: 27000,
      unit: 'pack',
      stock: 20,
      inStock: true,
      isNew: false,
      badge: 'Best Seller',
      image: '/images/hero-showroom.jpg',
      descriptionEn: 'Anti-glare 10W warm-white LED ceiling spotlights with luxury champagne-gold trim. Energy-saving driver included.',
      descriptionFr: 'Lot de 6 spots LED encastrables 10W anti-éblouissement avec contour or champagne. Transformateur inclus.',
      specs: '6 x 10W • 3000K Warm White • Cutout 75mm',
    },
    {
      id: 'toy-1',
      nameEn: 'Lovely Singing Doll (Gift Box)',
      nameFr: 'Poupée Chantante "Lovely Doll" (Coffret)',
      category: 'toys',
      subcategory: 'Poupées / Dolls',
      price: 14000,
      unit: 'pièce',
      stock: 10,
      inStock: true,
      isNew: true,
      badge: 'Nouveau',
      image: '/images/toys/toy-lovely-doll.jpg',
      descriptionEn: 'Singing girl doll in pink gift box with microphone. Ages 3+.',
      descriptionFr: 'Poupée chantante avec micro en coffret cadeau rose. Dès 3 ans.',
      specs: '3+ ans • Coffret cadeau',
    },
    {
      id: 'toy-2',
      nameEn: 'Kids Educational Learning Laptop (Pink)',
      nameFr: 'Ordinateur Éducatif Enfant (Rose)',
      category: 'toys',
      subcategory: 'Éducatif / Educational',
      price: 15000,
      unit: 'pièce',
      stock: 8,
      inStock: true,
      isNew: true,
      badge: 'Nouveau',
      image: '/images/toys/toy-kids-laptop.jpg',
      descriptionEn: 'Interactive kids learning laptop for letters, numbers, and music.',
      descriptionFr: 'Ordinateur éducatif interactif pour apprendre l’alphabet, les chiffres et la musique.',
      specs: 'Lettres & Chiffres • Piles AA',
    },
    {
      id: 'toy-3',
      nameEn: 'Police SUV & Ambulance Toy Set',
      nameFr: 'Duo Voiture Police & Ambulance',
      category: 'toys',
      subcategory: 'Véhicules / Vehicles',
      price: 6500,
      unit: 'set',
      stock: 14,
      inStock: true,
      isNew: true,
      badge: 'Nouveau',
      image: '/images/toys/toy-police-ambulance.jpg',
      descriptionEn: 'White & black Police SUV and white Ambulance toy vehicles.',
      descriptionFr: 'Ensemble voiture de police et ambulance pour enfants.',
      specs: 'Lot de 2 véhicules',
    },
    {
      id: 'toy-4',
      nameEn: 'Construction Trucks & Fire Engine Set',
      nameFr: 'Coffret Camions de Chantier & Pompiers',
      category: 'toys',
      subcategory: 'Véhicules / Vehicles',
      price: 12500,
      unit: 'set',
      stock: 9,
      inStock: true,
      isNew: true,
      badge: 'Nouveau',
      image: '/images/toys/toy-construction-trucks.jpg',
      descriptionEn: 'Dump truck, excavator digger, and red fire engine toy set.',
      descriptionFr: 'Camion-benne jaune, pelleteuse orange et camion de pompiers rouge.',
      specs: 'Lot de 3 camions',
    },
    {
      id: 'toy-5',
      nameEn: 'Boxed Sports & Racing Toy Cars',
      nameFr: 'Voitures de Course Sport en Boîte',
      category: 'toys',
      subcategory: 'Véhicules / Vehicles',
      price: 8500,
      unit: 'pièce',
      stock: 12,
      inStock: true,
      isNew: true,
      badge: 'Nouveau',
      image: '/images/toys/toy-sports-cars.jpg',
      descriptionEn: 'Die-cast / display boxed sports racing cars.',
      descriptionFr: 'Voitures de sport de collection en boîte vitrine.',
      specs: 'Boîte vitrine',
    },
    {
      id: 'toy-6',
      nameEn: 'Toy Airplane & Scooter Boy Set',
      nameFr: 'Avion Jouet & Figurine sur Scooter',
      category: 'toys',
      subcategory: 'Véhicules / Vehicles',
      price: 6500,
      unit: 'set',
      stock: 11,
      inStock: true,
      isNew: true,
      badge: 'Nouveau',
      image: '/images/toys/toy-airplane-scooter.jpg',
      descriptionEn: 'Green & white toy airplane paired with boy figure on yellow scooter.',
      descriptionFr: 'Avion jouet vert/blanc avec figurine garçon casqué sur scooter jaune.',
      specs: 'Avion + Scooter',
    },
    {
      id: 'toy-7',
      nameEn: 'Building Block & Shape-Sorter Activity House',
      nameFr: 'Maison Blocs de Construction & Trieur de Formes',
      category: 'toys',
      subcategory: 'Éducatif / Educational',
      price: 12500,
      unit: 'set',
      stock: 7,
      inStock: true,
      isNew: true,
      badge: 'Nouveau',
      image: '/images/toys/toy-building-house.jpg',
      descriptionEn: 'Colorful activity house playset with carry handle and shape blocks.',
      descriptionFr: 'Maison d’activités colorée avec poignée de transport et blocs à encastrer.',
      specs: 'Éveil & Construction',
    },
    {
      id: 'toy-8',
      nameEn: 'Kids Musical Toy Boombox Radio',
      nameFr: 'Radio Boombox Musicale Enfant',
      category: 'toys',
      subcategory: 'Musique / Music',
      price: 8500,
      unit: 'pièce',
      stock: 10,
      inStock: true,
      isNew: true,
      badge: 'Nouveau',
      image: '/images/toys/toy-boombox.jpg',
      descriptionEn: 'Bright green and yellow musical toy boombox with sound buttons.',
      descriptionFr: 'Radio musicale verte et jaune avec boutons sonores lumineux.',
      specs: 'Effets sonores',
    },
    {
      id: 'toy-9',
      nameEn: 'Alphabet & Picture Learning Board',
      nameFr: 'Tableau Éducatif Alphabet & Images',
      category: 'toys',
      subcategory: 'Éducatif / Educational',
      price: 5000,
      unit: 'pièce',
      stock: 15,
      inStock: true,
      isNew: true,
      badge: 'Nouveau',
      image: '/images/toys/toy-alphabet-board.jpg',
      descriptionEn: 'Framed alphabet and picture learning chart for early reading.',
      descriptionFr: 'Tableau d’apprentissage alphabet et mots illustrés pour enfants.',
      specs: 'A–Z Illustré',
    },
    {
      id: 'toy-10',
      nameEn: '3x3 Color Speed Puzzle Cubes (Pair)',
      nameFr: 'Cubes Magiques 3x3 (Lot de 2)',
      category: 'toys',
      subcategory: 'Puzzles / Games',
      price: 3500,
      unit: 'lot',
      stock: 20,
      inStock: true,
      isNew: true,
      badge: 'Nouveau',
      image: '/images/toys/toy-rubiks-cubes.jpg',
      descriptionEn: 'Classic 3x3 color puzzle cubes for kids and teens.',
      descriptionFr: 'Cubes casse-tête 3x3 classiques pour stimuler la logique.',
      specs: '3x3x3 • Lot de 2',
    },
    {
      id: 'toy-11',
      nameEn: 'Automatic Bubble Gun Blaster',
      nameFr: 'Pistolet à Bulles Automatique',
      category: 'toys',
      subcategory: 'Plein air / Outdoor',
      price: 8500,
      unit: 'pièce',
      stock: 12,
      inStock: true,
      isNew: true,
      badge: 'Nouveau',
      image: '/images/toys/toy-bubble-gun.jpg',
      descriptionEn: 'Blue & white bubble shooter blaster with bubble solution bottle.',
      descriptionFr: 'Pistolet à bulles bleu et blanc livré avec flacon de liquide à bulles.',
      specs: 'Avec flacon inclus',
    },
    {
      id: 'toy-12',
      nameEn: 'Toddler Stacking Cups Tower',
      nameFr: 'Cônes & Gobelets Empilables Bébé',
      category: 'toys',
      subcategory: 'Éveil / Toddler',
      price: 5000,
      unit: 'set',
      stock: 16,
      inStock: true,
      isNew: true,
      badge: 'Nouveau',
      image: '/images/toys/toy-stacking-cups.jpg',
      descriptionEn: 'Colorful red, yellow, green, and blue stacking cups for toddlers.',
      descriptionFr: 'Tour de gobelets empilables multicolores pour tout-petits.',
      specs: 'Dès 12 mois',
    },
    {
      id: 'toy-13',
      nameEn: 'Fruit-Shaped Baby Rattles & Balls Set',
      nameFr: 'Balles & Hochets Fruits Bébé',
      category: 'toys',
      subcategory: 'Éveil / Toddler',
      price: 5000,
      unit: 'set',
      stock: 15,
      inStock: true,
      isNew: true,
      badge: 'Nouveau',
      image: '/images/toys/toy-fruit-balls.jpg',
      descriptionEn: 'Bright plastic fruit rattles and textured baby sensory balls.',
      descriptionFr: 'Hochets en forme de fruits et balles sensorielles colorées.',
      specs: 'Set multi-pièces',
    },
    {
      id: 'toy-14',
      nameEn: 'Dolphin Toy, Squeaky Hammer & Hand Clapper',
      nameFr: 'Dauphin Jouet, Marteau Couineur & Main Claquante',
      category: 'toys',
      subcategory: 'Plein air / Fun',
      price: 3500,
      unit: 'lot',
      stock: 20,
      inStock: true,
      isNew: true,
      badge: 'Nouveau',
      image: '/images/toys/toy-dolphin-hammer.jpg',
      descriptionEn: 'Light-blue dolphin toy with squeaky hammer and party hand clapper.',
      descriptionFr: 'Dauphin bleu clair accompagné d’un marteau couineur et d’une main claquante.',
      specs: 'Lot de 3 jouets',
    },
    {
      id: 'other-1',
      nameEn: 'Kids Party & Costume Masks (Set of 3)',
      nameFr: 'Masques de Fête & Déguisement (Lot de 3)',
      category: 'other',
      subcategory: 'Fêtes / Party',
      price: 3500,
      unit: 'lot',
      stock: 25,
      inStock: true,
      isNew: true,
      badge: 'Nouveau',
      image: '/images/toys/toy-character-masks.jpg',
      descriptionEn: 'Superhero, princess, and Santa Claus party costume masks.',
      descriptionFr: 'Masques super-héros, princesse et Père Noël pour fêtes et anniversaires.',
      specs: 'Lot de 3 masques',
    },
    {
      id: 'other-2',
      nameEn: 'Pop-Pop Snappers & Kids Markers Party Pack',
      nameFr: 'Pack Fête Pop-Pop, Feutres & Mini Jouets',
      category: 'other',
      subcategory: 'Fêtes & Papeterie',
      price: 2500,
      unit: 'pack',
      stock: 30,
      inStock: true,
      isNew: true,
      badge: 'Nouveau',
      image: '/images/toys/toy-pop-novelty.jpg',
      descriptionEn: 'Yellow Pop-Pop party snappers paired with kids markers and mini novelty toys.',
      descriptionFr: 'Boîtes de pétards claque-doigts Pop-Pop avec pack de feutres colorés et mini jouets.',
      specs: 'Pack fête / école',
    },
  ],
  deliveryZones: DEFAULT_DELIVERY_ZONES,
  orders: [],
};

function readStore() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(STORE_PATH)) {
    fs.writeFileSync(STORE_PATH, JSON.stringify(SEED_DATA, null, 2), 'utf-8');
    return JSON.parse(JSON.stringify(SEED_DATA));
  }
  const raw = fs.readFileSync(STORE_PATH, 'utf-8');
  const parsed = JSON.parse(raw);
  let dirty = false;
  if (!Array.isArray(parsed.deliveryZones)) {
    parsed.deliveryZones = JSON.parse(JSON.stringify(DEFAULT_DELIVERY_ZONES));
    dirty = true;
  }
  if (!parsed.storeInfo?.paymentAccounts) {
    parsed.storeInfo = {
      ...(parsed.storeInfo || SEED_DATA.storeInfo),
      paymentAccounts: SEED_DATA.storeInfo.paymentAccounts,
    };
    dirty = true;
  }
  if (dirty) {
    fs.writeFileSync(STORE_PATH, JSON.stringify(parsed, null, 2), 'utf-8');
  }
  return parsed;
}

function writeStore(data) {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(STORE_PATH, JSON.stringify(data, null, 2), 'utf-8');
}

// Initialize store on boot
readStore();

app.get('/api/health', (req, res) => {
  res.json({ ok: true, service: 'cotonou-lumiere-decor' });
});

app.post('/api/admin/login', (req, res) => {
  const { password } = req.body || {};
  if (!password || password !== ADMIN_PASSWORD) {
    return res.status(401).json({ error: 'Mot de passe incorrect / Invalid password' });
  }
  const token = crypto.randomBytes(24).toString('hex');
  adminSessions.add(token);
  res.json({ token });
});

app.get('/api/admin/me', requireAdmin, (req, res) => {
  res.json({ ok: true });
});

app.post('/api/admin/logout', requireAdmin, (req, res) => {
  const token = req.headers['x-admin-token'];
  if (token) adminSessions.delete(token);
  res.json({ ok: true });
});

app.post('/api/upload', requireAdmin, upload.single('image'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No image file provided' });
  }
  res.status(201).json({ url: `/uploads/${req.file.filename}` });
});

app.get('/api/store', (req, res) => {
  const store = readStore();
  res.json(store.storeInfo);
});

app.patch('/api/store/payment', requireAdmin, (req, res) => {
  const store = readStore();
  const current = store.storeInfo.paymentAccounts || SEED_DATA.storeInfo.paymentAccounts;
  store.storeInfo.paymentAccounts = {
    ...current,
    ...(req.body || {}),
  };
  writeStore(store);
  res.json(store.storeInfo.paymentAccounts);
});

app.get('/api/logistics', (req, res) => {
  const store = readStore();
  res.json(store.deliveryZones || DEFAULT_DELIVERY_ZONES);
});

app.patch('/api/logistics/:id', requireAdmin, (req, res) => {
  const store = readStore();
  const idx = (store.deliveryZones || []).findIndex((z) => z.id === req.params.id);
  if (idx === -1) {
    return res.status(404).json({ error: 'Delivery zone not found' });
  }
  const updated = { ...store.deliveryZones[idx], ...req.body };
  if (req.body.price !== undefined) {
    updated.price = Math.max(0, Number(req.body.price) || 0);
  }
  store.deliveryZones[idx] = updated;
  writeStore(store);
  res.json(updated);
});

// Products endpoints
app.get('/api/products', (req, res) => {
  const store = readStore();
  let products = store.products;
  const { category, search, onlyNew } = req.query;

  if (category && category !== 'all') {
    products = products.filter((p) => p.category === category);
  }
  if (onlyNew === 'true') {
    products = products.filter((p) => p.isNew);
  }
  if (search && search.trim()) {
    const q = search.trim().toLowerCase();
    products = products.filter(
      (p) =>
        p.nameEn.toLowerCase().includes(q) ||
        p.nameFr.toLowerCase().includes(q) ||
        p.subcategory.toLowerCase().includes(q) ||
        p.descriptionEn.toLowerCase().includes(q) ||
        p.descriptionFr.toLowerCase().includes(q)
    );
  }
  res.json(products);
});

app.post('/api/products', requireAdmin, (req, res) => {
  const store = readStore();
  const {
    nameEn,
    nameFr,
    category,
    subcategory,
    price,
    unit,
    stock,
    image,
    descriptionEn,
    descriptionFr,
    specs,
    badge,
    isNew,
  } = req.body;

  if (!nameFr && !nameEn) {
    return res.status(400).json({ error: 'Product name is required' });
  }
  const numericPrice = Number(price);
  if (!numericPrice || numericPrice <= 0) {
    return res.status(400).json({ error: 'Valid price in FCFA is required' });
  }

  const allowedCategories = ['lighting', 'materials', 'toys', 'other'];
  const resolvedCategory = allowedCategories.includes(category) ? category : 'lighting';

  const newProduct = {
    id: `prod-${Date.now()}`,
    nameEn: nameEn || nameFr,
    nameFr: nameFr || nameEn,
    category: resolvedCategory,
    subcategory:
      subcategory ||
      (resolvedCategory === 'materials'
        ? 'Construction'
        : resolvedCategory === 'toys'
        ? 'Jouets'
        : resolvedCategory === 'other'
        ? 'Autres'
        : 'Lighting'),
    price: numericPrice,
    unit: unit || 'pièce',
    stock: Number(stock) >= 0 ? Number(stock) : 10,
    inStock: Number(stock) !== 0,
    isNew: isNew !== undefined ? Boolean(isNew) : true,
    badge: badge || 'New Arrival',
    image:
      image && image.trim()
        ? image.trim()
        : category === 'materials'
        ? '/images/marble-tiles.jpg'
        : '/images/chandelier-gold.jpg',
    descriptionEn: descriptionEn || descriptionFr || 'High quality modern showroom product.',
    descriptionFr: descriptionFr || descriptionEn || 'Produit moderne de haute qualité disponible en boutique.',
    specs: specs || 'Cotonou Showroom Stock',
  };

  store.products.unshift(newProduct);
  writeStore(store);
  res.status(201).json(newProduct);
});

app.patch('/api/products/:id', requireAdmin, (req, res) => {
  const store = readStore();
  const idx = store.products.findIndex((p) => p.id === req.params.id);
  if (idx === -1) {
    return res.status(404).json({ error: 'Product not found' });
  }
  const updated = { ...store.products[idx], ...req.body };
  if (req.body.price !== undefined) updated.price = Number(req.body.price);
  if (req.body.stock !== undefined) {
    updated.stock = Number(req.body.stock);
    if (updated.stock <= 0) updated.inStock = false;
  }
  store.products[idx] = updated;
  writeStore(store);
  res.json(updated);
});

app.delete('/api/products/:id', requireAdmin, (req, res) => {
  const store = readStore();
  const before = store.products.length;
  store.products = store.products.filter((p) => p.id !== req.params.id);
  if (store.products.length === before) {
    return res.status(404).json({ error: 'Product not found' });
  }
  writeStore(store);
  res.json({ deleted: true });
});

// Orders endpoints (Click & Collect)
app.get('/api/orders', requireAdmin, (req, res) => {
  const store = readStore();
  res.json(store.orders);
});

app.get('/api/orders/track/:query', (req, res) => {
  const store = readStore();
  const q = req.params.query.trim().toLowerCase();
  const matches = store.orders.filter(
    (o) =>
      o.code.toLowerCase() === q ||
      o.customerPhone.replace(/\s+/g, '').toLowerCase().includes(q.replace(/\s+/g, ''))
  );
  res.json(matches);
});

app.post('/api/orders', (req, res) => {
  const store = readStore();
  const {
    customerName,
    customerPhone,
    pickupTime,
    pickupArea,
    fulfillmentType,
    deliveryZoneId,
    deliveryAddress,
    paymentTiming,
    paymentMethod,
    paymentReference,
    notes,
    items,
  } = req.body;

  if (!customerName || !customerPhone || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Customer name, phone number, and at least one item are required.' });
  }

  let subtotal = 0;
  const resolvedItems = items.map((item) => {
    const prod = store.products.find((p) => p.id === item.productId);
    const qty = Math.max(1, Number(item.quantity) || 1);
    const unitPrice = prod ? prod.price : Number(item.price) || 0;
    subtotal += unitPrice * qty;
    return {
      productId: item.productId,
      name: prod ? prod.nameFr : item.name || 'Article',
      price: unitPrice,
      quantity: qty,
      unit: prod ? prod.unit : item.unit || 'pièce',
    };
  });

  const isDelivery = fulfillmentType === 'delivery';
  const zones = store.deliveryZones || DEFAULT_DELIVERY_ZONES;
  const matchedZone = isDelivery
    ? zones.find((z) => z.id === deliveryZoneId) || zones.find((z) => z.type === 'delivery')
    : zones.find((z) => z.type === 'pickup');

  const deliveryFee = isDelivery && matchedZone ? Number(matchedZone.price) || 0 : 0;
  const total = subtotal + deliveryFee;

  if (isDelivery && (!deliveryAddress || !deliveryAddress.trim())) {
    return res.status(400).json({ error: 'Delivery address / neighborhood is required for home delivery.' });
  }

  const resolvedPaymentTiming = isDelivery
    ? 'pay_now'
    : paymentTiming === 'pay_now'
    ? 'pay_now'
    : 'pay_on_pickup';

  if (resolvedPaymentTiming === 'pay_now' && (!paymentReference || !paymentReference.trim())) {
    return res.status(400).json({
      error:
        'Veuillez effectuer le paiement sur notre compte et entrer votre référence / numéro payeur avant de valider la commande.',
    });
  }

  const resolvedPaymentMethod =
    resolvedPaymentTiming === 'pay_on_pickup'
      ? 'cash_at_pickup'
      : ['mtn_momo', 'moov_money', 'celtiis_cash'].includes(paymentMethod)
      ? paymentMethod
      : 'mtn_momo';

  const nextNum = 1001 + store.orders.length;
  const newOrder = {
    id: `ord-${Date.now()}`,
    code: `CTN-${nextNum}`,
    customerName: customerName.trim(),
    customerPhone: customerPhone.trim(),
    fulfillmentType: isDelivery ? 'delivery' : 'pickup',
    deliveryZoneId: matchedZone ? matchedZone.id : 'zone-pickup',
    deliveryZoneName: matchedZone ? matchedZone.nameFr : 'Retrait en boutique',
    deliveryAddress: isDelivery ? deliveryAddress.trim() : store.storeInfo.address,
    pickupArea: isDelivery ? deliveryAddress.trim() : pickupArea || store.storeInfo.address,
    pickupTime: isDelivery
      ? matchedZone?.etaFr || 'Livraison sous 24h'
      : pickupTime || 'Dès que prêt (Aujourd’hui)',
    paymentTiming: resolvedPaymentTiming,
    paymentMethod: resolvedPaymentMethod,
    paymentReference: resolvedPaymentTiming === 'pay_now' ? paymentReference.trim() : '',
    paymentStatus:
      resolvedPaymentTiming === 'pay_now' ? 'paid_pending_verification' : 'unpaid_on_pickup',
    notes: notes ? notes.trim() : '',
    items: resolvedItems,
    subtotal,
    deliveryFee,
    total,
    status: 'pending',
    createdAt: new Date().toISOString(),
  };

  store.orders.unshift(newOrder);
  writeStore(store);
  res.status(201).json(newOrder);
});

app.patch('/api/orders/:id/status', requireAdmin, (req, res) => {
  const store = readStore();
  const { status } = req.body;
  const allowed = [
    'pending',
    'preparing',
    'ready',
    'out_for_delivery',
    'delivered',
    'picked_up',
    'cancelled',
  ];
  if (!allowed.includes(status)) {
    return res.status(400).json({ error: 'Invalid status' });
  }
  const idx = store.orders.findIndex((o) => o.id === req.params.id);
  if (idx === -1) {
    return res.status(404).json({ error: 'Order not found' });
  }
  store.orders[idx].status = status;
  store.orders[idx].updatedAt = new Date().toISOString();
  writeStore(store);
  res.json(store.orders[idx]);
});

app.patch('/api/orders/:id/payment', requireAdmin, (req, res) => {
  const store = readStore();
  const { paymentStatus } = req.body;
  const allowed = ['paid_pending_verification', 'verified', 'unpaid_on_pickup'];
  if (!allowed.includes(paymentStatus)) {
    return res.status(400).json({ error: 'Invalid payment status' });
  }
  const idx = store.orders.findIndex((o) => o.id === req.params.id);
  if (idx === -1) {
    return res.status(404).json({ error: 'Order not found' });
  }
  store.orders[idx].paymentStatus = paymentStatus;
  store.orders[idx].updatedAt = new Date().toISOString();
  writeStore(store);
  res.json(store.orders[idx]);
});

// Serve built frontend in production if dist exists
const distDir = path.join(__dirname, 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.use('/images', express.static(path.join(__dirname, 'public', 'images')));
  app.get(['/admin', '/admin/{*splat}'], (req, res) => {
    const adminHtml = path.join(distDir, 'admin.html');
    if (fs.existsSync(adminHtml)) {
      return res.sendFile(adminHtml);
    }
    return res.sendFile(path.join(distDir, 'index.html'));
  });
  app.get('/{*splat}', (req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`Cotonou Lumière & Décor API running on http://localhost:${PORT}`);
});
