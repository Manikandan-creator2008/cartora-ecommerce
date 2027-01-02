// STRICTLY ISOLATED in-memory sandbox data for "Explore as Admin".
// Preserves the exact 6 approved Cartora categories and 24 approved demo products.
// Contains zero real customer data, zero real credentials, and never touches live API routes.

export const DEMO_ADMIN_PROFILE = {
  id: 'demo-admin-01',
  name: 'Demo Evaluator',
  email: 'evaluator@demo.cartora.test',
  role: 'Admin',
  status: 'Active',
  createdAt: '2026-12-01T09:00:00Z',
  isDemoAccount: true,
};

export const DEMO_STORE_SETTINGS = {
  storeName: 'Cartora',
  tagline: 'Everyday Shopping, Simplified.',
  currency: 'INR (₹)',
  extraCharges: '₹0 (No shipping, tax, convenience, or coupon charges)',
  lowStockThreshold: 5,
  maxProductImages: 4,
  maxImageSizeMb: 5,
  allowedImageTypes: 'JPEG, PNG, WebP',
  paymentModes: 'COD, Simulated UPI, Simulated Card (Demo Only)',
  supportEmail: 'support@demo.cartora.test',
};

const SEED_CATEGORIES = [
  {
    id: 'demo-cat-1',
    name: 'Dairy & Groceries',
    description: 'Fresh everyday milk, butter, grains, and kitchen pantry essentials.',
    isActive: true,
    createdAt: '2026-11-10T08:00:00Z',
  },
  {
    id: 'demo-cat-2',
    name: 'Fruits',
    description: 'Handpicked orchard apples, bananas, oranges, and seasonal grapes.',
    isActive: true,
    createdAt: '2026-11-10T08:05:00Z',
  },
  {
    id: 'demo-cat-3',
    name: 'Beverages',
    description: 'Refreshing fruit drinks, sparkling citrus, filter coffee, and leaf tea.',
    isActive: true,
    createdAt: '2026-11-10T08:10:00Z',
  },
  {
    id: 'demo-cat-4',
    name: 'Clothing',
    description: 'Everyday breathable cotton tees, crisp shirts, chinos, and hoodies.',
    isActive: true,
    createdAt: '2026-11-10T08:15:00Z',
  },
  {
    id: 'demo-cat-5',
    name: 'Footwear',
    description: 'Minimalist canvas sneakers, running shoes, slides, and slip-on loafers.',
    isActive: true,
    createdAt: '2026-11-10T08:20:00Z',
  },
  {
    id: 'demo-cat-6',
    name: 'Books',
    description: 'Practical guides, hardcover notebooks, and curated everyday reading.',
    isActive: true,
    createdAt: '2026-11-10T08:25:00Z',
  },
];

