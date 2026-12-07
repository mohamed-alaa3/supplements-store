const mongoose = require('mongoose');
const slugify = require('slugify');
const { randomInt } = require('../rng');

/**
 * Each entry describes one Product plus the variants it should get.
 * `variants` entries are combined with `basePrice` via `priceMultiplier`
 * (defaults to 1) to produce ProductVariant.price. The first variant is
 * always the default/cheapest reference variant.
 *
 * category / brand are looked up by name against catalog.js's output, so
 * renaming a category there only requires updating one place.
 */
const BLUEPRINTS = [
  // ---------------------------------------------------------------- Whey Protein
  {
    nameEn: 'Gold Standard 100% Whey', nameAr: 'جولد ستاندرد 100% واي', category: 'Whey Protein', brand: 'Optimum Nutrition',
    image: 'on-gold-standard-whey', productType: 'protein', basePrice: 3650, tags: ['whey', 'protein', 'muscle'], featured: true, bestSeller: true,
    sale: { compareMultiplier: 1.15 }, productDiscount: { type: 'percentage', value: 10 },
    blurbEn: "24g of blended whey protein with 5.5g of naturally occurring BCAAs per serving — the world's best-selling whey for muscle support and recovery.",
    blurbAr: '24 جرام بروتين واي و5.5 جرام BCAA طبيعية في كل سكوب — الواي الأكثر مبيعًا في العالم لبناء العضلات والاستشفاء.',
    variants: [
      { flavor: 'Extreme Milk Chocolate', sizeLabel: '2lb (907g)', servings: 28, weightGrams: 907 },
      { flavor: 'Extreme Milk Chocolate', sizeLabel: '5lb (2.27kg)', servings: 73, weightGrams: 2270, priceMultiplier: 2.2 },
      { flavor: 'Double Rich Chocolate', sizeLabel: '5lb (2.27kg)', servings: 73, weightGrams: 2270, priceMultiplier: 2.2 },
      { flavor: 'Vanilla Ice Cream', sizeLabel: '2lb (907g)', servings: 28, weightGrams: 907 }
    ]
  },
  {
    nameEn: 'ISO100 Hydrolyzed Whey Isolate', nameAr: 'آيزو 100 واي أيزوليت متحلل', category: 'Whey Protein', brand: 'Dymatize',
    image: 'dymatize-iso100', productType: 'protein', basePrice: 4950, tags: ['whey', 'isolate', 'hydrolyzed'], featured: true, bestSeller: true,
    blurbEn: '25g of fast-digesting hydrolyzed whey isolate, 5.5g BCAAs and under 1g of sugar per serving. Gluten free.',
    blurbAr: '25 جرام واي أيزوليت متحلل سريع الامتصاص و5.5 جرام BCAA وأقل من جرام سكر في الحصة. خالٍ من الجلوتين.',
    variants: [
      { flavor: 'Gourmet Chocolate', sizeLabel: '5lb (2.3kg)', servings: 71, weightGrams: 2300 },
      { flavor: 'Chocolate Peanut Butter', sizeLabel: '5lb (2.3kg)', servings: 71, weightGrams: 2300 },
      { flavor: 'Gourmet Vanilla', sizeLabel: '1.6lb (725g)', servings: 20, weightGrams: 725, priceMultiplier: 0.4 }
    ]
  },
  {
    nameEn: 'Nitro-Tech Whey Gold', nameAr: 'نيترو تك واي جولد', category: 'Whey Protein', brand: 'MuscleTech',
    image: 'muscletech-nitro-tech', productType: 'protein', basePrice: 4200, tags: ['whey', 'peptides', 'isolate'], bestSeller: true,
    sale: { compareMultiplier: 1.12 }, productDiscount: { type: 'fixed', value: 300 },
    blurbEn: 'Whey peptides and isolate as the primary sources — 24g protein and 5.5g BCAAs per scoop with a smooth, gourmet taste.',
    blurbAr: 'ببتيدات وأيزوليت واي كمصدر أساسي — 24 جرام بروتين و5.5 جرام BCAA في السكوب بطعم غني.',
    variants: [
      { flavor: 'Double Rich Chocolate', sizeLabel: '5.5lb (2.5kg)', servings: 76, weightGrams: 2500 },
      { flavor: 'French Vanilla Creme', sizeLabel: '5.5lb (2.5kg)', servings: 76, weightGrams: 2500 }
    ]
  },
  {
    nameEn: 'ISO-XP 100% Whey Isolate', nameAr: 'آيزو إكس بي 100% واي أيزوليت', category: 'Whey Protein', brand: 'Applied Nutrition',
    image: 'applied-iso-xp', productType: 'protein', basePrice: 3900, tags: ['whey', 'isolate', 'low-sugar'], featured: true,
    blurbEn: '100% whey protein isolate, 89% protein content per serving, low in fat and sugar — Informed-Sport certified.',
    blurbAr: 'واي أيزوليت 100% بنسبة بروتين 89% في الحصة، قليل الدهون والسكر — معتمد من Informed-Sport.',
    variants: [
      { flavor: 'Café Latte', sizeLabel: '1.8kg', servings: 72, weightGrams: 1800 },
      { flavor: 'Choco Bueno', sizeLabel: '1.8kg', servings: 72, weightGrams: 1800 },
      { flavor: 'Choco Peanut', sizeLabel: '1kg', servings: 40, weightGrams: 1000, priceMultiplier: 0.6 }
    ]
  },
  {
    nameEn: 'Iso Whey Zero', nameAr: 'آيزو واي زيرو', category: 'Whey Protein', brand: 'BioTechUSA',
    image: 'biotech-iso-whey-zero', productType: 'protein', basePrice: 3400, tags: ['whey', 'isolate', 'lactose-free'],
    blurbEn: 'Premium whey isolate with added L-glutamine and BCAAs. Lactose-free, gluten-free and sugar-free.',
    blurbAr: 'واي أيزوليت فاخر مضاف إليه جلوتامين وBCAA. خالٍ من اللاكتوز والجلوتين والسكر.',
    variants: [
      { flavor: 'Chocolate', sizeLabel: '2.27kg', servings: 90, weightGrams: 2270 },
      { flavor: 'Vanilla', sizeLabel: '908g', servings: 36, weightGrams: 908, priceMultiplier: 0.45 }
    ]
  },
  {
    nameEn: 'Impact Whey Protein', nameAr: 'إمباكت واي بروتين', category: 'Whey Protein', brand: 'Myprotein',
    image: 'myprotein-impact-whey', productType: 'protein', basePrice: 2350, tags: ['whey', 'value', 'beginner'], bestSeller: true,
    blurbEn: '21g of high-quality whey protein per serving at an everyday price — the go-to protein for beginners.',
    blurbAr: '21 جرام بروتين واي عالي الجودة في الحصة بسعر مناسب — الاختيار المثالي للمبتدئين.',
    variants: [
      { flavor: 'Natural Chocolate', sizeLabel: '1kg', servings: 40, weightGrams: 1000 },
      { flavor: 'Salted Caramel', sizeLabel: '1kg', servings: 40, weightGrams: 1000 },
      { flavor: 'Natural Chocolate', sizeLabel: '2.5kg', servings: 100, weightGrams: 2500, priceMultiplier: 2.25 }
    ]
  },
  {
    nameEn: '100% Whey Isolate', nameAr: '100% واي أيزوليت', category: 'Whey Protein', brand: 'Scitec Nutrition',
    image: 'scitec-whey-isolate', productType: 'protein', basePrice: 4100, tags: ['whey', 'isolate', 'cfm'],
    sale: { compareMultiplier: 1.18 }, productDiscount: { type: 'percentage', value: 15 },
    blurbEn: 'Cross-flow micro-filtered whey isolate with 25g protein per serving and virtually no fat.',
    blurbAr: 'واي أيزوليت مفلتر بتقنية CFM يحتوي 25 جرام بروتين في الحصة وتقريبًا بدون دهون.',
    variants: [
      { flavor: 'Chocolate', sizeLabel: '2kg', servings: 80, weightGrams: 2000 },
      { flavor: 'Vanilla', sizeLabel: '2kg', servings: 80, weightGrams: 2000 }
    ]
  },
  {
    nameEn: 'Syntha-6 Edge', nameAr: 'سينثا 6 إيدج', category: 'Whey Protein', brand: 'BSN',
    image: 'bsn-syntha-6', productType: 'protein', basePrice: 3300, tags: ['protein-blend', 'taste', 'casein'],
    blurbEn: 'A milkshake-tasting blend of whey, milk and casein proteins — 24g protein with only 4g of sugar.',
    blurbAr: 'مزيج من الواي والكازين وبروتين اللبن بطعم الميلك شيك — 24 جرام بروتين و4 جرام سكر فقط.',
    variants: [
      { flavor: 'Strawberry Milkshake', sizeLabel: '1.78kg', servings: 48, weightGrams: 1780 },
      { flavor: 'Chocolate Milkshake', sizeLabel: '1.78kg', servings: 48, weightGrams: 1780 }
    ]
  },
  {
    nameEn: 'R1 Whey Blend', nameAr: 'آر 1 واي بلند', category: 'Whey Protein', brand: 'Rule 1',
    image: 'rule1-whey-blend', productType: 'protein', basePrice: 3550, tags: ['whey', 'clean-label'], featured: true,
    blurbEn: '24g of pure whey isolate and concentrate per scoop, no amino spiking and no fillers.',
    blurbAr: '24 جرام من الواي أيزوليت والكونسنتريت في السكوب، بدون أي إضافات أو أحماض أمينية مضافة للتلاعب.',
    variants: [
      { flavor: 'Chocolate Fudge', sizeLabel: '5lb (2.27kg)', servings: 68, weightGrams: 2270 },
      { flavor: 'Vanilla Ice Cream', sizeLabel: '5lb (2.27kg)', servings: 68, weightGrams: 2270 }
    ]
  },
  {
    nameEn: 'Gold Whey', nameAr: 'جولد واي', category: 'Whey Protein', brand: 'Kevin Levrone',
    image: 'levrone-gold-whey', productType: 'protein', basePrice: 2650, tags: ['whey', 'value'],
    sale: { compareMultiplier: 1.15 }, productDiscount: { type: 'fixed', value: 200 },
    blurbEn: 'Signature Series whey concentrate with 23g protein per serving and added digestive enzymes.',
    blurbAr: 'واي كونسنتريت من سلسلة Signature بنسبة 23 جرام بروتين في الحصة مع إنزيمات هاضمة.',
    variants: [
      { flavor: 'Chocolate', sizeLabel: '2kg', servings: 66, weightGrams: 2000 },
      { flavor: 'Cookies & Cream', sizeLabel: '2kg', servings: 66, weightGrams: 2000 }
    ]
  },

  // -------------------------------------------------------------- Weight Gainer
  {
    nameEn: 'Serious Mass', nameAr: 'سيريس ماس', category: 'Weight Gainer', brand: 'Optimum Nutrition',
    image: 'on-serious-mass', productType: 'protein', basePrice: 3850, tags: ['gainer', 'bulk', 'calories'], featured: true, bestSeller: true,
    sale: { compareMultiplier: 1.15 }, productDiscount: { type: 'percentage', value: 10 },
    blurbEn: '1,250 calories and 50g of protein per serving, plus creatine and glutamine for serious size gains.',
    blurbAr: '1250 سعرة و50 جرام بروتين في الحصة، مع كرياتين وجلوتامين لزيادة الوزن والكتلة العضلية.',
    variants: [
      { flavor: 'Chocolate', sizeLabel: '6lb (2.72kg)', servings: 8, weightGrams: 2720 },
      { flavor: 'Chocolate', sizeLabel: '12lb (5.45kg)', servings: 16, weightGrams: 5450, priceMultiplier: 1.85 },
      { flavor: 'Vanilla', sizeLabel: '6lb (2.72kg)', servings: 8, weightGrams: 2720 }
    ]
  },
  {
    nameEn: 'Mutant Mass', nameAr: 'ميوتانت ماس', category: 'Weight Gainer', brand: 'Mutant',
    image: 'mutant-mass', productType: 'protein', basePrice: 3200, tags: ['gainer', 'hardgainer'],
    blurbEn: 'Over 1,100 calories and 56g of protein per serving from a multi-source protein and complex-carb matrix.',
    blurbAr: 'أكثر من 1100 سعرة و56 جرام بروتين في الحصة من مصادر بروتين متعددة وكربوهيدرات معقدة.',
    variants: [
      { flavor: 'Triple Chocolate', sizeLabel: '6.8kg', servings: 16, weightGrams: 6800 },
      { flavor: 'Cookies & Cream', sizeLabel: '6.8kg', servings: 16, weightGrams: 6800 }
    ]
  },

  // -------------------------------------------------------------------- Creatine
  {
    nameEn: 'Creatine Monohydrate Micronized', nameAr: 'كرياتين مونوهيدرات ميكرونايزد', category: 'Creatine', brand: 'Applied Nutrition',
    image: 'applied-creatine', productType: 'supplement', basePrice: 1150, tags: ['creatine', 'strength'], featured: true, bestSeller: true,
    blurbEn: '100% micronized creatine monohydrate, 3g per serving — proven to increase physical performance in high-intensity training.',
    blurbAr: 'كرياتين مونوهيدرات ميكرونايزد 100%، 3 جرام في الحصة — مثبت علميًا لرفع الأداء في التمارين عالية الشدة.',
    variants: [
      { flavor: 'Unflavored', sizeLabel: '250g', servings: 83, weightGrams: 250 },
      { flavor: 'Unflavored', sizeLabel: '500g', servings: 166, weightGrams: 500, priceMultiplier: 1.7 }
    ]
  },
  {
    nameEn: 'Impact Creatine', nameAr: 'إمباكت كرياتين', category: 'Creatine', brand: 'Myprotein',
    image: 'myprotein-creatine', productType: 'supplement', basePrice: 950, tags: ['creatine', 'value'],
    blurbEn: 'Pure creatine monohydrate powder, unflavoured and easy to mix into any shake.',
    blurbAr: 'بودرة كرياتين مونوهيدرات نقية بدون نكهة وسهلة الذوبان في أي مشروب.',
    variants: [
      { flavor: 'Unflavored', sizeLabel: '250g', servings: 83, weightGrams: 250 },
      { flavor: 'Unflavored', sizeLabel: '500g', servings: 166, weightGrams: 500, priceMultiplier: 1.75 }
    ]
  },
  {
    nameEn: 'Gold Creatine', nameAr: 'جولد كرياتين', category: 'Creatine', brand: 'Kevin Levrone',
    image: 'levrone-gold-creatine', productType: 'supplement', basePrice: 1050, tags: ['creatine', 'strength'],
    sale: { compareMultiplier: 1.2 }, productDiscount: { type: 'percentage', value: 15 },
    blurbEn: 'Pure creatine monohydrate from the Gold line to support strength, power and training volume.',
    blurbAr: 'كرياتين مونوهيدرات نقي من سلسلة Gold لدعم القوة والانفجار وحجم التمرين.',
    variants: [{ flavor: 'Unflavored', sizeLabel: '300g', servings: 60, weightGrams: 300 }]
  },
  {
    nameEn: 'CreaKong', nameAr: 'كرياكونج', category: 'Creatine', brand: 'Mutant',
    image: 'mutant-creakong', productType: 'supplement', basePrice: 1250, tags: ['creatine', 'blend'],
    blurbEn: 'An advanced multi-creatine blend for strength, size and power — no loading phase required.',
    blurbAr: 'تركيبة كرياتين متقدمة متعددة الأنواع للقوة والحجم — بدون حاجة لمرحلة تحميل.',
    variants: [{ flavor: 'Unflavored', sizeLabel: '249g', servings: 30, weightGrams: 249 }]
  },

  // ----------------------------------------------------- Energy & Performance
  {
    nameEn: 'ABE Ultimate Pre-Workout', nameAr: 'إيه بي إي بري ووركاوت', category: 'Energy & Performance', brand: 'Applied Nutrition',
    image: 'applied-abe', productType: 'preworkout', basePrice: 1650, tags: ['pre-workout', 'energy', 'pump'], featured: true, bestSeller: true,
    sale: { compareMultiplier: 1.2 }, productDiscount: { type: 'percentage', value: 15 },
    blurbEn: 'All Black Everything — citrulline, beta-alanine, creatine and 200mg caffeine for explosive energy and pumps.',
    blurbAr: 'All Black Everything — سيترولين وبيتا ألانين وكرياتين و200 مجم كافيين لطاقة وضخ عضلي قوي.',
    variants: [
      { flavor: 'Fruit Punch', sizeLabel: '375g', servings: 30, weightGrams: 375 },
      { flavor: 'Cherry Cola', sizeLabel: '375g', servings: 30, weightGrams: 375 },
      { flavor: 'Tropical Vibes', sizeLabel: '375g', servings: 30, weightGrams: 375 }
    ]
  },
  {
    nameEn: 'Outlift Clinical', nameAr: 'آوت ليفت كلينيكال', category: 'Energy & Performance', brand: 'Nutrex Research',
    image: 'nutrex-outlift', productType: 'preworkout', basePrice: 1950, tags: ['pre-workout', 'clinical', 'pump'],
    blurbEn: 'Clinically dosed all-in-one pre-workout with 8g citrulline, 3.2g beta-alanine and 2g BCAAs.',
    blurbAr: 'بري ووركاوت شامل بجرعات علمية: 8 جرام سيترولين و3.2 جرام بيتا ألانين و2 جرام BCAA.',
    variants: [{ flavor: 'Blueberry Lemonade', sizeLabel: '502g', servings: 20, weightGrams: 502 }]
  },
  {
    nameEn: 'Essential Amino Energy', nameAr: 'إسينشال أمينو إنرجي', category: 'Energy & Performance', brand: 'Optimum Nutrition',
    image: 'on-amino-energy', productType: 'preworkout', basePrice: 1450, tags: ['energy', 'amino', 'caffeine'], bestSeller: true,
    blurbEn: '5g of amino acids plus 100mg of caffeine from natural sources — energy anytime, before training or as an afternoon boost.',
    blurbAr: '5 جرام أحماض أمينية و100 مجم كافيين طبيعي — طاقة في أي وقت قبل التمرين أو خلال اليوم.',
    variants: [
      { flavor: 'Blueberry Lemonade', sizeLabel: '270g', servings: 30, weightGrams: 270 },
      { flavor: 'Watermelon', sizeLabel: '270g', servings: 30, weightGrams: 270 }
    ]
  },

  // --------------------------------------------------------------- Amino Acids
  {
    nameEn: 'Xtend Original BCAA', nameAr: 'إكستند أوريجينال BCAA', category: 'Amino Acids', brand: 'Xtend',
    image: 'xtend-bcaa', productType: 'amino', basePrice: 1550, tags: ['bcaa', 'recovery', 'electrolytes'], featured: true, bestSeller: true,
    blurbEn: '7g of BCAAs in the 2:1:1 ratio with electrolytes — zero sugar, zero carbs, zero calories.',
    blurbAr: '7 جرام BCAA بنسبة 2:1:1 مع إلكتروليتات — بدون سكر أو كربوهيدرات أو سعرات.',
    variants: [
      { flavor: 'Italian Blood Orange', sizeLabel: '30 servings', servings: 30 },
      { flavor: 'Watermelon Explosion', sizeLabel: '30 servings', servings: 30 },
      { flavor: 'Mango Madness', sizeLabel: '90 servings', servings: 90, priceMultiplier: 2.6 }
    ]
  },
  {
    nameEn: 'BCAA + Glutamine Xpress', nameAr: 'BCAA + جلوتامين إكسبريس', category: 'Amino Acids', brand: 'Scitec Nutrition',
    image: 'scitec-bcaa-glutamine', productType: 'amino', basePrice: 1250, tags: ['bcaa', 'glutamine', 'recovery'],
    sale: { compareMultiplier: 1.15 }, productDiscount: { type: 'fixed', value: 100 },
    blurbEn: 'Fast-mixing BCAA and L-glutamine powder to support recovery during and after training.',
    blurbAr: 'بودرة BCAA وجلوتامين سريعة الذوبان لدعم الاستشفاء أثناء وبعد التمرين.',
    variants: [
      { flavor: 'Lime', sizeLabel: '600g', servings: 50, weightGrams: 600 },
      { flavor: 'Apple', sizeLabel: '600g', servings: 50, weightGrams: 600 }
    ]
  },

  // ---------------------------------------------------------- Hydration & Energy
  {
    nameEn: 'GO Electrolyte', nameAr: 'جو إلكتروليت', category: 'Hydration & Energy', brand: 'Science in Sport',
    image: 'sis-go-electrolyte', productType: 'hydration', basePrice: 1350, tags: ['electrolytes', 'endurance'], featured: true,
    blurbEn: 'Isotonic energy and electrolyte drink powder — 36g carbs plus sodium to fuel long sessions.',
    blurbAr: 'بودرة مشروب أيزوتونيك للطاقة والإلكتروليت — 36 جرام كربوهيدرات مع صوديوم للتمارين الطويلة.',
    variants: [
      { flavor: 'Lemon & Lime', sizeLabel: '500g', servings: 13, weightGrams: 500 },
      { flavor: 'Tropical', sizeLabel: '500g', servings: 13, weightGrams: 500 }
    ]
  },
  {
    nameEn: 'ZERO Electrolyte Tablets', nameAr: 'أقراص زيرو إلكتروليت', category: 'Hydration & Energy', brand: 'High5',
    image: 'high5-zero', productType: 'hydration', basePrice: 320, tags: ['electrolytes', 'tablets', 'zero-sugar'], bestSeller: true,
    blurbEn: 'Drop a tablet in 500ml of water for a refreshing, sugar-free electrolyte drink. 20 tablets per tube.',
    blurbAr: 'قرص واحد في 500 مل ماء لمشروب إلكتروليت منعش بدون سكر. 20 قرص في الأنبوب.',
    variants: [
      { flavor: 'Citrus', sizeLabel: '20 tablets', servings: 20 },
      { flavor: 'Berry', sizeLabel: '20 tablets', servings: 20 }
    ]
  },
  {
    nameEn: 'Powerade Mountain Blast', nameAr: 'باوريد ماونتن بلاست', category: 'Hydration & Energy', brand: 'Powerade',
    image: 'powerade-mountain-blast', productType: 'hydration', basePrice: 45, tags: ['sports-drink', 'ready-to-drink'],
    blurbEn: 'Ready-to-drink isotonic sports drink with electrolytes to help you stay hydrated.',
    blurbAr: 'مشروب رياضي أيزوتونيك جاهز للشرب بالإلكتروليتات للحفاظ على الترطيب.',
    variants: [
      { flavor: 'Mountain Blast', sizeLabel: '500ml', weightGrams: 500 },
      { flavor: 'Mountain Blast', sizeLabel: 'Pack of 12', weightGrams: 6000, priceMultiplier: 11 }
    ]
  },

  // ---------------------------------------------------------------------- Vitamins
  {
    nameEn: 'Opti-Men Multivitamin', nameAr: 'أوبتي مين ملتي فيتامين', category: 'Vitamins', brand: 'Optimum Nutrition',
    image: 'on-opti-men', productType: 'vitamin', basePrice: 1450, tags: ['multivitamin', 'men'], featured: true, bestSeller: true,
    blurbEn: 'Over 75 active ingredients — vitamins, minerals, amino acids and botanicals designed for active men.',
    blurbAr: 'أكثر من 75 مكونًا فعالًا — فيتامينات ومعادن وأحماض أمينية ومستخلصات نباتية مصممة للرجال الرياضيين.',
    variants: [{ sizeLabel: '90 tablets', servings: 30 }, { sizeLabel: '150 tablets', servings: 50, priceMultiplier: 1.5 }]
  },
  {
    nameEn: 'Centrum Men', nameAr: 'سنتروم للرجال', category: 'Vitamins', brand: 'Centrum',
    image: 'centrum-men', productType: 'vitamin', basePrice: 950, tags: ['multivitamin', 'daily'],
    blurbEn: 'Complete daily multivitamin for men with vitamins A, C, D, E and B-complex.',
    blurbAr: 'ملتي فيتامين يومي متكامل للرجال يحتوي على فيتامين A وC وD وE ومجموعة B.',
    variants: [{ sizeLabel: '200 tablets', servings: 200 }]
  },
  {
    nameEn: 'Vitamin D-3 2,000 IU', nameAr: 'فيتامين د3 2000 وحدة', category: 'Vitamins', brand: 'NOW Foods',
    image: 'now-vitamin-d3', productType: 'vitamin', basePrice: 650, tags: ['vitamin-d', 'immunity', 'bones'], bestSeller: true,
    blurbEn: 'High-potency vitamin D-3 softgels to support bones, teeth and immune function.',
    blurbAr: 'كبسولات فيتامين د3 عالية التركيز لدعم العظام والأسنان والمناعة.',
    variants: [{ sizeLabel: '120 softgels', servings: 120 }, { sizeLabel: '240 softgels', servings: 240, priceMultiplier: 1.7 }]
  },
  {
    nameEn: 'Vitamin D3 5,000 IU', nameAr: 'فيتامين د3 5000 وحدة', category: 'Vitamins', brand: 'Solgar',
    image: 'solgar-vitamin-d3', productType: 'vitamin', basePrice: 850, tags: ['vitamin-d', 'high-dose'],
    sale: { compareMultiplier: 1.2 }, productDiscount: { type: 'percentage', value: 10 },
    blurbEn: "125mcg (5,000 IU) of vitamin D3 per softgel in Solgar's signature amber glass bottle.",
    blurbAr: '125 ميكروجرام (5000 وحدة) فيتامين د3 في الكبسولة، في عبوة سولجار الزجاجية الشهيرة.',
    variants: [{ sizeLabel: '100 softgels', servings: 100 }]
  },
  {
    nameEn: 'Vitamin C 500mg', nameAr: 'فيتامين سي 500 مجم', category: 'Vitamins', brand: 'Solgar',
    image: 'solgar-vitamin-c', productType: 'vitamin', basePrice: 750, tags: ['vitamin-c', 'immunity'],
    blurbEn: 'Vegan vitamin C capsules to support the immune system and normal collagen formation.',
    blurbAr: 'كبسولات فيتامين سي نباتية لدعم المناعة وتكوين الكولاجين الطبيعي.',
    variants: [{ sizeLabel: '100 capsules', servings: 100 }]
  },
  {
    nameEn: 'Omega-3 Molecularly Distilled', nameAr: 'أوميجا 3 مقطّر جزيئيًا', category: 'Vitamins', brand: 'NOW Foods',
    image: 'now-omega-3', productType: 'vitamin', basePrice: 1100, tags: ['omega-3', 'heart-health'], featured: true,
    blurbEn: '180 EPA / 120 DHA per softgel — molecularly distilled fish oil for heart and brain health.',
    blurbAr: '180 EPA و120 DHA في الكبسولة — زيت سمك مقطّر جزيئيًا لصحة القلب والمخ.',
    variants: [{ sizeLabel: '100 softgels', servings: 100 }, { sizeLabel: '200 softgels', servings: 200, priceMultiplier: 1.75 }]
  },
  {
    nameEn: 'Fish Oil 1400mg', nameAr: 'زيت السمك 1400 مجم', category: 'Vitamins', brand: "Nature's Bounty",
    image: 'naturesbounty-fish-oil', productType: 'vitamin', basePrice: 980, tags: ['omega-3', 'odor-less'],
    blurbEn: 'Odor-less fish oil softgels delivering 980mg of omega-3s to support heart health.',
    blurbAr: 'كبسولات زيت سمك بدون رائحة توفر 980 مجم أوميجا 3 لدعم صحة القلب.',
    variants: [{ sizeLabel: '39 softgels', servings: 39 }]
  },

  // ----------------------------------------------------------------------- Minerals
  {
    nameEn: 'Magnesium Glycinate', nameAr: 'ماغنسيوم جليسينات', category: 'Minerals', brand: 'NOW Foods',
    image: 'now-magnesium-glycinate', productType: 'mineral', basePrice: 900, tags: ['magnesium', 'sleep', 'recovery'], featured: true, bestSeller: true,
    blurbEn: 'Highly absorbable magnesium bisglycinate to support nervous system function, sleep and muscle recovery.',
    blurbAr: 'ماغنسيوم بيسجليسينات عالي الامتصاص لدعم الجهاز العصبي والنوم واستشفاء العضلات.',
    variants: [{ sizeLabel: '180 tablets', servings: 90 }]
  },
  {
    nameEn: 'Zinc 50mg', nameAr: 'زنك 50 مجم', category: 'Minerals', brand: 'NOW Foods',
    image: 'now-zinc', productType: 'mineral', basePrice: 550, tags: ['zinc', 'immunity'],
    blurbEn: 'Zinc gluconate tablets to support immune function and enzyme activity.',
    blurbAr: 'أقراص زنك جلوكونات لدعم المناعة ونشاط الإنزيمات.',
    variants: [{ sizeLabel: '250 tablets', servings: 250 }]
  },
  {
    nameEn: 'Calcium Magnesium Zinc + D3', nameAr: 'كالسيوم ماغنسيوم زنك + د3', category: 'Minerals', brand: "Nature's Bounty",
    image: 'naturesbounty-cal-mag-zinc', productType: 'mineral', basePrice: 780, tags: ['calcium', 'bone-health'],
    sale: { compareMultiplier: 1.15 }, productDiscount: { type: 'fixed', value: 60 },
    blurbEn: 'Calcium, magnesium and zinc with vitamin D3 to support strong bones and teeth.',
    blurbAr: 'كالسيوم وماغنسيوم وزنك مع فيتامين د3 لدعم قوة العظام والأسنان.',
    variants: [{ sizeLabel: '100 caplets', servings: 33 }]
  },

  // ------------------------------------------------------------------- Healthy Snacks
  {
    nameEn: 'Quest Protein Bar', nameAr: 'كويست بروتين بار', category: 'Healthy Snacks', brand: 'Quest Nutrition',
    image: 'quest-bar', productType: 'snack', basePrice: 145, tags: ['protein-bar', 'low-sugar'], featured: true, bestSeller: true,
    blurbEn: '21g of protein, 1g of sugar and 4g net carbs — the original high-protein bar.',
    blurbAr: '21 جرام بروتين وجرام سكر واحد و4 جرام كربوهيدرات صافية — بروتين بار الأصلي.',
    variants: [
      { flavor: 'Cookies & Cream', sizeLabel: 'Single 60g', weightGrams: 60 },
      { flavor: 'Chocolate Chip Cookie Dough', sizeLabel: 'Single 60g', weightGrams: 60 },
      { flavor: 'Cookies & Cream', sizeLabel: 'Box of 12', weightGrams: 720, priceMultiplier: 11 }
    ]
  },
  {
    nameEn: 'Quest Protein Chips', nameAr: 'كويست بروتين شيبس', category: 'Healthy Snacks', brand: 'Quest Nutrition',
    image: 'quest-chips', productType: 'snack', basePrice: 120, tags: ['protein-chips', 'savory'],
    blurbEn: 'Tortilla-style chips with 18g of protein and only 4g net carbs per bag.',
    blurbAr: 'شيبس على طريقة التورتيلا بـ18 جرام بروتين و4 جرام كربوهيدرات صافية فقط في الكيس.',
    variants: [
      { flavor: 'Nacho Cheese', sizeLabel: 'Single 32g', weightGrams: 32 },
      { flavor: 'Chili Lime', sizeLabel: 'Single 32g', weightGrams: 32 }
    ]
  },
  {
    nameEn: 'Barebells Protein Bar', nameAr: 'بيربلز بروتين بار', category: 'Healthy Snacks', brand: 'Barebells',
    image: 'barebells-bar', productType: 'snack', basePrice: 130, tags: ['protein-bar', 'no-added-sugar'], bestSeller: true,
    sale: { compareMultiplier: 1.15 }, productDiscount: { type: 'percentage', value: 10 },
    blurbEn: '20g of protein with no added sugar — a chocolate-coated bar that tastes like a treat.',
    blurbAr: '20 جرام بروتين بدون سكر مضاف — بار مغطى بالشوكولاتة بطعم الحلويات.',
    variants: [
      { flavor: 'Salty Peanut', sizeLabel: 'Single 55g', weightGrams: 55 },
      { flavor: 'Cookies & Cream', sizeLabel: 'Single 55g', weightGrams: 55 },
      { flavor: 'Salty Peanut', sizeLabel: 'Box of 12', weightGrams: 660, priceMultiplier: 11 }
    ]
  },
  {
    nameEn: 'Carb Killa Protein Bar', nameAr: 'كارب كيلا بروتين بار', category: 'Healthy Snacks', brand: 'Grenade',
    image: 'grenade-carb-killa', productType: 'snack', basePrice: 135, tags: ['protein-bar', 'low-sugar'],
    blurbEn: '20g+ of protein and under 2g of sugar in a layered, chocolate-coated bar.',
    blurbAr: 'أكثر من 20 جرام بروتين وأقل من 2 جرام سكر في بار متعدد الطبقات مغطى بالشوكولاتة.',
    variants: [
      { flavor: 'Gingerbread', sizeLabel: 'Single 60g', weightGrams: 60 },
      { flavor: 'White Chocolate Cookie', sizeLabel: 'Single 60g', weightGrams: 60 }
    ]
  },
  {
    nameEn: 'Layered Protein Bar', nameAr: 'ليرد بروتين بار', category: 'Healthy Snacks', brand: 'Myprotein',
    image: 'myprotein-layered-bar', productType: 'snack', basePrice: 110, tags: ['protein-bar', 'treat'],
    blurbEn: 'Six layers of indulgence with 20g of protein and just 2.4g of sugar.',
    blurbAr: 'ست طبقات من المتعة مع 20 جرام بروتين و2.4 جرام سكر فقط.',
    variants: [{ flavor: 'White Gold', sizeLabel: 'Single 60g', weightGrams: 60 }]
  },
  {
    nameEn: 'Crispy Protein Bar', nameAr: 'كريسبي بروتين بار', category: 'Healthy Snacks', brand: 'Optimum Nutrition',
    image: 'on-protein-bar', productType: 'snack', basePrice: 115, tags: ['protein-bar', 'crispy'],
    blurbEn: 'A crunchy, low-sugar protein bar with 20g of protein — perfect between meals.',
    blurbAr: 'بروتين بار مقرمش قليل السكر بـ20 جرام بروتين — مثالي بين الوجبات.',
    variants: [{ flavor: 'Peanut Butter', sizeLabel: 'Single 65g', weightGrams: 65 }]
  },

  // -------------------------------------------------------------------- Accessories
  {
    nameEn: 'Classic Shaker Bottle 28oz', nameAr: 'شيكر كلاسيك 820 مل', category: 'Accessories', brand: 'BlenderBottle',
    image: 'blender-bottle', productType: 'equipment', basePrice: 450, tags: ['shaker', 'accessory'], bestSeller: true,
    blurbEn: 'The original shaker with the patented BlenderBall wire whisk for lump-free shakes. BPA free.',
    blurbAr: 'الشيكر الأصلي بكرة الخلط BlenderBall الحاصلة على براءة اختراع لمشروب ناعم بدون تكتلات. خالٍ من BPA.',
    variants: [{ sizeLabel: 'Clear / Black' }, { sizeLabel: 'Clear / Blue' }]
  }
];

