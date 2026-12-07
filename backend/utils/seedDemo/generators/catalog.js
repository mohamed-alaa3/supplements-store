const mongoose = require('mongoose');
const slugify = require('slugify');

const BRANDS = [
  { name: 'Optimum Nutrition', country: 'US', description: 'Makers of Gold Standard 100% Whey, the world’s best-selling whey protein.' },
  { name: 'Dymatize', country: 'US', description: 'ISO100 hydrolyzed whey isolate and performance proteins.' },
  { name: 'MuscleTech', country: 'US', description: 'Research-driven proteins and performance supplements since 1995.' },
  { name: 'BSN', country: 'US', description: 'Syntha-6 and flavour-first protein blends.' },
  { name: 'Rule 1', country: 'US', description: 'Clean, transparent-label proteins and essentials.' },
  { name: 'Applied Nutrition', country: 'GB', description: 'UK sports nutrition: ISO-XP, ABE pre-workout and Creapure creatine.' },
  { name: 'BioTechUSA', country: 'HU', description: 'European sports nutrition brand behind Iso Whey Zero.' },
  { name: 'Scitec Nutrition', country: 'HU', description: 'Premium proteins, amino acids and BCAA Xpress.' },
  { name: 'Myprotein', country: 'GB', description: 'Europe’s No.1 online sports nutrition brand — Impact Whey and more.' },
  { name: 'Kevin Levrone', country: 'PL', description: 'Signature Series supplements from the bodybuilding legend.' },
  { name: 'Mutant', country: 'CA', description: 'Hardcore mass gainers and pre-workouts from Canada.' },
  { name: 'Nutrex Research', country: 'US', description: 'Clinically dosed pre-workouts like Outlift.' },
  { name: 'Xtend', country: 'US', description: 'The original 7g BCAA formula with electrolytes.' },
  { name: 'Science in Sport', country: 'GB', description: 'Endurance fuel, gels and GO Electrolyte drinks.' },
  { name: 'High5', country: 'GB', description: 'Zero-sugar electrolyte tablets for everyday hydration.' },
  { name: 'Powerade', country: 'US', description: 'Ready-to-drink isotonic sports drinks.' },
  { name: 'NOW Foods', country: 'US', description: 'Family-owned maker of vitamins and minerals since 1968.' },
  { name: 'Solgar', country: 'US', description: 'Gold-standard vitamins in amber glass since 1947.' },
  { name: 'Centrum', country: 'US', description: 'The world’s No.1 multivitamin brand.' },
  { name: "Nature's Bounty", country: 'US', description: 'Trusted vitamins, fish oil and minerals.' },
  { name: 'Quest Nutrition', country: 'US', description: 'High-protein, low-sugar bars and chips.' },
  { name: 'Barebells', country: 'SE', description: 'Swedish protein bars with no added sugar.' },
  { name: 'Grenade', country: 'GB', description: 'Carb Killa high-protein, low-sugar bars.' },
  { name: 'BlenderBottle', country: 'US', description: 'The original shaker cup with the BlenderBall whisk.' }
];

const CATEGORIES = [
  { nameEn: 'Whey Protein', nameAr: 'بروتين واي', sortOrder: 1 },
  { nameEn: 'Weight Gainer', nameAr: 'ويت جينر', sortOrder: 2 },
  { nameEn: 'Creatine', nameAr: 'كرياتين', sortOrder: 3 },
  { nameEn: 'Energy & Performance', nameAr: 'الطاقة والأداء', sortOrder: 4 },
  { nameEn: 'Amino Acids', nameAr: 'الأحماض الأمينية', sortOrder: 5 },
  { nameEn: 'Hydration & Energy', nameAr: 'الترطيب والطاقة', sortOrder: 6 },
  { nameEn: 'Vitamins', nameAr: 'فيتامينات', sortOrder: 7 },
  { nameEn: 'Minerals', nameAr: 'معادن', sortOrder: 8 },
  { nameEn: 'Healthy Snacks', nameAr: 'وجبات خفيفة صحية', sortOrder: 9 },
  { nameEn: 'Accessories', nameAr: 'إكسسوارات', sortOrder: 10 }
];

function generateCatalog() {
  const brands = BRANDS.map((b) => {
    const slug = slugify(b.name, { lower: true, strict: true });
    return {
      _id: new mongoose.Types.ObjectId(),
      name: b.name,
      slug,
      description: b.description,
      logoUrl: `https://placehold.co/300x150/0f172a/ffffff.png?text=${encodeURIComponent(b.name)}`,
      country: b.country,
      isActive: true
    };
  });

  const categories = CATEGORIES.map((c) => {
    const slug = slugify(c.nameEn, { lower: true, strict: true });
    return {
      _id: new mongoose.Types.ObjectId(),
      nameAr: c.nameAr,
      nameEn: c.nameEn,
      slug,
      parent: null,
      // Composited from the real product photos in frontend/src/assets/products.
      imageUrl: `/assets/categories/${slug}.jpg`,
      isActive: true,
      sortOrder: c.sortOrder
    };
  });

  // Convenience lookup maps so products.js can grab "the Whey Protein category" by name.
  const brandByName = Object.fromEntries(brands.map((b) => [b.name, b]));
  const categoryByName = Object.fromEntries(categories.map((c) => [c.nameEn, c]));

  return { brands, categories, brandByName, categoryByName };
}

module.exports = { generateCatalog, BRANDS, CATEGORIES };