const SEED_PRODUCTS_RAW = [
  // 1. Dairy & Groceries (4)
  {
    name: 'FreshMilk Co. Full Cream Milk',
    brand: 'FreshMilk Co.',
    categoryId: 'demo-cat-1',
    unit: '1 L',
    price: 68,
    stock: 40,
    description: 'Rich full cream milk bottled fresh for morning tea, coffee, cereal, and daily home cooking.',
    imageUrl: '/src/assets/images/prod_dairy_groceries_1798727526199.jpg',
    illustrationKey: 'milk',
  },
  {
    name: 'FreshMilk Co. Unsalted Butter',
    brand: 'FreshMilk Co.',
    categoryId: 'demo-cat-1',
    unit: '200 g',
    price: 115,
    stock: 22,
    description: 'Smooth cultured unsalted butter suited for baking, warm toast, and gentle sautéing.',
    imageUrl: '/src/assets/images/prod_unsalted_butter_1798894193373.jpg',
    illustrationKey: 'butter',
  },
  {
    name: 'GrainHarvest Whole Wheat Flour',
    brand: 'GrainHarvest',
    categoryId: 'demo-cat-1',
    unit: '2 kg',
    price: 135,
    stock: 30,
    description: 'Stone-ground whole wheat flour packed in a clean pantry pouch for soft everyday rotis.',
    imageUrl: '/src/assets/images/prod_wheat_flour_1798894193907.jpg',
    illustrationKey: 'flour',
  },
  {
    name: 'PantryPure Aged Basmati Rice',
    brand: 'PantryPure',
    categoryId: 'demo-cat-1',
    unit: '1 kg',
    price: 165,
    stock: 4,
    description: 'Long-grain aromatic basmati rice selected for fluffy steamed rice and weekend biryanis.',
    imageUrl: '/src/assets/images/prod_basmati_rice_1798894194007.jpg',
    illustrationKey: 'rice',
  },

  // 2. Fruits (4)
  {
    name: 'OrchardFresh Crisp Red Apples',
    brand: 'OrchardFresh',
    categoryId: 'demo-cat-2',
    unit: '1 kg',
    price: 180,
    stock: 25,
    description: 'Naturally sweet, crisp red apples carefully sorted for snacking, salads, and lunchboxes.',
    imageUrl: '/src/assets/images/prod_fruits_fresh_1798727525264.jpg',
    illustrationKey: 'apples',
  },
  {
    name: 'OrchardFresh Cavendish Bananas',
    brand: 'OrchardFresh',
    categoryId: 'demo-cat-2',
    unit: '6 pcs',
    price: 55,
    stock: 35,
    description: 'Evenly ripened yellow bananas ideal for breakfast bowls, smoothies, and quick energy.',
    imageUrl: '/src/assets/images/prod_fresh_bananas_1798894194785.jpg',
    illustrationKey: 'bananas',
  },
  {
    name: 'GreenValley Sweet Oranges',
    brand: 'GreenValley Farm',
    categoryId: 'demo-cat-2',
    unit: '1 kg',
    price: 120,
    stock: 5,
    description: 'Juicy citrus oranges packed with bright flavor for fresh squeezing or whole peeling.',
    imageUrl: '/src/assets/images/prod_sweet_oranges_1798894193585.jpg',
    illustrationKey: 'oranges',
  },
  {
    name: 'GreenValley Seedless Green Grapes',
    brand: 'GreenValley Farm',
    categoryId: 'demo-cat-2',
    unit: '500 g',
    price: 95,
    stock: 0,
    description: 'Crisp seedless green grapes rinsed and packed in a ventilated produce tray.',
    imageUrl: '/src/assets/images/prod_green_grapes_1798894193976.jpg',
    illustrationKey: 'grapes',
  },

  // 3. Beverages (4)
  {
    name: 'PureSip Golden Mango Drink',
    brand: 'PureSip',
    categoryId: 'demo-cat-3',
    unit: '1 L',
    price: 110,
    stock: 28,
    description: 'Smooth Alphonso-style mango fruit drink bottled chilled for refreshing afternoon pours.',
    imageUrl: '/src/assets/images/prod_beverages_juice_1798727525211.jpg',
    illustrationKey: 'mango',
  },
  {
    name: 'CitrusLeaf Sparkling Lemonade',
    brand: 'CitrusLeaf',
    categoryId: 'demo-cat-3',
    unit: '500 ml',
    price: 45,
    stock: 45,
    description: 'Lightly carbonated lemon cooler with crisp citrus zest served best straight over ice.',
    imageUrl: '/src/assets/images/prod_sparkling_lemonade_1798894217073.jpg',
    illustrationKey: 'lemonade',
  },
  {
    name: 'MorningBrew Filter Coffee Powder',
    brand: 'MorningBrew',
    categoryId: 'demo-cat-3',
    unit: '250 g',
    price: 195,
    stock: 18,
    description: 'Medium-dark roasted filter coffee blend crafted for aromatic South Indian decoction.',
    imageUrl: '/src/assets/images/prod_filter_coffee_1798894216715.jpg',
    illustrationKey: 'coffee',
  },
  {
    name: 'MorningBrew Assam Leaf Tea',
    brand: 'MorningBrew',
    categoryId: 'demo-cat-3',
    unit: '500 g',
    price: 220,
    stock: 3,
    description: 'Full-bodied Assam loose leaf tea sealed fresh for a brisk, malty morning cup.',
    imageUrl: '/src/assets/images/prod_assam_tea_1798894217422.jpg',
    illustrationKey: 'tea',
  },

  // 4. Clothing (4)
  {
    name: 'LoomWear Cotton Crew T-Shirt',
    brand: 'LoomWear',
    categoryId: 'demo-cat-4',
    unit: '1 piece',
    price: 449,
    stock: 32,
    description: 'Everyday combed cotton crew-neck t-shirt with a relaxed silhouette and soft ribbed collar.',
    imageUrl: '/src/assets/images/prod_clothing_shirt_1798727525407.jpg',
    illustrationKey: 'tshirt',
  },
  {
    name: 'CottonCraft Everyday Button Shirt',
    brand: 'CottonCraft',
    categoryId: 'demo-cat-4',
    unit: '1 piece',
    price: 899,
    stock: 16,
    description: 'Crisp oxford-weave casual shirt designed for comfortable layering from desk to weekend.',
    imageUrl: '/src/assets/images/prod_button_shirt_1798894218739.jpg',
    illustrationKey: 'shirt',
  },
  {
    name: 'UrbanThread Slim Chino Trousers',
    brand: 'UrbanThread',
    categoryId: 'demo-cat-4',
    unit: '1 piece',
    price: 1199,
    stock: 12,
    description: 'Mid-rise stretch cotton chinos tailored cleanly for balanced all-day movement.',
    imageUrl: '/src/assets/images/prod_chino_trousers_1798894218498.jpg',
    illustrationKey: 'chinos',
  },
  {
    name: 'LoomWear Brushed Fleece Hoodie',
    brand: 'LoomWear',
    categoryId: 'demo-cat-4',
    unit: '1 piece',
    price: 1299,
    stock: 0,
    description: 'Lightweight pullover hoodie in brushed cotton fleece with a clean pocket-front finish.',
    imageUrl: '/src/assets/images/prod_fleece_hoodie_1798894218789.jpg',
    illustrationKey: 'hoodie',
  },

  // 5. Footwear (4)
  {
    name: 'StrideLine Everyday Canvas Sneakers',
    brand: 'StrideLine',
    categoryId: 'demo-cat-5',
    unit: '1 pair',
    price: 899,
    stock: 20,
    description: 'Low-top cotton canvas sneakers built on a flexible flat rubber sole for daily walking.',
    imageUrl: '/src/assets/images/prod_footwear_sneakers_1798727527484.jpg',
    illustrationKey: 'sneakers',
  },
  {
    name: 'WalkEase Cushioned Running Shoes',
    brand: 'WalkEase',
    categoryId: 'demo-cat-5',
    unit: '1 pair',
    price: 1699,
    stock: 14,
    description: 'Breathable knit trainers with lightweight foam cushioning suited for jogs and long commutes.',
    imageUrl: '/src/assets/images/prod_running_shoes_1798894261383.jpg',
    illustrationKey: 'running',
  },
  {
    name: 'WalkEase Comfort Slide Sandals',
    brand: 'WalkEase',
    categoryId: 'demo-cat-5',
    unit: '1 pair',
    price: 499,
    stock: 30,
    description: 'Contoured slip-on slide sandals offering quick everyday comfort indoors and outdoors.',
    imageUrl: '/src/assets/images/prod_slide_sandals_1798894262386.jpg',
    illustrationKey: 'slides',
  },
  {
    name: 'StrideLine Classic Slip-On Loafers',
    brand: 'StrideLine',
    categoryId: 'demo-cat-5',
    unit: '1 pair',
    price: 1499,
    stock: 4,
    description: 'Minimalist structured loafers with a soft lining designed for smart-casual dressing.',
    imageUrl: '/src/assets/images/prod_slipon_loafers_1798894262648.jpg',
    illustrationKey: 'loafers',
  },

  // 6. Books (4)
  {
    name: 'PageCraft Web Basics Handbook',
    brand: 'PageCraft Press',
    categoryId: 'demo-cat-6',
    unit: 'Paperback',
    price: 399,
    stock: 26,
    description: 'Beginner-friendly reference covering modern layouts, accessible markup, and clean frontend patterns.',
    imageUrl: '/src/assets/images/prod_web_handbook_1798894262814.jpg',
    illustrationKey: 'book_web',
  },
  {
    name: 'PageCraft Ruled Hardcover Notebook',
    brand: 'PageCraft Press',
    categoryId: 'demo-cat-6',
    unit: '200 pages',
    price: 249,
    stock: 40,
    description: 'Lay-flat clothbound ruled notebook with smooth ivory pages for planning and study notes.',
    imageUrl: '/src/assets/images/prod_ruled_notebook_1798894262571.jpg',
    illustrationKey: 'notebook',
  },
  {
    name: 'BrightLeaf Everyday Focus Guide',
    brand: 'BrightLeaf Books',
    categoryId: 'demo-cat-6',
    unit: 'Paperback',
    price: 349,
    stock: 18,
    description: 'Practical chapters on building calm routines, clear task habits, and sustainable deep work.',
    imageUrl: '/src/assets/images/prod_focus_guide_1798894263159.jpg',
    illustrationKey: 'book_focus',
  },
  {
    name: 'BrightLeaf Kitchen Recipe Journal',
    brand: 'BrightLeaf Books',
    categoryId: 'demo-cat-6',
    unit: 'Hardcover',
    price: 599,
    stock: 5,
    description: 'Guided kitchen journal with structured pages to archive family recipes and seasonal notes.',
    imageUrl: '/src/assets/images/prod_recipe_journal_1798894263244.jpg',
    illustrationKey: 'journal',
  },
];

