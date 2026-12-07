const mongoose = require('mongoose');
const slugify = require('slugify');
const { buildLookup } = require('../lookup');

function round2(n) {
  return Math.round(n * 100) / 100;
}

/**
 * Builds Bundle documents. `fixed` bundles pin a set list of variants+
 * quantities (bundle.items is authoritative — see resolveEffectiveSelections
 * in controllers/bundle.controller.js). `configurable` bundles instead give
 * the customer a min/max quantity range per variant.
 */
function generateBundles({ products, variants, brandByName, sellers }) {
  const { findProduct, defaultVariant } = buildLookup(products, variants);
  const bundles = [];
  const usedSlugs = new Set();

  function uniqueSlug(name) {
    const base = slugify(name, { lower: true, strict: true });
    let slug = base;
    let counter = 1;
    while (usedSlugs.has(slug)) {
      slug = `${base}-${counter++}`;
    }
    usedSlugs.add(slug);
    return slug;
  }

  function fixedItem(nameEn, brandName, quantity = 1) {
    const product = findProduct(nameEn, brandName ? brandByName[brandName]._id : undefined);
    const variant = defaultVariant(product._id);
    return { variant: variant._id, quantity, unitPrice: variant.price };
  }

  // ---- 1. Beginner Starter Bundle (fixed, flat bundle price) --------------
  {
    const items = [
      fixedItem('Impact Whey Protein', 'Myprotein'),
      fixedItem('Impact Creatine', 'Myprotein'),
      fixedItem('Classic Shaker Bottle 28oz', 'BlenderBottle')
    ];
    const subtotal = items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
    bundles.push({
      _id: new mongoose.Types.ObjectId(),
      nameEn: 'Beginner Starter Bundle', nameAr: 'باقة البداية للمبتدئين',
      slug: uniqueSlug('Beginner Starter Bundle'),
      bundleType: 'fixed',
      seller: sellers[0].profile._id,
      items: items.map(({ variant, quantity }) => ({ variant, quantity })),
      bundlePrice: round2(subtotal * 0.85),
      discountType: 'none',
      discountValue: 0,
      isActive: true,
      imageUrl: '/assets/bundles/beginner-starter.jpg'
    });
  }

  // ---- 2. Muscle Building Bundle (fixed, percentage discount) -------------
  {
    const items = [
      fixedItem('Gold Standard 100% Whey', 'Optimum Nutrition'),
      fixedItem('Serious Mass', 'Optimum Nutrition'),
      fixedItem('Creatine Monohydrate Micronized', 'Applied Nutrition')
    ];
    bundles.push({
      _id: new mongoose.Types.ObjectId(),
      nameEn: 'Muscle Building Bundle', nameAr: 'باقة بناء العضلات',
      slug: uniqueSlug('Muscle Building Bundle'),
      bundleType: 'fixed',
      seller: sellers[0].profile._id,
      items: items.map(({ variant, quantity }) => ({ variant, quantity })),
      discountType: 'percentage',
      discountValue: 12,
      isActive: true,
      imageUrl: '/assets/bundles/muscle-building.jpg'
    });
  }

  // ---- 3. Performance Bundle (fixed, flat bundle price) --------------------
  {
    const items = [
      fixedItem('ABE Ultimate Pre-Workout', 'Applied Nutrition'),
      fixedItem('Xtend Original BCAA', 'Xtend'),
      fixedItem('Gold Creatine', 'Kevin Levrone')
    ];
    const subtotal = items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
    bundles.push({
      _id: new mongoose.Types.ObjectId(),
      nameEn: 'Performance Bundle', nameAr: 'باقة الأداء',
      slug: uniqueSlug('Performance Bundle'),
      bundleType: 'fixed',
      seller: sellers[1].profile._id,
      items: items.map(({ variant, quantity }) => ({ variant, quantity })),
      bundlePrice: round2(subtotal * 0.88),
      discountType: 'none',
      discountValue: 0,
      isActive: true,
      imageUrl: '/assets/bundles/performance.jpg'
    });
  }

  // ---- 4. Hydration Bundle (fixed, fixed-amount discount) ------------------
  {
    const items = [
      fixedItem('GO Electrolyte', 'Science in Sport'),
      fixedItem('ZERO Electrolyte Tablets', 'High5', 2)
    ];
    bundles.push({
      _id: new mongoose.Types.ObjectId(),
      nameEn: 'Hydration Bundle', nameAr: 'باقة الترطيب',
      slug: uniqueSlug('Hydration Bundle'),
      bundleType: 'fixed',
      seller: sellers[2].profile._id,
      items: items.map(({ variant, quantity }) => ({ variant, quantity })),
      discountType: 'fixed',
      discountValue: 80,
      isActive: true,
      imageUrl: '/assets/bundles/hydration.jpg'
    });
  }

  // ---- 5. Daily Wellness Bundle (configurable, admin-curated) --------------
  {
    function rule(nameEn, brandName, minQuantity, maxQuantity) {
      const product = findProduct(nameEn, brandName ? brandByName[brandName]._id : undefined);
      const variant = defaultVariant(product._id);
      return { variant: variant._id, minQuantity, maxQuantity };
    }

    const items = [
      rule('Opti-Men Multivitamin', 'Optimum Nutrition', 1, 2),
      rule('Vitamin D-3 2,000 IU', 'NOW Foods', 0, 2),
      rule('Magnesium Glycinate', 'NOW Foods', 0, 2),
      rule('Omega-3 Molecularly Distilled', 'NOW Foods', 0, 2)
    ];

    bundles.push({
      _id: new mongoose.Types.ObjectId(),
      nameEn: 'Daily Wellness Bundle', nameAr: 'باقة العافية اليومية',
      slug: uniqueSlug('Daily Wellness Bundle'),
      bundleType: 'configurable',
      seller: null, // platform-curated, not tied to one seller
      items,
      minItems: 2,
      maxItems: 6,
      discountType: 'percentage',
      discountValue: 10,
      isActive: true,
      imageUrl: '/assets/bundles/daily-wellness.jpg'
    });
  }

  return { bundles };
}

module.exports = { generateBundles };
