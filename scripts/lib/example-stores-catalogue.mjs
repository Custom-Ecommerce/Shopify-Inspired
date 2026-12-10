// Sprint 15 phase 5D: the four example stores of the invented seller "Muhammad Bilal" (Karachi). Data only: no database, no env.
// scripts/seed-example-stores.mjs sends all of it through the seller backend's own routes; test/example-stores-seed.test.ts checks it against the contracts.
// Every person, phone number, email address and order here is invented. Money is whole rupees. Pictures are named by file (images/<store>/<key>.webp,
// logos are <key>.png); where each photo comes from is recorded in sprint-15-prompts/assets/example-stores/ASSETS_LICENCES.md.

/** Every example store says so, in the footer, the announcement bar and the About text. */
export const EXAMPLE_LABEL = 'Example store: the products, prices, people and orders are invented for demonstration.';

/** The one password of the example accounts (throwaway database only; it is also written to the manifest). */
export const EXAMPLE_PASSWORD = 'Example@Bilal2026';

/** The Growth plan allows three stores per seller (scripts/lib/bootstrap-admin-plan.mjs), so the fourth store has a second account of the same person. */
export const ACCOUNTS = Object.freeze([
  { key: 'main', name: 'Muhammad Bilal', email: 'muhammad.bilal@example-stores.test' },
  { key: 'time', name: 'Muhammad Bilal', email: 'bilal.time@example-stores.test' },
]);

/** Invented shoppers. Phones are 0300 000 followed by four digits; emails are on the reserved .test domain. */
export const CUSTOMERS = Object.freeze([
  ['Ayesha Siddiqui', 'Karachi', 'Flat 4, Block 13-D, Gulshan-e-Iqbal'],
  ['Hamza Qureshi', 'Lahore', 'House 21, Street 6, Johar Town'],
  ['Sana Farooq', 'Karachi', 'House B-112, Block 2, PECHS'],
  ['Usman Ghani', 'Islamabad', 'House 9, Street 34, G-10/1'],
  ['Mehwish Raza', 'Karachi', 'Apartment 7, Clifton Block 5'],
  ['Faisal Mahmood', 'Rawalpindi', 'House 3, Lane 2, Bahria Town Phase 4'],
  ['Kiran Abbasi', 'Hyderabad', 'House 45, Latifabad Unit 7'],
  ['Danish Iqbal', 'Faisalabad', 'House 18, Peoples Colony 1'],
  ['Rabia Anwar', 'Multan', 'House 6, Gulgasht Colony'],
  ['Saad Hussain', 'Karachi', 'Flat 12, Block F, North Nazimabad'],
  ['Nimra Javed', 'Lahore', 'House 77, DHA Phase 5'],
  ['Taimoor Akhtar', 'Peshawar', 'House 14, University Town'],
  ['Hina Baig', 'Karachi', 'House C-9, Block 7, Federal B Area'],
  ['Adeel Shafiq', 'Sialkot', 'House 2, Cantt Road'],
  ['Zara Kazmi', 'Islamabad', 'House 30, Street 11, F-11/2'],
  ['Bilal Chaudhry', 'Gujranwala', 'House 8, Satellite Town'],
  ['Maryam Tahir', 'Karachi', 'Flat 3, Block 4, Clifton'],
  ['Omer Sheikh', 'Quetta', 'House 15, Jinnah Town'],
  ['Iqra Naveed', 'Lahore', 'House 40, Model Town Block C'],
  ['Shahzaib Khan', 'Karachi', 'House 101, Malir Cantt'],
]);

export const customerPhone = (index) => '0300000' + String(1001 + index);
export const customerEmail = (index) => {
  const [first, last] = CUSTOMERS[index][0].toLowerCase().split(' ');
  return first + '.' + last + '@shoppers.example.test';
};

/** Couriers the orders are sent with. The tracking links point at the reserved .test domain: the numbers are invented. */
export const COURIERS = Object.freeze(['TCS', 'Leopards', 'M&P', 'PostEx', 'Trax']);
export const trackingLink = (courier, number) => 'https://tracking.example.test/' + courier.toLowerCase().replace(/[^a-z]/g, '') + '/' + number;

// ------------------------------------------------------------------------------------------------------------------- helpers

/** A product with no options: one price, one SKU, one stock level. */
const single = (price, sku, stock, extra = {}) => ({ price, sku, stock, ...extra });
/** One variant of a product with options. */
const v = (values, price, sku, stock, extra = {}) => ({ values, price, sku, stock, ...extra });

// ------------------------------------------------------------------------------------------------------------------- the stores