const SEED_CUSTOMERS = [
  {
    id: 'demo-cust-1',
    name: 'Aarav Mehta',
    email: 'aarav.mehta@demo.cartora.test',
    status: 'Active',
    createdAt: '2026-11-18T10:15:00Z',
    isDemoRecord: true,
  },
  {
    id: 'demo-cust-2',
    name: 'Ananya Nair',
    email: 'ananya.nair@demo.cartora.test',
    status: 'Active',
    createdAt: '2026-11-24T14:40:00Z',
    isDemoRecord: true,
  },
  {
    id: 'demo-cust-3',
    name: 'Rohan Kulkarni',
    email: 'rohan.kulkarni@demo.cartora.test',
    status: 'Active',
    createdAt: '2026-12-03T09:20:00Z',
    isDemoRecord: true,
  },
  {
    id: 'demo-cust-4',
    name: 'Priya Deshmukh',
    email: 'priya.deshmukh@demo.cartora.test',
    status: 'Active',
    createdAt: '2026-12-12T17:05:00Z',
    isDemoRecord: true,
  },
  {
    id: 'demo-cust-5',
    name: 'Kabir Verma',
    email: 'kabir.verma@demo.cartora.test',
    status: 'Active',
    createdAt: '2026-12-20T11:30:00Z',
    isDemoRecord: true,
  },
];