function shortCode(name) {
  return slugify(name, { lower: true, strict: true }).slice(0, 3).toUpperCase() || 'GEN';
}

function round2(n) {
  return Math.round(n * 100) / 100;
}

/**
 * Builds Products + ProductVariants + ProductImages from BLUEPRINTS, round-
 * robins each product across the three sellers, and assigns
 * featured/best-seller flags either from the blueprint or a light random
 * sprinkle so the "featured=true" / "bestSeller=true" API filters return a
 * believable subset either way.
 */
function generateProducts({ categoryByName, brandByName, sellers }) {
  const usedSlugs = new Set();
  const products = [];
  const variants = [];
  const images = [];

  BLUEPRINTS.forEach((bp, index) => {
    const category = categoryByName[bp.category];
    const brand = brandByName[bp.brand];
    if (!category) throw new Error(`Unknown category "${bp.category}" for product "${bp.nameEn}"`);
    if (!brand) throw new Error(`Unknown brand "${bp.brand}" for product "${bp.nameEn}"`);

    const seller = sellers[index % sellers.length].profile;

    let baseSlug = slugify(bp.nameEn, { lower: true, strict: true });
    let slug = baseSlug;
    let dupeCounter = 1;
    while (usedSlugs.has(slug)) {
      slug = `${baseSlug}-${dupeCounter}`;
      dupeCounter += 1;
    }
    usedSlugs.add(slug);

    const productId = new mongoose.Types.ObjectId();
    const brandCode = shortCode(brand.name);
    const productNumber = String(index + 1).padStart(3, '0');

    // ---- Variants -----------------------------------------------------
    const productVariants = bp.variants.map((v, vIndex) => {
      const letter = String.fromCharCode(65 + vIndex); // A, B, C...
      const multiplier = v.priceMultiplier || 1;
      const price = round2(bp.basePrice * multiplier);
      const compareAtPrice = bp.sale ? round2(price * bp.sale.compareMultiplier) : undefined;
      const nameSuffix = [v.flavor, v.sizeLabel].filter(Boolean).join(' / ');

      return {
        _id: new mongoose.Types.ObjectId(),
        product: productId,
        sku: `${brandCode}-${productNumber}${letter}`,
        nameEn: nameSuffix ? `${bp.nameEn} - ${nameSuffix}` : bp.nameEn,
        nameAr: nameSuffix ? `${bp.nameAr} - ${nameSuffix}` : bp.nameAr,
        flavor: v.flavor,
        sizeLabel: v.sizeLabel,
        servings: v.servings,
        price,
        compareAtPrice,
        barcode: `622${productNumber}${letter}${randomInt(1000, 9999)}`,
        weightGrams: v.weightGrams,
        isDefault: vIndex === 0,
        isActive: true
      };
    });
    variants.push(...productVariants);

    const defaultVariant = productVariants[0];

    // ---- Product --------------------------------------------------------
    const discount = bp.productDiscount || null;
    const product = {
      _id: productId,
      nameAr: bp.nameAr,
      nameEn: bp.nameEn,
      slug,
      shortDescriptionAr: bp.blurbAr || `${bp.nameAr} من ${brand.name} — منتج أصلي ومضمون.`,
      shortDescriptionEn: bp.blurbEn || `${bp.nameEn} by ${brand.name} — 100% authentic.`,
      descriptionAr:
        `${bp.blurbAr || bp.nameAr} ` +
        `منتج أصلي 100% من ${brand.name} ضمن فئة ${category.nameAr}، مستورد من الموزع الرسمي ومختوم.`,
      descriptionEn:
        `${bp.blurbEn || bp.nameEn} ` +
        `100% authentic ${brand.name} product from our ${category.nameEn} range, sourced from the official distributor and factory sealed.`,
      seller: seller._id,
      brand: brand._id,
      category: category._id,
      productType: bp.productType,
      basePrice: defaultVariant.price,
      compareAtPrice: defaultVariant.compareAtPrice,
      discountType: discount ? discount.type : 'none',
      discountValue: discount ? discount.value : 0,
      ratingAverage: 0, // recomputed from seeded reviews in reviews.js
      reviewCount: 0,
      tags: bp.tags || [],
      isFeatured: !!bp.featured,
      isBestSeller: !!bp.bestSeller,
      isActive: true
    };
    products.push(product);

    // ---- Images ---------------------------------------------------------
    // Real product photos bundled with the Angular app under
    // frontend/src/assets/products (sourced from Open Food Facts,
    // CC BY-SA — see frontend/src/assets/products/CREDITS.md).
    images.push({
      _id: new mongoose.Types.ObjectId(),
      product: productId,
      variant: null,
      url: `/assets/products/${bp.image}.jpg`,
      altAr: bp.nameAr,
      altEn: `${brand.name} ${bp.nameEn}`,
      sortOrder: 0,
      isPrimary: true
    });
  });

  return { products, variants, images };
}

module.exports = { generateProducts, BLUEPRINTS };