export const STORES = Object.freeze([
  {
    key: 'bilal-basics',
    slug: 'bilal-basics',
    createName: 'Bilal Basics',
    name: 'Bilal Basics',
    account: 'main',
    theme: 'milli',
    accentPreset: 'teal',
    orderCount: 46,
    seed: 11,
    profile: { city: 'Karachi', contactPhone: '03000009101', contactEmail: 'basics@example-stores.test', address: 'Shop 14, Zainab Market, Saddar' },
    delivery: { defaultRate: 200, freeOver: 3000, estimate: '2 to 4 working days' },
    tagline: 'Everyday socks and soft innerwear, packed in Karachi.',
    aboutTitle: 'Small things, done properly',
    aboutText:
      'Bilal Basics started from a single counter in Zainab Market, Saddar. We stock the things you wear every day and never think about until they let you down: socks that keep their shape after twenty washes, ribbed cotton that stays soft, and hand-knit pairs for the cold nights up north.\n\nEvery order is packed by hand in Karachi and sent cash on delivery anywhere in Pakistan.\n\n' + EXAMPLE_LABEL,
    openingHours: 'Mon to Sat, 11 am to 9 pm. Closed on Fridays from 1 to 3 pm.',
    announcement: 'Free delivery on orders over Rs. 3,000. ' + 'Example store.',
    hero: { image: 'gift-basket', title: 'Everyday basics, properly made', subtitle: 'Socks and soft innerwear, cash on delivery across Pakistan.', cta: 'Shop socks', link: '/collections/socks' },
    aboutImage: 'about',
    logo: 'logo',
    categories: [
      { slug: 'socks', name: 'Socks', banner: 'ribbed-green', description: 'Crew, ankle and hand-knit socks.' },
      { slug: 'innerwear', name: 'Innerwear', banner: 'bralette', description: 'Ribbed cotton sets and lace bras.' },
      { slug: 'gift-sets', name: 'Gift sets', banner: 'gift-basket', description: 'Ready to give, wrapped by hand.' },
    ],
    products: [
      {
        slug: 'ribbed-crew-socks', title: 'Ribbed Crew Socks', category: 'socks', featured: true, images: ['ribbed-green', 'ribbed-mustard'],
        description: 'Our best-selling everyday sock. Combed cotton with a little stretch, a deep rib that does not slip down, and a reinforced heel and toe.\n\nWash at 30 degrees, inside out. Sold as one pair.',
        highlights: ['80% combed cotton, 18% polyamide, 2% elastane', 'Reinforced heel and toe', 'Fits shoe sizes 39 to 43'],
        tags: ['socks', 'cotton', 'crew'],
        options: [{ name: 'Colour', values: ['Bottle Green', 'Mustard'] }],
        variants: [v(['Bottle Green'], 650, 'BB-RC-GRN', 34, { compareAtPrice: 799, image: 'ribbed-green' }), v(['Mustard'], 650, 'BB-RC-MUS', 28, { compareAtPrice: 799, image: 'ribbed-mustard' })],
        lowStockThreshold: 5,
      },
      {
        slug: 'textured-ankle-socks-3-pack', title: 'Textured Ankle Socks, 3 Pairs', category: 'socks', featured: true, images: ['ankle-trio'],
        description: 'Three pairs of ankle socks with a raised wave pattern: oat grey, plum and sunflower yellow. Soft cotton blend, a snug cuff that stays put inside trainers.',
        highlights: ['3 pairs, one of each colour', 'Cotton blend with a raised pattern', 'Fits shoe sizes 36 to 41'],
        tags: ['socks', 'ankle', 'multipack'],
        options: [{ name: 'Size', values: ['36-38', '39-41'] }],
        variants: [v(['36-38'], 999, 'BB-AT3-S', 20, { compareAtPrice: 1199 }), v(['39-41'], 999, 'BB-AT3-M', 18, { compareAtPrice: 1199 })],
        lowStockThreshold: 4,
      },
      {
        slug: 'grey-ribbed-everyday-socks', title: 'Grey Ribbed Everyday Socks', category: 'socks', images: ['grey-everyday'],
        description: 'Light grey melange socks with a fine rib. Thin enough for office shoes, soft enough for trainers. Buy a single pair or save on a pack of three.',
        highlights: ['Fine rib, light grey melange', 'Cotton blend', 'Fits shoe sizes 39 to 43'],
        tags: ['socks', 'grey', 'everyday'],
        options: [{ name: 'Pack', values: ['1 pair', '3 pairs'] }],
        variants: [v(['1 pair'], 450, 'BB-GR-1', 40), v(['3 pairs'], 1250, 'BB-GR-3', 22)],
        lowStockThreshold: 5,
      },
      {
        slug: 'hand-knit-lace-wool-socks', title: 'Hand-Knit Lace Wool Socks', category: 'socks', images: ['lace-wool'],
        description: 'Knitted by hand from soft wool in charcoal grey, with an open lace pattern down the leg. Warm without being bulky: made for cold evenings at home.\n\nHand wash only, dry flat. Each pair is slightly different.',
        highlights: ['Hand-knit wool', 'Lace pattern on the leg', 'Hand wash, dry flat'],
        tags: ['socks', 'wool', 'hand-knit', 'winter'],
        options: [{ name: 'Size', values: ['36-38', '39-41'] }],
        variants: [v(['36-38'], 1450, 'BB-LW-S', 5), v(['39-41'], 1450, 'BB-LW-M', 4)],
        lowStockThreshold: 3,
      },
      {
        slug: 'hand-knit-embroidered-socks', title: 'Hand-Knit Embroidered Socks, Cream', category: 'socks', images: ['cream-knit'],
        description: 'Cream cable-knit socks with a small bunch of flowers embroidered by hand on the ankle. A small batch from one knitter: when they are gone, they are gone.',
        highlights: ['Hand-knit, hand-embroidered', 'Cream wool blend', 'One size, fits 36 to 40'],
        tags: ['socks', 'hand-knit', 'gift'],
        ...single(1850, 'BB-EMB-CRM', 0),
        lowStockThreshold: 2,
      },
      {
        slug: 'sock-basket-gift-set', title: 'Sock Basket Gift Set', category: 'gift-sets', featured: true, images: ['gift-basket'],
        description: 'Six pairs of wool-blend socks in mustard, oat and sand, rolled into a hand-knitted basket you can keep. Comes with a handwritten card: tell us the message in the order note.',
        highlights: ['6 pairs in warm colours', 'Hand-knitted basket included', 'Free handwritten card'],
        tags: ['gift', 'socks', 'set'],
        ...single(2999, 'BB-GIFT-6', 12, { compareAtPrice: 3499 }),
        lowStockThreshold: 3,
      },
      {
        slug: 'ribbed-cotton-bralette-set', title: 'Ribbed Cotton Bralette and Brief Set', category: 'innerwear', featured: true, images: ['bralette', 'bralette-2', 'bralette-3'],
        description: 'A soft, wire-free bralette with a matching brief in blush pink ribbed cotton. No hooks, no wires: pull on and forget about it.\n\nMachine wash cold in a laundry bag.',
        highlights: ['Ribbed cotton with stretch', 'Wire-free, no hooks', 'Bralette and brief together'],
        tags: ['innerwear', 'cotton', 'set'],
        options: [{ name: 'Size', values: ['S', 'M', 'L', 'XL'] }],
        variants: [v(['S'], 1899, 'BB-RBS-S', 10), v(['M'], 1899, 'BB-RBS-M', 16), v(['L'], 1899, 'BB-RBS-L', 12), v(['XL'], 1899, 'BB-RBS-XL', 6)],
        lowStockThreshold: 3,
      },
      {
        slug: 'lace-underwire-bra', title: 'Lace Underwire Bra', category: 'innerwear', images: ['lace-bra'],
        description: 'Floral lace over a soft mesh lining, with a light underwire and adjustable straps. Shown in nude and mocha.\n\nNot sure of your size? Message us on WhatsApp and we will help you measure.',
        highlights: ['Floral lace, soft mesh lining', 'Light underwire, adjustable straps', 'Hand wash recommended'],
        tags: ['innerwear', 'lace', 'bra'],
        options: [{ name: 'Colour', values: ['Nude', 'Mocha'] }, { name: 'Size', values: ['32B', '34B', '36C'] }],
        variants: [
          v(['Nude', '32B'], 2499, 'BB-LB-N32', 6, { compareAtPrice: 2999 }), v(['Nude', '34B'], 2499, 'BB-LB-N34', 8, { compareAtPrice: 2999 }), v(['Nude', '36C'], 2499, 'BB-LB-N36', 5, { compareAtPrice: 2999 }),
          v(['Mocha', '32B'], 2499, 'BB-LB-M32', 4, { compareAtPrice: 2999 }), v(['Mocha', '34B'], 2499, 'BB-LB-M34', 7, { compareAtPrice: 2999 }), v(['Mocha', '36C'], 2499, 'BB-LB-M36', 3, { compareAtPrice: 2999 }),
        ],
        lowStockThreshold: 2,
      },
    ],
    discounts: [
      { code: 'BASICS10', type: 'percentage', value: 10, minOrderAmount: 1500 },
      { code: 'WINTER300', type: 'fixed_amount', value: 300, minOrderAmount: 2500 },
    ],
    fraud: { codConfirmation: 'flagged', riskRules: { flagOrderValueAbove: 5000, flaggedCities: ['Quetta'], flagReturnsAtLeast: 1 } },
    article: {
      slug: 'how-to-make-socks-last', title: 'How to make your socks last a whole year', cover: 'ribbed-mustard', excerpt: 'Five small habits that keep cotton socks soft and in shape.', tags: ['care', 'socks'],
      content: '## Wash them inside out\n\nThe outside of a sock takes the wear from your shoes. Turning it inside out lets the water clean the side that touches your skin, and the colour stays brighter.\n\n## Keep the water cool\n\n30 degrees is enough. Hot water shrinks cotton and tires the elastic in the cuff.\n\n## Skip the dryer\n\nDry them flat or on a line in the shade. The Karachi sun fades colours faster than you think.\n\n## Rotate your pairs\n\nSeven pairs worn in turn last far longer than three pairs worn every other day.\n\n## Darn small holes early\n\nA small hole at the heel is a five-minute fix. A big one is a new pair.\n\n' + EXAMPLE_LABEL,
    },
    page: { slug: 'size-guide', title: 'Size guide', body: '## Socks\n\n- 36-38: shoe sizes 36 to 38 (UK 3 to 5)\n- 39-41: shoe sizes 39 to 41 (UK 6 to 7)\n- 39-43 for the crew socks: UK 6 to 9\n\n## Innerwear\n\n- S: bust 80 to 85 cm\n- M: bust 86 to 91 cm\n- L: bust 92 to 97 cm\n- XL: bust 98 to 104 cm\n\nBetween two sizes? Take the larger one, or message us and we will help.\n\n' + EXAMPLE_LABEL },
    contact: [
      { customer: 4, message: 'Assalam o alaikum, do the hand-knit socks come in a bigger size? My husband wears 44.', reply: 'Walaikum assalam! The lace wool pair goes up to 41 at the moment. Our knitter is making a 42-44 batch next month and we will message you when it is ready.' },
      { customer: 11, message: 'Can I send the sock basket as a gift to Lahore with a card in my name?', reply: null },
    ],
    ticket: { subject: 'How do I print delivery labels for several orders at once?', message: 'I have about ten orders to send with TCS tomorrow. Is there a way to print all the labels together instead of one by one?' },
  },
  {
    key: 'bilal-beauty',
    slug: 'bilal-beauty',
    createName: 'Bilal Beauty',
    name: 'Bilal Beauty',
    account: 'main',
    theme: 'rang',
    accentPreset: 'rose',
    orderCount: 40,
    seed: 23,
    profile: { city: 'Karachi', contactPhone: '03000009102', contactEmail: 'beauty@example-stores.test', address: 'Shop 3, Park Towers, Clifton' },
    delivery: { defaultRate: 180, freeOver: 4000, estimate: '2 to 4 working days' },
    tagline: 'Makeup and skincare we would use ourselves.',
    aboutTitle: 'A small counter with a long checklist',
    aboutText:
      'Bilal Beauty began as a corner of the family shop in Clifton. Every product on this page has been tried by our team on Karachi humidity before it goes on sale: if it melts, cakes or breaks people out, it does not make the list.\n\nWe keep the range small on purpose, write honest descriptions and answer every message.\n\n' + EXAMPLE_LABEL,
    openingHours: 'Every day, 12 noon to 10 pm.',
    announcement: 'Free delivery over Rs. 4,000. Example store.',
    hero: { image: 'hero', title: 'Soft colour, everyday skin', subtitle: 'Makeup and skincare tested in Karachi humidity.', cta: 'Shop face', link: '/collections/face' },
    aboutImage: 'about',
    logo: 'logo',
    categories: [
      { slug: 'lips', name: 'Lips', banner: 'lipstick', description: 'Matte lipsticks in everyday shades.' },
      { slug: 'face', name: 'Face', banner: 'hero', description: 'Foundation and powder.' },
      { slug: 'skincare', name: 'Skincare', banner: 'vitc-serum', description: 'Cleanse, treat, moisturise.' },
      { slug: 'eyes-and-nails', name: 'Eyes and nails', banner: 'eyeshadow', description: 'Palettes and nail colour.' },
      { slug: 'tools', name: 'Tools', banner: 'brush-set', description: 'Brushes that last.' },
    ],
    products: [
      {
        slug: 'velvet-matte-lipstick', title: 'Velvet Matte Lipstick', category: 'lips', featured: true, images: ['lipstick', 'lipstick-2'],
        description: 'A creamy matte that sets soft, not dry. One swipe gives full colour; it lasts through a cup of chai and a meal with a touch-up.\n\nFour shades chosen for South Asian skin tones.',
        highlights: ['Soft matte finish', 'Full colour in one swipe', '3.5 g bullet'],
        tags: ['lipstick', 'matte'],
        options: [{ name: 'Shade', values: ['Rose Nude', 'Brick Red', 'Berry', 'Mauve'] }],
        variants: [v(['Rose Nude'], 1250, 'BY-LIP-RN', 22, { compareAtPrice: 1500 }), v(['Brick Red'], 1250, 'BY-LIP-BR', 16, { compareAtPrice: 1500 }), v(['Berry'], 1250, 'BY-LIP-BE', 10, { compareAtPrice: 1500 }), v(['Mauve'], 1250, 'BY-LIP-MV', 3, { compareAtPrice: 1500 })],
        lowStockThreshold: 3,
      },
      {
        slug: 'second-skin-liquid-foundation', title: 'Second-Skin Liquid Foundation, 30 ml', category: 'face', images: ['foundation'],
        description: 'A light, buildable foundation with a natural finish. It evens out the skin without looking heavy, and it does not turn orange by the afternoon.',
        highlights: ['Light to medium coverage', 'Natural finish', 'Pump bottle, 30 ml'],
        tags: ['foundation', 'face'],
        options: [{ name: 'Shade', values: ['Ivory 110', 'Warm Beige 220', 'Honey 330'] }],
        variants: [v(['Ivory 110'], 2350, 'BY-FDN-110', 9), v(['Warm Beige 220'], 2350, 'BY-FDN-220', 14), v(['Honey 330'], 2350, 'BY-FDN-330', 7)],
        lowStockThreshold: 3,
      },
      {
        slug: 'vitamin-c-brightening-serum', title: 'Vitamin C Brightening Serum, 30 ml', category: 'skincare', featured: true, images: ['vitc-serum'],
        description: 'A light serum with vitamin C for dull, uneven skin. Use two or three drops in the morning under moisturiser and sunscreen.\n\nKeep the bottle closed and out of the sun.',
        highlights: ['Vitamin C serum', 'Amber glass dropper bottle', 'Morning use, under sunscreen'],
        tags: ['serum', 'skincare'],
        ...single(2450, 'BY-SER-VC', 18, { compareAtPrice: 2800 }),
        lowStockThreshold: 4,
      },
      {
        slug: 'cold-pressed-rosehip-face-oil', title: 'Cold-Pressed Rosehip Face Oil, 30 ml', category: 'skincare', images: ['rosehip-oil'],
        description: 'Pure cold-pressed rosehip seed oil for dry patches and the end of a long day. Warm two drops between your palms and press into the skin at night.',
        highlights: ['100% rosehip seed oil', 'Night use', 'Glass dropper bottle'],
        tags: ['oil', 'skincare'],
        ...single(1950, 'BY-OIL-RH', 12),
        lowStockThreshold: 3,
      },
      {
        slug: 'gentle-foaming-face-wash', title: 'Gentle Foaming Face Wash, 100 ml', category: 'skincare', images: ['face-wash'],
        description: 'A soft foaming cleanser that takes off sunscreen and the day without that tight feeling. Fragrance-free.',
        highlights: ['Fragrance-free', 'For all skin types', '100 ml tube'],
        tags: ['cleanser', 'skincare'],
        ...single(950, 'BY-FW-100', 32),
        lowStockThreshold: 5,
      },
      {
        slug: 'daily-light-moisturiser', title: 'Daily Light Moisturiser, 50 g', category: 'skincare', featured: true, images: ['moisturiser'],
        description: 'A gel-cream that sinks in quickly and sits well under makeup. Made for humid weather: hydration without shine.',
        highlights: ['Gel-cream texture', 'Non-greasy', '50 g jar'],
        tags: ['moisturiser', 'skincare'],
        ...single(1800, 'BY-MOI-50', 15),
        lowStockThreshold: 4,
      },
      {
        slug: 'overnight-repair-cream', title: 'Overnight Repair Cream, 50 g', category: 'skincare', images: ['night-cream'],
        description: 'A richer cream for the night, with shea butter and squalane. Wake up to skin that feels comfortable again. Back in stock soon.',
        highlights: ['Shea butter and squalane', 'Night use', '50 g frosted glass jar'],
        tags: ['night cream', 'skincare'],
        ...single(2200, 'BY-NC-50', 0, { compareAtPrice: 2600 }),
        lowStockThreshold: 3,
      },
      {
        slug: 'desert-rose-eyeshadow-palette', title: 'Desert Rose Eyeshadow Palette', category: 'eyes-and-nails', featured: true, images: ['eyeshadow'],
        description: 'Thirty-five mattes and shimmers in rose, copper and brown: from a soft daytime wash to a full wedding look.',
        highlights: ['35 shades, matte and shimmer', 'Blendable, low fall-out', 'Mirror inside the lid'],
        tags: ['eyeshadow', 'palette'],
        ...single(2600, 'BY-PAL-DR', 8, { compareAtPrice: 2999 }),
        lowStockThreshold: 3,
      },
      {
        slug: 'nail-lacquer-jet-black', title: 'Nail Lacquer, Jet Black', category: 'eyes-and-nails', images: ['nail-polish'],
        description: 'A glossy, chip-resistant black in two coats. Breathable formula.',
        highlights: ['Glossy finish', 'Two coats for full colour', '10 ml'],
        tags: ['nails'],
        ...single(450, 'BY-NL-BLK', 40),
        lowStockThreshold: 6,
      },
      {
        slug: 'wooden-handle-brush-set', title: 'Wooden-Handle Brush Set, 4 Pieces', category: 'tools', images: ['brush-set'],
        description: 'Powder, blush, eyeshadow and spoolie brushes with soft synthetic bristles and walnut-coloured wooden handles.',
        highlights: ['4 brushes', 'Soft synthetic bristles', 'Wooden handles'],
        tags: ['brushes', 'tools'],
        ...single(3200, 'BY-BR-4', 6),
        lowStockThreshold: 3,
      },
      {
        slug: 'soft-matte-pressed-powder', title: 'Soft-Matte Pressed Powder', category: 'face', images: ['powder'],
        description: 'A finely milled powder that takes away shine without looking flat. Compact with a mirror, ready for your handbag.',
        highlights: ['Soft matte finish', 'Compact with mirror', '9 g'],
        tags: ['powder', 'face'],
        options: [{ name: 'Shade', values: ['Light', 'Medium', 'Deep'] }],
        variants: [v(['Light'], 1650, 'BY-PWD-L', 10), v(['Medium'], 1650, 'BY-PWD-M', 12), v(['Deep'], 1650, 'BY-PWD-D', 4)],
        lowStockThreshold: 3,
      },
    ],
    discounts: [
      { code: 'GLOW10', type: 'percentage', value: 10, minOrderAmount: 2000 },
      { code: 'EID500', type: 'fixed_amount', value: 500, minOrderAmount: 5000 },
    ],
    fraud: { codConfirmation: 'flagged', riskRules: { flagOrderValueAbove: 6000, flaggedCities: ['Quetta'], flagReturnsAtLeast: 1 } },
    article: {
      slug: 'makeup-that-survives-karachi-humidity', title: 'Makeup that survives Karachi humidity', cover: 'hero', excerpt: 'Our counter routine for a face that lasts from noon to night.', tags: ['routine', 'makeup'],
      content: '## Start with less\n\nA light moisturiser and a thin layer of foundation last longer than a heavy base. Build only where you need it.\n\n## Powder in the right places\n\nPress powder on the nose, chin and forehead. Leave the cheeks glowing.\n\n## Blot, do not wipe\n\nA tissue pressed on the skin lifts oil without moving the makeup.\n\n## Matte lips last\n\nA matte lipstick, blotted once, survives tea and dinner.\n\n' + EXAMPLE_LABEL,
    },
    page: { slug: 'shade-guide', title: 'Shade guide', body: '## Foundation\n\n- Ivory 110: fair skin with pink undertones\n- Warm Beige 220: light to medium skin with golden undertones\n- Honey 330: medium to tan skin with warm undertones\n\n## Powder\n\nChoose the same depth as your foundation: Light, Medium or Deep.\n\nSend us a photo in daylight on WhatsApp and we will suggest a shade.\n\n' + EXAMPLE_LABEL },
    contact: [
      { customer: 2, message: 'Which foundation shade would suit wheatish skin? I usually wear a medium shade.', reply: 'Warm Beige 220 suits most wheatish skin tones. If you find it a little light, Honey 330 is the next one up.' },
      { customer: 14, message: 'Is the vitamin C serum safe to use with my prescription cream?', reply: null },
    ],
    ticket: { subject: 'Can I hide the price of an out-of-stock product?', message: 'My night cream is out of stock for two weeks. Can I keep the page but hide the price until it is back?' },
  },
  {
    key: 'bilal-attar',
    slug: 'bilal-attar',
    createName: 'Bilal Attar',
    name: 'Bilal Attar & Perfumes',
    account: 'main',
    theme: 'noor',
    accentPreset: 'amber',
    orderCount: 36,
    seed: 37,
    profile: { city: 'Karachi', contactPhone: '03000009103', contactEmail: 'attar@example-stores.test', address: 'Shop 22, Bolton Market, M.A. Jinnah Road' },
    delivery: { defaultRate: 220, freeOver: 5000, estimate: '3 to 5 working days' },
    tagline: 'Attar, oud and bakhoor from Bolton Market.',
    aboutTitle: 'Three generations of attar',
    aboutText:
      'Our family has blended attar in Bolton Market since before the shop had a sign. We still fill every bottle by hand: alcohol-free oils, aged oud and bakhoor made in small batches.\n\nNot sure what to choose? Order a 3 ml bottle first. If you like it, the 12 ml is waiting.\n\n' + EXAMPLE_LABEL,
    openingHours: 'Sat to Thu, 10 am to 8 pm. Friday after Jumma, 3 pm to 9 pm.',
    announcement: 'Every bottle filled by hand. Example store.',
    hero: { image: 'hero', title: 'Attar, filled by hand', subtitle: 'Alcohol-free oils, oud and bakhoor from Bolton Market.', cta: 'Shop attar', link: '/collections/attar' },
    aboutImage: 'about',
    logo: 'logo',
    categories: [
      { slug: 'attar', name: 'Attar and oils', banner: 'amber-rollon', description: 'Alcohol-free perfume oils.' },
      { slug: 'perfume', name: 'Eau de parfum', banner: 'amber-edp', description: 'Spray perfumes, 100 ml.' },
      { slug: 'bakhoor', name: 'Bakhoor and burners', banner: 'wooden-burner', description: 'Burners for bakhoor and oud chips.' },
      { slug: 'gifts', name: 'Gifts', banner: 'gift-chest', description: 'Gift chests and decanters.' },
    ],
    products: [
      {
        slug: 'amber-attar-roll-on', title: 'Amber Attar Roll-on', category: 'attar', featured: true, images: ['amber-rollon'],
        description: 'Warm amber with a soft vanilla and resin base. Alcohol-free, long-lasting on skin and clothes. Our most-gifted attar.\n\nRoll on the wrists and behind the ears.',
        highlights: ['Alcohol-free perfume oil', 'Warm amber, vanilla, resin', 'Roll-on bottle'],
        tags: ['attar', 'amber'],
        options: [{ name: 'Size', values: ['3 ml', '6 ml', '12 ml'] }],
        variants: [v(['3 ml'], 650, 'BA-AMB-03', 30), v(['6 ml'], 1150, 'BA-AMB-06', 24), v(['12 ml'], 2100, 'BA-AMB-12', 10)],
        lowStockThreshold: 4,
      },
      {
        slug: 'gulab-rose-attar', title: 'Gulab Rose Attar', category: 'attar', featured: true, images: ['rose-attar'],
        description: 'Fresh rose petals in a light, clean oil. Soft enough for every day, lovely before prayers.',
        highlights: ['Alcohol-free', 'Fresh rose', 'Crystal-cut bottle with gold cap'],
        tags: ['attar', 'rose'],
        options: [{ name: 'Size', values: ['3 ml', '6 ml'] }],
        variants: [v(['3 ml'], 750, 'BA-ROS-03', 18), v(['6 ml'], 1350, 'BA-ROS-06', 12)],
        lowStockThreshold: 3,
      },
      {
        slug: 'mukhallat-duo', title: 'Mukhallat Duo, 2 x 3 ml', category: 'attar', images: ['mukhallat-duo'],
        description: 'Two of our house blends side by side: a light day mukhallat with citrus and musk, and a deeper evening blend with oud and saffron.',
        highlights: ['Two 3 ml bottles', 'Day and evening blends', 'Alcohol-free'],
        tags: ['attar', 'mukhallat', 'set'],
        ...single(1999, 'BA-MUK-DUO', 10, { compareAtPrice: 2400 }),
        lowStockThreshold: 3,
      },
      {
        slug: 'cambodi-oud-oil', title: 'Cambodi Oud Oil, 3 ml', category: 'attar', featured: true, images: ['cambodi-oud'],
        description: 'Aged Cambodian oud oil: smoky and sweet at first, leathery and woody as it settles. A little goes a long way: one drop lasts the day.',
        highlights: ['Pure oud oil', 'Aged, smoky and sweet', '3 ml, with a glass stick'],
        tags: ['oud', 'attar'],
        ...single(6500, 'BA-OUD-CAM', 4, { compareAtPrice: 7500 }),
        lowStockThreshold: 3,
      },
      {
        slug: 'black-musk-attar', title: 'Black Musk Attar', category: 'attar', images: ['black-musk'],
        description: 'A dark, clean musk with a hint of sweetness. Stays close to the skin all day.',
        highlights: ['Alcohol-free', 'Clean, sweet musk', 'Long-lasting'],
        tags: ['attar', 'musk'],
        options: [{ name: 'Size', values: ['3 ml', '6 ml'] }],
        variants: [v(['3 ml'], 550, 'BA-MSK-03', 26), v(['6 ml'], 990, 'BA-MSK-06', 16)],
        lowStockThreshold: 4,
      },
      {
        slug: 'attar-gift-chest', title: 'Attar Gift Chest, 4 x 6 ml', category: 'gifts', featured: true, images: ['gift-chest', 'gift-chest-2'],
        description: 'Four 6 ml attars (amber, rose, black musk and our day mukhallat) in a carved wooden chest with a brass clasp. Ready to give for Eid or a wedding.',
        highlights: ['4 attars of 6 ml', 'Carved wooden chest', 'Gift note on request'],
        tags: ['gift', 'attar', 'set'],
        ...single(7999, 'BA-GIFT-4', 7, { compareAtPrice: 9500 }),
        lowStockThreshold: 2,
      },
      {
        slug: 'amber-eau-de-parfum', title: 'Amber Eau de Parfum, 100 ml', category: 'perfume', images: ['amber-edp'],
        description: 'Our amber attar as a spray: warm and golden, for those who prefer a perfume to an oil.',
        highlights: ['Eau de parfum spray', 'Warm amber', '100 ml'],
        tags: ['perfume', 'amber'],
        ...single(4500, 'BA-EDP-AMB', 11),
        lowStockThreshold: 3,
      },
      {
        slug: 'oud-eau-de-parfum', title: 'Oud Eau de Parfum, 100 ml', category: 'perfume', images: ['oud-edp'],
        description: 'Smoky oud with rose and saffron in a spray. The next batch is ageing: back in stock soon.',
        highlights: ['Eau de parfum spray', 'Oud, rose, saffron', '100 ml'],
        tags: ['perfume', 'oud'],
        ...single(5500, 'BA-EDP-OUD', 0, { compareAtPrice: 6200 }),
        lowStockThreshold: 2,
      },
      {
        slug: 'golden-bakhoor-burner', title: 'Golden Bakhoor Burner', category: 'bakhoor', images: ['bakhoor-burner'],
        description: 'A gold-tone goblet burner for bakhoor and oud chips. Use with a charcoal disc on foil.',
        highlights: ['Gold-tone metal', 'For bakhoor and oud chips', 'Height about 18 cm'],
        tags: ['bakhoor', 'burner'],
        ...single(2800, 'BA-BRN-GLD', 8),
        lowStockThreshold: 2,
      },
      {
        slug: 'carved-wooden-incense-burner', title: 'Carved Wooden Incense Burner', category: 'bakhoor', images: ['wooden-burner'],
        description: 'A hand-carved wooden burner with a brass top and pierced pattern. The smoke drifts out through the carving.',
        highlights: ['Hand-carved wood', 'Brass top', 'Height about 15 cm'],
        tags: ['bakhoor', 'burner', 'gift'],
        ...single(1800, 'BA-BRN-WD', 10),
        lowStockThreshold: 2,
      },
      {
        slug: 'crystal-attar-decanter', title: 'Crystal Attar Decanter', category: 'gifts', images: ['crystal-decanter'],
        description: 'A hand-blown glass decanter with gold detail, for keeping your favourite attar on the dressing table. Comes empty.',
        highlights: ['Hand-blown glass', 'Gold detail', 'Holds about 12 ml'],
        tags: ['decanter', 'gift'],
        ...single(2200, 'BA-DEC-CR', 5),
        lowStockThreshold: 2,
      },
    ],
    discounts: [
      { code: 'ATTAR10', type: 'percentage', value: 10, minOrderAmount: 2000 },
      { code: 'GIFT750', type: 'fixed_amount', value: 750, minOrderAmount: 7000 },
    ],
    fraud: { codConfirmation: 'flagged', riskRules: { flagOrderValueAbove: 9000, flaggedCities: ['Quetta'], flagReturnsAtLeast: 1 } },
    article: {
      slug: 'how-to-wear-attar', title: 'How to wear attar so it lasts all day', cover: 'about', excerpt: 'Where to apply it, how much, and how to layer two oils.', tags: ['guide', 'attar'],
      content: '## Less than you think\n\nOne roll on each wrist and one behind the ears is enough. Attar is concentrated oil, not a spray.\n\n## Warm skin holds it best\n\nApply after a bath, on the pulse points, where the skin is warm.\n\n## Do not rub\n\nRubbing the wrists together breaks the top notes. Let it settle on its own.\n\n## Layer a musk under a rose\n\nA drop of black musk under gulab rose makes the rose last into the evening.\n\n' + EXAMPLE_LABEL,
    },
    page: { slug: 'delivery-and-returns', title: 'Delivery and returns', body: '## Delivery\n\nWe deliver anywhere in Pakistan, cash on delivery. Karachi orders usually arrive in two days, other cities in three to five.\n\n## Returns\n\nUnopened bottles can be returned within 7 days of delivery. For hygiene reasons an opened attar cannot be returned, but a broken or leaking bottle is always replaced: send us a photo.\n\n' + EXAMPLE_LABEL },
    contact: [
      { customer: 9, message: 'Do you make a custom blend for a wedding? We need 40 small bottles.', reply: 'Yes, gladly. For 40 bottles of 3 ml we need about ten days. Message us on WhatsApp with the date and the scent you have in mind.' },
      { customer: 16, message: 'Is the Cambodi oud real oud or a fragrance oil?', reply: null },
    ],
    ticket: { subject: 'Can I limit cash on delivery to orders under a certain amount?', message: 'Some of my gift chests are expensive and I would like customers to confirm by phone first. Is the phone confirmation the right setting for this?' },
  },
  {
    key: 'bilal-time',
    slug: 'bilal-time',
    createName: 'Bilal Time',
    name: 'Bilal Time',
    account: 'time',
    theme: 'stiletto',
    accentPreset: 'default',
    orderCount: 30,
    seed: 53,
    profile: { city: 'Karachi', contactPhone: '03000009104', contactEmail: 'time@example-stores.test', address: 'Shop 7, Empress Market Road, Saddar' },
    delivery: { defaultRate: 250, freeOver: 6000, estimate: '2 to 4 working days' },
    tagline: 'Watches and straps, set and checked in Saddar.',
    aboutTitle: 'Every watch checked before it leaves',
    aboutText:
      'Bilal Time is a small watch counter in Saddar. Every watch is set, checked for a full day and packed in a box before it goes out, and every strap is fitted to the right size if you ask.\n\nOne year of free battery changes at the counter on every analogue watch.\n\n' + EXAMPLE_LABEL,
    openingHours: 'Mon to Sat, 11 am to 9 pm.',
    announcement: 'Free delivery over Rs. 6,000. Example store.',
    hero: { image: 'ivory-leather', title: 'Time, well kept', subtitle: 'Analogue watches, smartwatches and straps from our Saddar counter.', cta: 'Shop watches', link: '/collections/analogue-watches' },
    aboutImage: 'leather-strap',
    logo: 'logo',
    categories: [
      { slug: 'analogue-watches', name: 'Analogue watches', banner: 'steel-chrono', description: 'Quartz watches on leather and silicone.' },
      { slug: 'smart-watches', name: 'Smartwatches and bands', banner: 'square-smartwatch', description: 'Fitness bands and smartwatches.' },
      { slug: 'straps', name: 'Straps', banner: 'leather-strap', description: 'Genuine leather straps in three widths.' },
    ],
    pos: { receiptHeader: 'Bilal Time, Saddar, Karachi', receiptFooter: 'Battery changes free for one year. Example store.', receiptStoreName: 'Bilal Time' },
    products: [
      {
        slug: 'karachi-classic-ivory-dial', title: 'Karachi Classic, Ivory Dial', category: 'analogue-watches', featured: true, channels: 'both', images: ['ivory-leather'],
        description: 'A clean ivory dial with slim silver hands on a burgundy leather strap. 40 mm brushed steel case, Japanese quartz movement, mineral glass.\n\nSplash resistant (3 ATM): fine in the rain, not for swimming.',
        highlights: ['40 mm steel case', 'Japanese quartz movement', 'Burgundy genuine leather, 20 mm'],
        tags: ['watch', 'analogue', 'leather'],
        ...single(8999, 'BT-KC-IVR', 10, { compareAtPrice: 10999 }),
        lowStockThreshold: 3,
      },
      {
        slug: 'midnight-black-analogue', title: 'Midnight Black Analogue Watch', category: 'analogue-watches', featured: true, channels: 'both', images: ['midnight-black'],
        description: 'All black: a matte dial with silver indices and a date window, on a soft black strap. Goes with a shalwar kameez and a suit alike.',
        highlights: ['41 mm case', 'Date window', 'Black strap, 20 mm'],
        tags: ['watch', 'analogue', 'black'],
        ...single(6499, 'BT-MB-001', 14),
        lowStockThreshold: 3,
      },
      {
        slug: 'steel-chronograph-brown-leather', title: 'Steel Chronograph, Brown Leather', category: 'analogue-watches', featured: true, channels: 'both', images: ['steel-chrono'],
        description: 'A sporty chronograph with three sub-dials, a stopwatch and a date, in a 44 mm polished steel case on a thick brown leather strap.',
        highlights: ['44 mm polished steel', 'Chronograph with stopwatch', 'Brown leather, 22 mm'],
        tags: ['watch', 'chronograph'],
        ...single(14999, 'BT-CH-BRN', 5, { compareAtPrice: 17499 }),
        lowStockThreshold: 3,
      },
      {
        slug: 'square-smartwatch-s2', title: 'Square Smartwatch S2', category: 'smart-watches', featured: true, images: ['square-smartwatch'],
        description: 'A square smartwatch with a bright display, heart-rate and sleep tracking, call and message alerts from your phone, and up to five days on one charge.',
        highlights: ['1.7 inch colour display', 'Heart rate, sleep, steps', 'Up to 5 days battery'],
        tags: ['smartwatch'],
        ...single(11999, 'BT-SW-S2', 8),
        lowStockThreshold: 2,
      },
      {
        slug: 'slim-smart-band-black', title: 'Slim Smart Band, Black', category: 'smart-watches', images: ['slim-band'],
        description: 'A slim rectangular band with a quiet black face: time, steps and notifications without a big screen. The next shipment is on its way.',
        highlights: ['Slim display', 'Steps and notifications', 'Up to 10 days battery'],
        tags: ['smart band'],
        ...single(4999, 'BT-SB-BLK', 0, { compareAtPrice: 5499 }),
        lowStockThreshold: 2,
      },
      {
        slug: 'fitness-band-heart-rate', title: 'Fitness Band with Heart Rate', category: 'smart-watches', channels: 'both', images: ['fitness-band'],
        description: 'A light fitness band with a colour screen, heart rate, steps and sleep. Water resistant for the gym and a walk in the rain.',
        highlights: ['Colour screen', 'Heart rate, steps, sleep', 'Up to 14 days battery'],
        tags: ['fitness band'],
        ...single(3499, 'BT-FB-HR', 24, { compareAtPrice: 3999 }),
        lowStockThreshold: 4,
      },
      {
        slug: 'minimal-white-silicone-watch', title: 'Minimal White Silicone Watch', category: 'analogue-watches', channels: 'both', images: ['white-silicone'],
        description: 'A light all-white watch with a soft silicone strap and a dial with no numbers at all. Easy to wear every day.',
        highlights: ['White silicone strap', 'Minimal dial', 'Quartz movement'],
        tags: ['watch', 'minimal', 'white'],
        ...single(3999, 'BT-WS-001', 12),
        lowStockThreshold: 3,
      },
      {
        slug: 'genuine-leather-watch-strap', title: 'Genuine Leather Watch Strap', category: 'straps', channels: 'both', images: ['leather-strap'],
        description: 'Black genuine leather with white stitching and quick-release pins: change it yourself in a minute, no tools. Choose the width of your watch.',
        highlights: ['Genuine leather', 'Quick-release pins', '18, 20 or 22 mm'],
        tags: ['strap', 'leather'],
        options: [{ name: 'Width', values: ['18 mm', '20 mm', '22 mm'] }],
        variants: [v(['18 mm'], 1499, 'BT-ST-18', 9), v(['20 mm'], 1499, 'BT-ST-20', 16), v(['22 mm'], 1599, 'BT-ST-22', 7)],
        lowStockThreshold: 3,
      },
    ],
    discounts: [
      { code: 'TIME10', type: 'percentage', value: 10, minOrderAmount: 5000 },
      { code: 'STRAP200', type: 'fixed_amount', value: 200, minOrderAmount: 1400 },
    ],
    fraud: { codConfirmation: 'flagged', riskRules: { flagOrderValueAbove: 12000, flaggedCities: ['Quetta'], flagReturnsAtLeast: 1 } },
    article: {
      slug: 'choosing-the-right-strap-width', title: 'Choosing the right strap width', cover: 'leather-strap', excerpt: 'Measure once, and your new strap fits the first time.', tags: ['guide', 'straps'],
      content: '## Measure between the lugs\n\nThe strap width is the gap between the two lugs of the case, in millimetres. Most men\'s watches are 20 or 22 mm, most women\'s 16 or 18 mm.\n\n## Check the old strap\n\nMany straps have the width printed on the back, near the buckle.\n\n## Quick-release pins\n\nOur straps have a small lever on each pin: slide it and the strap comes off, no tools.\n\nNot sure? Bring the watch to the counter in Saddar and we will fit it for you.\n\n' + EXAMPLE_LABEL,
    },
    page: { slug: 'warranty', title: 'Warranty and battery changes', body: '## Warranty\n\nEvery analogue watch has a one-year warranty on the movement from the day it is delivered. Straps, glass and water damage are not covered.\n\n## Battery changes\n\nBattery changes are free for one year at our Saddar counter. Smartwatches and bands charge by USB.\n\n' + EXAMPLE_LABEL },
    contact: [
      { customer: 3, message: 'Can you engrave a name on the back of the Karachi Classic? It is a gift.', reply: 'Yes, engraving on the case back is free for up to 20 letters. Write the name in the order note.' },
      { customer: 7, message: 'Does the smartwatch work with an iPhone?', reply: null },
    ],
    ticket: { subject: 'How do I see counter sales and online orders together?', message: 'I sell at the counter with POS and online. Where can I see the totals of both channels for one day?' },
  },
]);