function buildItem(product, quantity) {
  const lineTotal = Number((product.price * quantity).toFixed(2));
  return {
    productId: product.id,
    name: product.name,
    brand: product.brand,
    unit: product.unit,
    imageUrl: product.primaryImage || '',
    illustrationKey: product.illustrationKey || 'book_web',
    unitPrice: product.price,
    quantity,
    lineTotal,
  };
}

function buildOrder({
  id,
  orderNumber,
  customer,
  items,
  deliveryAddress,
  status,
  payment,
  createdAt,
  statusHistory,
  cancelledBy = '',
  stockRestored = false,
}) {
  const subtotal = Number(items.reduce((sum, item) => sum + item.lineTotal, 0).toFixed(2));
  return {
    id,
    orderNumber,
    userId: customer.id,
    customer: {
      id: customer.id,
      name: customer.name,
      email: customer.email,
      status: customer.status,
    },
    items,
    deliveryAddress,
    subtotal,
    payableTotal: subtotal, // Cartora rule: zero extra charges
    status,
    statusHistory,
    payment,
    stockDeducted: payment.status !== 'Failed',
    stockRestored,
    cancelledBy,
    createdAt,
    updatedAt: statusHistory[statusHistory.length - 1]?.at || createdAt,
    isDemoRecord: true,
  };
}

export function createInitialDemoState() {
  const categories = SEED_CATEGORIES.map((c) => ({ ...c }));
  const catMap = new Map(categories.map((c) => [c.id, c]));

  const products = SEED_PRODUCTS_RAW.map((p, idx) => {
    const cat = catMap.get(p.categoryId);
    const images = p.imageUrl ? [{ url: p.imageUrl, alt: p.name }] : [];
    return {
      id: `demo-prod-${String(idx + 1).padStart(2, '0')}`,
      name: p.name,
      brand: p.brand,
      category: { id: cat.id, name: cat.name, isActive: cat.isActive },
      description: p.description,
      unit: p.unit,
      price: p.price,
      stock: p.stock,
      images,
      primaryImage: p.imageUrl || '',
      illustrationKey: p.illustrationKey,
      isActive: true,
      createdAt: new Date(Date.UTC(2026, 10, 12 + idx)).toISOString(),
    };
  });

  const prodByIdx = (i) => products[i];
  const customers = SEED_CUSTOMERS.map((c) => ({ ...c }));
  const [c1, c2, c3, c4, c5] = customers;

  const orders = [
    buildOrder({
      id: 'demo-ord-1046',
      orderNumber: 'CRT-DEMO-1046',
      customer: c1,
      items: [buildItem(prodByIdx(0), 2), buildItem(prodByIdx(4), 1), buildItem(prodByIdx(8), 2)],
      deliveryAddress: {
        recipientName: 'Aarav Mehta',
        mobile: '9876543210',
        line1: '14 Lotus Residency, Indiranagar',
        line2: 'Near 100 Feet Road',
        city: 'Bengaluru',
        state: 'Karnataka',
        pinCode: '560038',
        label: 'Home',
      },
      status: 'Shipped',
      payment: {
        method: 'Simulated UPI',
        status: 'Paid',
        referenceId: 'SIM-UPI-842190',
        attempts: 1,
        lastFailureReason: '',
        paidAt: '2026-12-29T10:21:00Z',
        refundedAt: null,
      },
      createdAt: '2026-12-29T10:20:00Z',
      statusHistory: [
        { status: 'Pending', note: 'Demo order placed via Simulated UPI.', at: '2026-12-29T10:20:00Z' },
        { status: 'Confirmed', note: 'Simulated payment confirmed.', at: '2026-12-29T10:21:00Z' },
        { status: 'Processing', note: 'Items verified for demo dispatch.', at: '2026-12-29T12:15:00Z' },
        { status: 'Packed', note: 'Packed at Cartora demo hub.', at: '2026-12-29T16:40:00Z' },
        { status: 'Shipped', note: 'Dispatched with simulated tracking.', at: '2026-12-30T08:30:00Z' },
      ],
    }),
    buildOrder({
      id: 'demo-ord-1045',
      orderNumber: 'CRT-DEMO-1045',
      customer: c2,
      items: [buildItem(prodByIdx(12), 1), buildItem(prodByIdx(21), 2)],
      deliveryAddress: {
        recipientName: 'Ananya Nair',
        mobile: '9820011223',
        line1: '402 Sea Breeze Apartments',
        line2: 'Bandra West',
        city: 'Mumbai',
        state: 'Maharashtra',
        pinCode: '400050',
        label: 'Home',
      },
      status: 'Confirmed',
      payment: {
        method: 'COD',
        status: 'Pending',
        referenceId: 'COD-DEMO-1045',
        attempts: 1,
        lastFailureReason: '',
        paidAt: null,
        refundedAt: null,
      },
      createdAt: '2026-12-28T16:45:00Z',
      statusHistory: [
        { status: 'Pending', note: 'Demo order placed with Cash on Delivery.', at: '2026-12-28T16:45:00Z' },
        { status: 'Confirmed', note: 'Confirmed by demo admin.', at: '2026-12-28T18:00:00Z' },
      ],
    }),
    buildOrder({
      id: 'demo-ord-1044',
      orderNumber: 'CRT-DEMO-1044',
      customer: c3,
      items: [buildItem(prodByIdx(17), 1)],
      deliveryAddress: {
        recipientName: 'Rohan Kulkarni',
        mobile: '9765432109',
        line1: '88 Green Park Enclave',
        line2: 'Baner Road',
        city: 'Pune',
        state: 'Maharashtra',
        pinCode: '411045',
        label: 'Work',
      },
      status: 'Delivered',
      payment: {
        method: 'Simulated Card',
        status: 'Paid',
        referenceId: 'SIM-CRD-551284',
        attempts: 1,
        lastFailureReason: '',
        paidAt: '2026-12-24T09:11:00Z',
        refundedAt: null,
      },
      createdAt: '2026-12-24T09:10:00Z',
      statusHistory: [
        { status: 'Pending', note: 'Demo order placed via Simulated Card.', at: '2026-12-24T09:10:00Z' },
        { status: 'Confirmed', note: 'Simulated card payment authorized.', at: '2026-12-24T09:11:00Z' },
        { status: 'Processing', note: 'Picked from demo stock.', at: '2026-12-24T13:00:00Z' },
        { status: 'Packed', note: 'Sealed for courier simulation.', at: '2026-12-25T09:00:00Z' },
        { status: 'Shipped', note: 'In transit (simulated).', at: '2026-12-25T17:30:00Z' },
        { status: 'Out for Delivery', note: 'Assigned to local demo delivery.', at: '2026-12-26T08:15:00Z' },
        { status: 'Delivered', note: 'Delivered (simulated demo record).', at: '2026-12-26T15:20:00Z' },
      ],
    }),
    buildOrder({
      id: 'demo-ord-1043',
      orderNumber: 'CRT-DEMO-1043',
      customer: c4,
      items: [buildItem(prodByIdx(13), 1), buildItem(prodByIdx(18), 1)],
      deliveryAddress: {
        recipientName: 'Priya Deshmukh',
        mobile: '9890044556',
        line1: '22 Parkview Terrace',
        line2: 'Koregaon Park',
        city: 'Pune',
        state: 'Maharashtra',
        pinCode: '411001',
        label: 'Home',
      },
      status: 'Pending',
      payment: {
        method: 'Simulated UPI',
        status: 'Failed',
        referenceId: 'SIM-UPI-FAIL-2091',
        attempts: 2,
        lastFailureReason: 'Simulated bank timeout — customer may retry payment on this same order.',
        paidAt: null,
        refundedAt: null,
      },
      createdAt: '2026-12-28T11:05:00Z',
      statusHistory: [
        { status: 'Pending', note: 'Order created. Simulated UPI payment failed (no stock deducted).', at: '2026-12-28T11:05:00Z' },
      ],
    }),
    buildOrder({
      id: 'demo-ord-1042',
      orderNumber: 'CRT-DEMO-1042',
      customer: c5,
      items: [buildItem(prodByIdx(10), 2), buildItem(prodByIdx(1), 1)],
      deliveryAddress: {
        recipientName: 'Kabir Verma',
        mobile: '9811122334',
        line1: '7B Maple Heights',
        line2: 'Vasant Kunj',
        city: 'New Delhi',
        state: 'Delhi',
        pinCode: '110070',
        label: 'Home',
      },
      status: 'Cancelled',
      cancelledBy: 'Customer',
      stockRestored: true,
      payment: {
        method: 'Simulated UPI',
        status: 'Refunded',
        referenceId: 'SIM-UPI-774123',
        attempts: 1,
        lastFailureReason: '',
        paidAt: '2026-12-23T14:06:00Z',
        refundedAt: '2026-12-24T10:15:00Z',
      },
      createdAt: '2026-12-23T14:05:00Z',
      statusHistory: [
        { status: 'Pending', note: 'Demo order placed via Simulated UPI.', at: '2026-12-23T14:05:00Z' },
        { status: 'Confirmed', note: 'Simulated payment confirmed.', at: '2026-12-23T14:06:00Z' },
        { status: 'Cancelled', note: 'Cancelled by customer. Stock restored once and simulated refund marked.', at: '2026-12-24T10:15:00Z' },
      ],
    }),
    buildOrder({
      id: 'demo-ord-1041',
      orderNumber: 'CRT-DEMO-1041',
      customer: c1,
      items: [buildItem(prodByIdx(20), 1), buildItem(prodByIdx(22), 1)],
      deliveryAddress: {
        recipientName: 'Aarav Mehta',
        mobile: '9876543210',
        line1: '14 Lotus Residency, Indiranagar',
        line2: 'Near 100 Feet Road',
        city: 'Bengaluru',
        state: 'Karnataka',
        pinCode: '560038',
        label: 'Home',
      },
      status: 'Packed',
      payment: {
        method: 'Simulated Card',
        status: 'Paid',
        referenceId: 'SIM-CRD-998120',
        attempts: 1,
        lastFailureReason: '',
        paidAt: '2026-12-27T15:30:00Z',
        refundedAt: null,
      },
      createdAt: '2026-12-27T15:29:00Z',
      statusHistory: [
        { status: 'Pending', note: 'Demo order placed via Simulated Card.', at: '2026-12-27T15:29:00Z' },
        { status: 'Confirmed', note: 'Simulated card payment succeeded.', at: '2026-12-27T15:30:00Z' },
        { status: 'Processing', note: 'Prepared for packing.', at: '2026-12-27T18:00:00Z' },
        { status: 'Packed', note: 'Awaiting simulated courier pickup.', at: '2026-12-28T09:10:00Z' },
      ],
    }),
    buildOrder({
      id: 'demo-ord-1040',
      orderNumber: 'CRT-DEMO-1040',
      customer: c2,
      items: [buildItem(prodByIdx(2), 1), buildItem(prodByIdx(5), 2), buildItem(prodByIdx(9), 3)],
      deliveryAddress: {
        recipientName: 'Ananya Nair',
        mobile: '9820011223',
        line1: '402 Sea Breeze Apartments',
        line2: 'Bandra West',
        city: 'Mumbai',
        state: 'Maharashtra',
        pinCode: '400050',
        label: 'Home',
      },
      status: 'Processing',
      payment: {
        method: 'Simulated UPI',
        status: 'Paid',
        referenceId: 'SIM-UPI-663412',
        attempts: 1,
        lastFailureReason: '',
        paidAt: '2026-12-29T07:45:00Z',
        refundedAt: null,
      },
      createdAt: '2026-12-29T07:44:00Z',
      statusHistory: [
        { status: 'Pending', note: 'Demo order placed via Simulated UPI.', at: '2026-12-29T07:44:00Z' },
        { status: 'Confirmed', note: 'Simulated payment confirmed.', at: '2026-12-29T07:45:00Z' },
        { status: 'Processing', note: 'Order is being picked.', at: '2026-12-29T11:20:00Z' },
      ],
    }),
    buildOrder({
      id: 'demo-ord-1039',
      orderNumber: 'CRT-DEMO-1039',
      customer: c3,
      items: [buildItem(prodByIdx(14), 1), buildItem(prodByIdx(23), 1)],
      deliveryAddress: {
        recipientName: 'Rohan Kulkarni',
        mobile: '9765432109',
        line1: '88 Green Park Enclave',
        line2: 'Baner Road',
        city: 'Pune',
        state: 'Maharashtra',
        pinCode: '411045',
        label: 'Work',
      },
      status: 'Out for Delivery',
      payment: {
        method: 'COD',
        status: 'Pending',
        referenceId: 'COD-DEMO-1039',
        attempts: 1,
        lastFailureReason: '',
        paidAt: null,
        refundedAt: null,
      },
      createdAt: '2026-12-26T13:10:00Z',
      statusHistory: [
        { status: 'Pending', note: 'Demo COD order placed.', at: '2026-12-26T13:10:00Z' },
        { status: 'Confirmed', note: 'Confirmed by demo admin.', at: '2026-12-26T14:00:00Z' },
        { status: 'Processing', note: 'Items assembled.', at: '2026-12-27T09:00:00Z' },
        { status: 'Packed', note: 'Packed securely.', at: '2026-12-27T15:00:00Z' },
        { status: 'Shipped', note: 'Dispatched (simulated).', at: '2026-12-28T08:00:00Z' },
        { status: 'Out for Delivery', note: 'Out for simulated COD delivery.', at: '2026-12-30T07:50:00Z' },
      ],
    }),
  ];

  return {
    categories,
    products,
    customers,
    orders,
    adminProfile: { ...DEMO_ADMIN_PROFILE },
    settings: { ...DEMO_STORE_SETTINGS },
  };
}