export const storeByKey = (key) => STORES.find((store) => store.key === key) ?? null;

/** What invented shoppers wrote after delivery, by store; the planner cycles through them. Rating 1 to 5, title optional. */
export const REVIEWS = Object.freeze({
  'bilal-basics': [
    [5, 'Still soft after many washes', 'Bought these two months ago and they have not lost their shape. The rib stays up all day.'],
    [5, 'Lovely gift', 'Sent the sock basket to my sister in Lahore. It arrived well packed and the card was handwritten.'],
    [4, null, 'Good quality cotton, the colour is exactly as in the picture. Delivery took four days.'],
    [5, 'Comfortable', 'Wire-free and really comfortable for the whole day. Ordering another size for my mother.'],
    [3, 'Runs a little small', 'Nice socks but they are snug on me. Next time I will take the bigger size.'],
    [5, null, 'Warm and soft, perfect for Murree. Packed neatly with a thank-you note.'],
  ],
  'bilal-beauty': [
    [5, 'My new everyday shade', 'Rose Nude is the perfect my-lips-but-better colour. It stayed on through lunch.'],
    [4, 'Good for humidity', 'Does not slide off in Karachi weather. I wish the bottle was a little bigger.'],
    [5, 'Skin feels calm', 'Using the serum every morning for three weeks and my skin looks brighter.'],
    [5, null, 'The shade advice on WhatsApp was spot on. Warm Beige matches perfectly.'],
    [3, 'Nice but strong smell', 'The product works well but the smell is a bit strong for me.'],
    [4, 'Soft brushes', 'Brushes are soft and did not shed after washing. Good value.'],
  ],
  'bilal-attar': [
    [5, 'Lasts all day', 'One swipe in the morning and I can still smell it at night. Will order the 12 ml next.'],
    [5, 'Beautiful gift', 'The gift chest looked even better in person. My father loved it.'],
    [4, null, 'Very nice rose, soft and fresh. Packing was secure, nothing leaked.'],
    [5, 'Real oud', 'Smoky and sweet, exactly like the oud my grandfather used to wear.'],
    [3, 'Good but light', 'Pleasant musk but it stays very close to the skin. I expected it to be stronger.'],
    [5, null, 'Ordered before Eid and it arrived in two days in Karachi. Thank you!'],
  ],
  'bilal-time': [
    [5, 'Looks expensive', 'The ivory dial looks much more expensive than the price. Strap is soft from day one.'],
    [5, 'Checked and set', 'Arrived set to the right time, in a proper box. Great service.'],
    [4, null, 'Good fitness band for the price. Battery lasts about ten days for me.'],
    [5, 'Perfect fit', 'Asked for the 20 mm strap and it fitted my watch perfectly. Quick-release is easy.'],
    [3, 'Nice but heavy', 'Good watch but heavier than I expected. My son likes it though.'],
    [5, null, 'Engraving on the back came out beautifully. A perfect gift.'],
  ],
});