export function createEmptyDemoState() {
  return {
    categories: [],
    products: [],
    customers: [],
    orders: [],
    adminProfile: { ...DEMO_ADMIN_PROFILE },
    settings: { ...DEMO_STORE_SETTINGS },
  };
}

export function computeAdminStats(categories, products, customers, orders) {
  const activeProducts = products.filter((p) => p.isActive !== false);
  const archivedProducts = products.filter((p) => p.isActive === false);
  const activeCategories = categories.filter((c) => c.isActive !== false);
  const archivedCategories = categories.filter((c) => c.isActive === false);

  const lowStockCount = activeProducts.filter((p) => p.stock >= 1 && p.stock <= 5).length;
  const outOfStockCount = activeProducts.filter((p) => p.stock === 0).length;

  const paidOrders = orders.filter((o) => o.payment?.status === 'Paid');
  const pendingPayments = orders.filter((o) => o.payment?.status === 'Pending');
  const failedPayments = orders.filter((o) => o.payment?.status === 'Failed');
  const refundedPayments = orders.filter((o) => o.payment?.status === 'Refunded');

  const statusBreakdown = {};
  for (const o of orders) {
    statusBreakdown[o.status] = (statusBreakdown[o.status] || 0) + 1;
  }

  const methodBreakdown = ['COD', 'Simulated UPI', 'Simulated Card'].map((method) => {
    const matched = orders.filter((o) => o.payment?.method === method);
    return {
      method,
      count: matched.length,
      amount: Number(matched.reduce((sum, o) => sum + (Number(o.payableTotal) || 0), 0).toFixed(2)),
    };
  });

  return {
    totalProducts: products.length,
    activeProducts: activeProducts.length,
    archivedProducts: archivedProducts.length,
    lowStockCount,
    outOfStockCount,
    totalCategories: activeCategories.length,
    allCategories: categories.length,
    archivedCategories: archivedCategories.length,
    totalCustomers: customers.length,
    totalOrders: orders.length,
    pendingOrders: orders.filter((o) => o.status === 'Pending').length,
    deliveredOrders: orders.filter((o) => o.status === 'Delivered').length,
    cancelledOrders: orders.filter((o) => o.status === 'Cancelled').length,
    simulatedPaidOrderValue: Number(paidOrders.reduce((sum, o) => sum + (Number(o.payableTotal) || 0), 0).toFixed(2)),
    paidOrdersCount: paidOrders.length,
    pendingPaymentsCount: pendingPayments.length,
    failedPaymentsCount: failedPayments.length,
    refundedPaymentsCount: refundedPayments.length,
    refundedAmount: Number(refundedPayments.reduce((sum, o) => sum + (Number(o.payableTotal) || 0), 0).toFixed(2)),
    statusBreakdown,
    paymentMethodBreakdown: methodBreakdown,
  };
}

export function derivePaymentsFromOrders(orders) {
  return orders.map((o) => ({
    id: `pay-${o.id}`,
    orderId: o.id,
    orderNumber: o.orderNumber,
    customer: o.customer || { name: o.deliveryAddress?.recipientName || 'Customer', email: '' },
    amount: Number(o.payableTotal) || 0,
    method: o.payment?.method || 'COD',
    status: o.payment?.status || 'Pending',
    referenceId: o.payment?.referenceId || `${o.payment?.method === 'COD' ? 'COD' : 'SIM'}-${o.orderNumber}`,
    attempts: o.payment?.attempts || 1,
    lastFailureReason: o.payment?.lastFailureReason || '',
    paidAt: o.payment?.paidAt || null,
    refundedAt: o.payment?.refundedAt || null,
    orderStatus: o.status,
    createdAt: o.createdAt,
    order: o,
  }));
}

export function enrichCategoriesWithCounts(categories, products) {
  return categories.map((cat) => {
    const matching = products.filter((p) => (p.category?.id || p.categoryId) === cat.id);
    return {
      ...cat,
      totalProducts: matching.length,
      activeProducts: matching.filter((p) => p.isActive !== false).length,
    };
  });
}

export function enrichCustomersWithOrders(customers, orders) {
  return customers.map((c) => {
    const custOrders = orders.filter((o) => o.userId === c.id || o.customer?.id === c.id);
    const paidTotal = custOrders
      .filter((o) => o.payment?.status === 'Paid')
      .reduce((sum, o) => sum + (Number(o.payableTotal) || 0), 0);
    return {
      ...c,
      orderCount: custOrders.length,
      totalPaidValue: Number(paidTotal.toFixed(2)),
    };
  });
}

// Pure transition engine matching backend /api/v1/admin/orders/:id/status rules.
// Enforces allowed transitions, prepaid confirmation guard, COD Paid-on-Delivery,
// prepaid Refunded-on-Cancel, and once-only stock restoration.
export const DEMO_ALLOWED_TRANSITIONS = {
  Pending: ['Confirmed', 'Cancelled'],
  Confirmed: ['Processing', 'Cancelled'],
  Processing: ['Packed', 'Cancelled'],
  Packed: ['Shipped', 'Cancelled'],
  Shipped: ['Out for Delivery'],
  'Out for Delivery': ['Delivered'],
  Delivered: [],
  Cancelled: [],
};