/** Alt text of every picture, by store and file key. Written for a person who cannot see the photo. */
export const ALT_TEXT = Object.freeze({
  'bilal-basics': {
    'ribbed-green': 'A pair of bottle green ribbed crew socks laid flat on a pale mint background',
    'ribbed-mustard': 'A pair of mustard yellow ribbed crew socks laid flat on a yellow background',
    'ankle-trio': 'Three textured ankle socks in grey, plum and yellow in a row on white',
    'grey-everyday': 'A pair of light grey ribbed socks on black fabric beside white trainers',
    'lace-wool': 'A pair of charcoal hand-knit wool socks with a lace pattern on a white sheet',
    'cream-knit': 'A cream hand-knit sock with embroidered red flowers on a checked cloth',
    'gift-basket': 'Rolled socks in mustard, oat and sand inside a round knitted basket, seen from above',
    bralette: 'A blush pink ribbed cotton brief beside a white flower on linen',
    'bralette-2': 'A blush pink ribbed cotton bralette on linen beside a wooden comb',
    'bralette-3': 'A blush pink ribbed bralette laid on a bed beside an open notebook',
    'lace-bra': 'Two floral lace underwire bras, one nude and one mocha, on a wooden table and white blanket',
    about: 'A stack of folded knitwear in cream, pink and mustard',
    logo: 'Bilal Basics logo: the letters BB',
  },
  'bilal-beauty': {
    lipstick: 'Four lipsticks in nude, red, berry and mauve shades standing in a row',
    'lipstick-2': 'Three open lipsticks lying on black and white marble',
    foundation: 'A liquid foundation bottle, a sponge and a concealer stick on a peach and white set',
    'vitc-serum': 'Three amber and clear dropper bottles of serum on a white cloth in soft sunlight',
    'rosehip-oil': 'A dropper bottle of face oil on a wooden stand with leaf shadows',
    'face-wash': 'A white tube of face wash lying on a folded white towel',
    moisturiser: 'A round white jar of moisturiser with a gold lid on a beige background',
    'night-cream': 'A frosted glass jar of night cream on a linen cloth beside dried lavender',
    eyeshadow: 'Close view of an eyeshadow palette in rose, copper and brown shades',
    'nail-polish': 'Two black nail polish bottles with their brushes on a white block',
    'brush-set': 'Four makeup brushes with wooden handles standing on white',
    powder: 'An open compact of pressed powder on a pink background',
    hero: 'Foundation, concealer and a powder compact on a peach and white set',
    about: 'An open makeup case with rows of eyeshadow colours',
    logo: 'Bilal Beauty logo: the letters BB',
  },
  'bilal-attar': {
    'amber-rollon': 'A small roll-on bottle of amber attar against a warm blurred background',
    'rose-attar': 'A small crystal attar bottle with a gold cap on red silk',
    'mukhallat-duo': 'Two small attar bottles with gold caps on white blocks against linen',
    'cambodi-oud': 'Small black-capped oud oil bottles on stone blocks, one with a handwritten Arabic label',
    'black-musk': 'Small black-capped attar bottles on stone blocks with dried flowers behind',
    'gift-chest': 'Gold-capped attar bottles in an open carved wooden chest',
    'gift-chest-2': 'Close view of a gold attar bottle resting on a carved wooden chest',
    'amber-edp': 'A perfume bottle and two small jars casting long shadows on amber paper',
    'oud-edp': 'A clear perfume bottle with a blank label and a bronze cap on white',
    'bakhoor-burner': 'A gold goblet-shaped bakhoor burner with smoke rising',
    'wooden-burner': 'A carved wooden incense burner with smoke rising against green',
    'crystal-decanter': 'A tall hand-blown glass attar decanter with gold detail on white',
    hero: 'Rows of small attar bottles glowing in warm light',
    about: 'Small glass bottles of oils and dried flowers on a marble counter',
    logo: 'Bilal Attar and Perfumes logo: the letters BA',
  },
  'bilal-time': {
    'ivory-leather': 'A watch with an ivory dial and burgundy leather strap on a piece of bark',
    'midnight-black': 'A black analogue watch with silver hands on black fabric',
    'steel-chrono': 'A steel chronograph watch with a black dial on a dark leather strap',
    'square-smartwatch': 'A black square smartwatch showing the time on dark fabric',
    'slim-band': 'A slim black rectangular smart band standing in low light',
    'fitness-band': 'A black fitness band with a colour screen showing the time',
    'white-silicone': 'A white minimal watch with a silicone strap on a grey background',
    'leather-strap': 'A black leather watch strap with white stitching on brown suede',
    logo: 'Bilal Time logo: the letters BT',
  },
});

/** Every picture a store uses (products, hero, About, categories, blog cover, logo), each once. */
export function pictureKeysOf(store) {
  const keys = new Set();
  for (const product of store.products) {
    for (const key of product.images) keys.add(key);
    for (const variant of product.variants ?? []) if (variant.image) keys.add(variant.image);
  }
  keys.add(store.hero.image);
  keys.add(store.aboutImage);
  for (const category of store.categories) keys.add(category.banner);
  keys.add(store.article.cover);
  keys.add(store.logo);
  return [...keys];
}

/** The file name of a picture: logos are PNG (a favicon must be PNG or WebP and square), photos WebP. */
export const pictureFile = (key) => (key === 'logo' ? 'logo.png' : key + '.webp');