export function applyDemoOrderTransition(state, orderId, nextStatus, nowIso = new Date().toISOString()) {
  const existing = state.orders.find((o) => o.id === orderId);
  if (!existing) {
    return { nextState: state, updatedOrder: null, error: 'Order not found in Demo sandbox.' };
  }
  const allowed = DEMO_ALLOWED_TRANSITIONS[existing.status] || [];
  if (!allowed.includes(nextStatus)) {
    return {
      nextState: state,
      updatedOrder: null,
      error: `Cannot transition order from "${existing.status}" to "${nextStatus}".`,
    };
  }
  if (nextStatus === 'Confirmed' && existing.payment?.method !== 'COD' && existing.payment?.status !== 'Paid') {
    return {
      nextState: state,
      updatedOrder: null,
      error: 'Prepaid demo order cannot be confirmed until simulated payment succeeds.',
    };
  }

  const nextProducts = state.products.map((p) => ({ ...p }));
  let updatedOrder = null;

  const nextOrders = state.orders.map((o) => {
    if (o.id !== orderId) return o;
    const payment = { ...(o.payment || {}) };
    let stockRestored = Boolean(o.stockRestored);
    let cancelledBy = o.cancelledBy || '';
    let note = `Simulated Admin update to ${nextStatus}.`;

    if (nextStatus === 'Delivered' && payment.method === 'COD' && payment.status === 'Pending') {
      payment.status = 'Paid';
      payment.paidAt = nowIso;
      note = 'Delivered (Demo). Cash on Delivery marked Paid (Simulated).';
    }
    if (nextStatus === 'Cancelled') {
      cancelledBy = 'Admin';
      if (o.stockDeducted && !stockRestored) {
        for (const item of o.items || []) {
          const target = nextProducts.find((p) => p.id === item.productId);
          if (target) target.stock += Number(item.quantity) || 0;
        }
        stockRestored = true;
      }
      if (payment.method !== 'COD' && payment.status === 'Paid') {
        payment.status = 'Refunded';
        payment.refundedAt = nowIso;
        note = 'Cancelled by Demo Admin. Stock restored once and simulated refund recorded.';
      } else {
        note = 'Cancelled by Demo Admin.';
      }
    }

    updatedOrder = {
      ...o,
      status: nextStatus,
      payment,
      stockRestored,
      cancelledBy,
      updatedAt: nowIso,
      statusHistory: [...(o.statusHistory || []), { status: nextStatus, note, at: nowIso }],
    };
    return updatedOrder;
  });

  return {
    nextState: { ...state, products: nextProducts, orders: nextOrders },
    updatedOrder,
    error: '',
  };
}

// Tracked replacement/removal helper for Demo Mode product preview images (pure & unit-testable).
export function applyDemoProductSave(state, editingProduct, payload, nowIso = new Date().toISOString()) {
  const cat = state.categories.find((c) => c.id === payload.categoryId);
  if (!cat) {
    return { nextState: state, savedProduct: null, error: 'Select a valid category first (create one in Categories if empty).' };
  }

  const removeExisting = Boolean(payload.removeImage);
  const nextImg = removeExisting ? '' : payload.previewImageUrl ?? '';
  let savedProduct = null;

  if (!editingProduct) {
    savedProduct = {
      id: `demo-prod-${Date.now()}`,
      name: payload.name,
      brand: payload.brand,
      category: { id: cat.id, name: cat.name, isActive: cat.isActive },
      description: payload.description,
      unit: payload.unit,
      price: payload.price,
      stock: payload.stock,
      isActive: payload.isActive,
      images: nextImg ? [{ url: nextImg, alt: payload.name }] : [],
      primaryImage: nextImg,
      illustrationKey: payload.illustrationKey || 'book_web',
      createdAt: nowIso,
    };
    return { nextState: { ...state, products: [savedProduct, ...state.products] }, savedProduct, error: '' };
  }

  const products = state.products.map((p) => {
    if (p.id !== editingProduct.id) return p;
    const resolvedPrimary = removeExisting ? '' : nextImg || p.primaryImage || '';
    const resolvedImages = removeExisting
      ? []
      : nextImg
      ? [{ url: nextImg, alt: payload.name }]
      : p.images || [];
    savedProduct = {
      ...p,
      name: payload.name,
      brand: payload.brand,
      category: { id: cat.id, name: cat.name, isActive: cat.isActive },
      description: payload.description,
      unit: payload.unit,
      price: payload.price,
      stock: payload.stock,
      isActive: payload.isActive,
      images: resolvedImages,
      primaryImage: resolvedPrimary,
    };
    return savedProduct;
  });

  return { nextState: { ...state, products }, savedProduct, error: '' };
}

