/**
 * FitFam South Indian food database.
 *
 * Values are per ONE serving unit (e.g. one idli, one cup of sambar) of the food as normally
 * eaten. They are approximations derived from the Indian Food Composition Tables (IFCT 2017,
 * ICMR-NIN) for raw ingredients and standard home recipes for cooked dishes. Home recipes vary
 * (oil, coconut, portion), so every number in the app is labelled as an estimate and users can
 * edit any entry or add their own custom foods.
 *
 * "cooked" vs "raw": cooked dishes are measured as served; raw ingredients (e.g. raw rice, ragi
 * flour) are measured dry. Rule of thumb: ¼ cup raw rice (50 g) ≈ ¾ cup cooked rice.
 */

export type FoodCat =
  | "tiffin" | "bread" | "rice" | "gravy" | "side" | "chutney" | "protein"
  | "snack" | "fruit" | "drink" | "treat" | "raw" | "extra";
export type Diet = "veg" | "egg" | "nonveg";

export interface Food {
  id: string;
  name: string;
  tamil?: string;
  cat: FoodCat;
  emoji: string;
  unit: string;      // singular household measure, e.g. "idli", "cup (150 ml)"
  units: string;     // plural
  grams: number;     // grams (or ml) per unit
  kcal: number;
  p: number;         // protein g
  c: number;         // carbohydrate g
  f: number;         // fat g
  fib: number;       // fibre g
  diet: Diet;
  state: "cooked" | "raw";
  step: number;      // sensible portion step in units (1 for idli, 0.25 for cup of rice)
  allergens: string[];
  aliases: string[];
  note?: string;
}

type Row = [
  id: string, name: string, tamil: string, cat: FoodCat, emoji: string, unit: string, units: string,
  grams: number, kcal: number, p: number, c: number, f: number, fib: number, diet: Diet,
  state: "cooked" | "raw", step: number, allergens?: string, aliases?: string, note?: string,
];

const ROWS: Row[] = [
  // ── Tiffin ──
  ["idli", "Idli", "இட்லி", "tiffin", "🍥", "idli", "idlis", 40, 58, 2, 12, 0.2, 0.6, "veg", "cooked", 1, "", "idly,iddli"],
  ["ragi_idli", "Ragi idli", "கேழ்வரகு இட்லி", "tiffin", "🍥", "idli", "idlis", 45, 60, 1.7, 12.5, 0.4, 1.5, "veg", "cooked", 1, "", "finger millet idli,kezhvaragu"],
  ["oats_idli", "Oats idli", "", "tiffin", "🍥", "idli", "idlis", 45, 62, 2.4, 10.5, 1, 1.3, "veg", "cooked", 1, "", ""],
  ["rava_idli", "Rava idli", "ரவா இட்லி", "tiffin", "🍥", "idli", "idlis", 60, 95, 2.5, 13, 3.5, 0.7, "veg", "cooked", 1, "gluten,dairy", "sooji idli"],
  ["dosa", "Plain dosa", "தோசை", "tiffin", "🫓", "dosa", "dosas", 75, 130, 3, 20, 4, 0.9, "veg", "cooked", 0.5, "", "dosai,thosai"],
  ["ghee_roast", "Ghee roast dosa", "நெய் ரோஸ்ட்", "tiffin", "🫓", "dosa", "dosas", 90, 230, 3.5, 24, 13, 1, "veg", "cooked", 0.5, "dairy", "roast"],
  ["masala_dosa", "Masala dosa", "மசாலா தோசை", "tiffin", "🫓", "dosa", "dosas", 175, 290, 6, 42, 11, 3, "veg", "cooked", 0.5, "", ""],
  ["ragi_dosa", "Ragi dosa", "கேழ்வரகு தோசை", "tiffin", "🫓", "dosa", "dosas", 75, 115, 2.5, 20, 3, 2.5, "veg", "cooked", 0.5, "", "finger millet dosa"],
  ["egg_dosa", "Egg dosa", "முட்டை தோசை", "tiffin", "🫓", "dosa", "dosas", 120, 200, 9, 20, 9, 1, "egg", "cooked", 0.5, "egg", "muttai dosai"],
  ["pesarattu", "Pesarattu (green gram dosa)", "பாசிப்பயறு தோசை", "tiffin", "🫓", "pesarattu", "pesarattus", 100, 150, 8, 20, 4, 4, "veg", "cooked", 0.5, "", "moong dosa,pachai payaru dosai"],
  ["adai", "Adai", "அடை", "tiffin", "🫓", "adai", "adais", 100, 190, 8, 25, 6, 4, "veg", "cooked", 0.5, "", "adai dosai,lentil dosa"],
  ["uthappam", "Vegetable uthappam", "ஊத்தப்பம்", "tiffin", "🥞", "uthappam", "uthappams", 130, 200, 5, 30, 6, 2.5, "veg", "cooked", 0.5, "", "uttapam,oothappam"],
  ["upma", "Vegetable rava upma", "உப்புமா", "tiffin", "🍲", "cup", "cups", 180, 250, 6, 36, 9, 2.5, "veg", "cooked", 0.25, "gluten", "uppuma,upma"],
  ["wheat_upma", "Broken wheat upma", "கோதுமை ரவை உப்புமா", "tiffin", "🍲", "cup", "cups", 180, 220, 6.5, 38, 5, 5, "veg", "cooked", 0.25, "gluten", "godhumai upma,dalia"],
  ["millet_upma", "Millet upma (thinai/samai)", "தினை உப்புமா", "tiffin", "🍲", "cup", "cups", 180, 220, 6, 35, 6, 4, "veg", "cooked", 0.25, "", "siridhanya upma"],
  ["pongal", "Ven pongal", "வெண் பொங்கல்", "tiffin", "🍲", "cup", "cups", 200, 300, 8, 40, 12, 2, "veg", "cooked", 0.25, "dairy", "khara pongal"],
  ["millet_pongal", "Millet pongal", "தினை பொங்கல்", "tiffin", "🍲", "cup", "cups", 200, 260, 8, 38, 8, 4, "veg", "cooked", 0.25, "dairy", ""],
  ["appam", "Appam", "ஆப்பம்", "tiffin", "🥞", "appam", "appams", 60, 110, 2, 22, 1.5, 0.6, "veg", "cooked", 1, "", "aappam"],
  ["idiyappam", "Idiyappam", "இடியாப்பம்", "tiffin", "🍜", "piece", "pieces", 35, 50, 1, 11, 0.1, 0.3, "veg", "cooked", 1, "", "string hoppers,sevai"],
  ["puttu", "Rice puttu", "புட்டு", "tiffin", "🍚", "cup", "cups", 100, 200, 3.5, 38, 4, 2, "veg", "cooked", 0.5, "", ""],
  ["ragi_puttu", "Ragi puttu", "கேழ்வரகு புட்டு", "tiffin", "🍚", "cup", "cups", 100, 180, 3.5, 34, 3, 4, "veg", "cooked", 0.5, "", ""],
  ["poha", "Aval upma (poha)", "அவல் உப்புமா", "tiffin", "🍲", "cup", "cups", 160, 230, 4.5, 38, 7, 2, "veg", "cooked", 0.25, "", "aval,beaten rice"],
  ["oats_porridge", "Oats porridge with milk", "", "tiffin", "🥣", "cup", "cups", 240, 180, 7, 27, 5, 3.5, "veg", "cooked", 0.5, "dairy", "oatmeal"],
  ["ragi_koozh", "Ragi koozh / kanji", "கேழ்வரகு கூழ்", "drink", "🥛", "glass (250 ml)", "glasses", 250, 120, 3.5, 22, 2, 2.5, "veg", "cooked", 0.5, "dairy", "ragi malt,ragi kanji"],
  // ── Breads ──
  ["chapati", "Chapati", "சப்பாத்தி", "bread", "🫓", "chapati", "chapatis", 40, 105, 3, 18, 2.5, 2, "veg", "cooked", 1, "gluten", "chappathi,roti"],
  ["phulka", "Phulka (no oil)", "புல்கா", "bread", "🫓", "phulka", "phulkas", 30, 75, 2.5, 15, 0.5, 1.8, "veg", "cooked", 1, "gluten", "fulka"],
  ["ragi_roti", "Ragi roti", "கேழ்வரகு ரொட்டி", "bread", "🫓", "roti", "rotis", 50, 120, 2.8, 22, 2.5, 3, "veg", "cooked", 1, "", "ragi adai"],
  ["parotta", "Parotta", "பரோட்டா", "treat", "🫓", "parotta", "parottas", 80, 260, 5, 36, 10, 1.5, "veg", "cooked", 1, "gluten", "porotta,paratha"],
  ["poori", "Poori", "பூரி", "treat", "🫓", "poori", "pooris", 25, 100, 1.6, 11, 5.5, 0.8, "veg", "cooked", 1, "gluten", "puri"],
  // ── Rice & millets (cooked) ──
  ["rice", "Cooked white rice", "சாதம்", "rice", "🍚", "cup", "cups", 150, 195, 3.6, 42, 0.4, 0.6, "veg", "cooked", 0.25, "", "sadam,saadham,rice"],
  ["parboiled_rice", "Cooked parboiled rice", "புழுங்கல் அரிசி சாதம்", "rice", "🍚", "cup", "cups", 150, 190, 3.5, 41, 0.5, 0.8, "veg", "cooked", 0.25, "", "puzhungal arisi,boiled rice,ponni"],
  ["brown_rice", "Cooked brown rice", "", "rice", "🍚", "cup", "cups", 150, 170, 3.8, 35, 1.4, 2.7, "veg", "cooked", 0.25, "", "kaikuthal arisi"],
  ["millet_rice", "Cooked millet (thinai/samai/varagu)", "சிறுதானியம்", "rice", "🌾", "cup", "cups", 150, 170, 4.5, 33, 2, 3, "veg", "cooked", 0.25, "", "foxtail millet,little millet,kodo millet,siridhanya"],
  ["barnyard_rice", "Cooked barnyard millet (kuthiraivali)", "குதிரைவாலி", "rice", "🌾", "cup", "cups", 150, 150, 4, 30, 1.5, 4, "veg", "cooked", 0.25, "", "kuthiraivali"],
  ["curd_rice", "Curd rice", "தயிர் சாதம்", "rice", "🍚", "cup", "cups", 200, 230, 6, 36, 6, 0.8, "veg", "cooked", 0.25, "dairy", "thayir sadam"],
  ["lemon_rice", "Lemon rice", "எலுமிச்சை சாதம்", "rice", "🍋", "cup", "cups", 180, 280, 4.5, 45, 9, 1.5, "veg", "cooked", 0.25, "peanut", "elumichai sadam"],
  ["puliyodarai", "Tamarind rice (puliyodarai)", "புளியோதரை", "rice", "🍚", "cup", "cups", 180, 300, 4.5, 48, 10, 2, "veg", "cooked", 0.25, "peanut", "puli sadam"],
  ["sambar_rice", "Sambar rice", "சாம்பார் சாதம்", "rice", "🍛", "cup", "cups", 250, 300, 8, 50, 7, 4.5, "veg", "cooked", 0.25, "", "bisibelebath"],
  ["veg_biryani", "Vegetable biryani", "காய்கறி பிரியாணி", "rice", "🍛", "cup", "cups", 200, 300, 6, 45, 10, 3, "veg", "cooked", 0.25, "dairy", ""],
  ["chicken_biryani", "Chicken biryani", "சிக்கன் பிரியாணி", "rice", "🍗", "cup", "cups", 200, 360, 15, 42, 14, 1.5, "nonveg", "cooked", 0.25, "dairy", "kozhi biriyani"],
  // ── Gravies ──
  ["sambar", "Sambar", "சாம்பார்", "gravy", "🥘", "cup (150 ml)", "cups (150 ml)", 150, 100, 5, 14, 3, 3.5, "veg", "cooked", 0.5, "", "sambhar"],
  ["rasam", "Rasam", "ரசம்", "gravy", "🍵", "cup (150 ml)", "cups (150 ml)", 150, 50, 1.5, 7, 1.8, 1, "veg", "cooked", 0.5, "", "saaru"],
  ["mor_kuzhambu", "Mor kuzhambu", "மோர் குழம்பு", "gravy", "🥘", "cup (150 ml)", "cups", 150, 120, 4, 8, 8, 1, "veg", "cooked", 0.5, "dairy", "buttermilk curry"],
  ["vatha_kuzhambu", "Vatha kuzhambu", "வத்தக் குழம்பு", "gravy", "🥘", "½ cup", "½ cups", 75, 110, 2, 10, 7, 2, "veg", "cooked", 1, "", "kara kuzhambu,puli kuzhambu"],
  ["paruppu", "Paruppu (plain dal)", "பருப்பு", "gravy", "🥣", "½ cup", "½ cups", 100, 105, 6, 15, 2, 3, "veg", "cooked", 1, "", "dal,toor dal"],
  ["channa_curry", "Channa (kondakadalai) kuzhambu", "கொண்டைக்கடலை குழம்பு", "gravy", "🥘", "cup", "cups", 180, 220, 10, 30, 7, 8, "veg", "cooked", 0.5, "", "chickpea curry,kadala curry"],
  ["veg_kurma", "Vegetable kurma", "காய்கறி குருமா", "gravy", "🥘", "cup", "cups", 180, 200, 4, 14, 14, 4, "veg", "cooked", 0.5, "tree_nut", "korma"],
  ["veg_stew", "Vegetable stew (coconut milk)", "", "gravy", "🥘", "cup", "cups", 180, 170, 3, 13, 12, 3.5, "veg", "cooked", 0.5, "", "ishtu"],
  // ── Sides ──
  ["beans_poriyal", "Beans poriyal", "பீன்ஸ் பொரியல்", "side", "🥗", "cup", "cups", 100, 90, 2.5, 9, 5, 4, "veg", "cooked", 0.5, "", "poriyal,thoran"],
  ["cabbage_poriyal", "Cabbage poriyal", "முட்டைகோஸ் பொரியல்", "side", "🥬", "cup", "cups", 100, 80, 2, 8, 4.5, 3, "veg", "cooked", 0.5, "", ""],
  ["carrot_beans_poriyal", "Carrot-beans poriyal", "கேரட் பீன்ஸ் பொரியல்", "side", "🥕", "cup", "cups", 100, 90, 2, 10, 4.5, 3.5, "veg", "cooked", 0.5, "", ""],
  ["beetroot_poriyal", "Beetroot poriyal", "பீட்ரூட் பொரியல்", "side", "🥗", "cup", "cups", 100, 95, 2, 12, 4.5, 3, "veg", "cooked", 0.5, "", ""],
  ["vazhakkai_poriyal", "Raw banana (vazhakkai) poriyal", "வாழைக்காய் பொரியல்", "side", "🍌", "cup", "cups", 100, 150, 1.5, 22, 6, 2.5, "veg", "cooked", 0.5, "", "plantain"],
  ["potato_roast", "Potato roast", "உருளைக்கிழங்கு வறுவல்", "side", "🥔", "cup", "cups", 120, 220, 3, 28, 11, 2.5, "veg", "cooked", 0.5, "", "urulai"],
  ["keerai", "Keerai (greens) poriyal / masiyal", "கீரை", "side", "🥬", "cup", "cups", 100, 70, 3.5, 6, 3.5, 3.5, "veg", "cooked", 0.5, "", "spinach,amaranth,murungai keerai,greens,palak"],
  ["kootu", "Kootu (vegetable + dal)", "கூட்டு", "side", "🥣", "cup", "cups", 150, 140, 6, 16, 5, 5, "veg", "cooked", 0.5, "", ""],
  ["avial", "Avial", "அவியல்", "side", "🥗", "cup", "cups", 150, 180, 3.5, 14, 12, 4.5, "veg", "cooked", 0.5, "dairy", "aviyal"],
  ["sprouts_salad", "Sprouts salad (green gram)", "முளைகட்டிய பயறு", "side", "🌱", "cup", "cups", 100, 100, 7, 17, 0.5, 4.5, "veg", "cooked", 0.5, "", "moong sprouts"],
  ["cucumber_salad", "Cucumber-onion salad", "வெள்ளரி சாலட்", "side", "🥒", "cup", "cups", 120, 25, 1, 5, 0.2, 1, "veg", "raw", 0.5, "", "kosambari,salad"],
  ["curd", "Curd (toned milk)", "தயிர்", "side", "🥛", "katori (100 g)", "katoris", 100, 60, 3.1, 4.5, 3, 0, "veg", "cooked", 0.5, "dairy", "thayir,yogurt,dahi"],
  ["raita", "Raita / pachadi", "பச்சடி", "side", "🥗", "katori (100 g)", "katoris", 100, 70, 3, 6, 3.5, 0.8, "veg", "cooked", 0.5, "dairy", "thayir pachadi"],
  // ── Chutneys ──
  ["coconut_chutney", "Coconut chutney", "தேங்காய் சட்னி", "chutney", "🥥", "2 tbsp", "× 2 tbsp", 30, 70, 0.8, 2.5, 6.5, 1.5, "veg", "cooked", 0.5, "", "thengai chutney"],
  ["tomato_chutney", "Tomato chutney", "தக்காளி சட்னி", "chutney", "🍅", "2 tbsp", "× 2 tbsp", 30, 35, 0.5, 3.5, 2.2, 0.8, "veg", "cooked", 0.5, "", "thakkali chutney"],
  ["mint_chutney", "Mint / coriander chutney", "புதினா சட்னி", "chutney", "🌿", "2 tbsp", "× 2 tbsp", 30, 25, 0.8, 2, 1.5, 1, "veg", "cooked", 0.5, "", "pudina chutney,kothamalli chutney"],
  ["peanut_chutney", "Peanut chutney", "வேர்க்கடலை சட்னி", "chutney", "🥜", "2 tbsp", "× 2 tbsp", 30, 90, 3.5, 3.5, 7.5, 1.3, "veg", "cooked", 0.5, "peanut", "kadalai chutney"],
  ["onion_chutney", "Onion (kara) chutney", "வெங்காய சட்னி", "chutney", "🧅", "2 tbsp", "× 2 tbsp", 30, 40, 0.5, 3.5, 2.5, 0.7, "veg", "cooked", 0.5, "", "kara chutney"],
  ["podi", "Idli podi with 1 tsp oil", "இட்லி பொடி", "chutney", "🌶️", "tbsp", "tbsp", 13, 70, 1.5, 3, 5.5, 1, "veg", "cooked", 1, "", "gun powder,milagai podi"],
  // ── Protein (non-veg / egg / veg) ──
  ["egg", "Boiled egg", "அவித்த முட்டை", "protein", "🥚", "egg", "eggs", 50, 72, 6.3, 0.4, 4.8, 0, "egg", "cooked", 1, "egg", "muttai,boiled egg"],
  ["egg_white", "Boiled egg white", "முட்டை வெள்ளை", "protein", "🥚", "egg white", "egg whites", 33, 17, 3.6, 0.2, 0.1, 0, "egg", "cooked", 1, "egg", ""],
  ["omelette", "Omelette (1 egg, 1 tsp oil)", "ஆம்லெட்", "protein", "🍳", "omelette", "omelettes", 70, 120, 6.5, 2, 9.5, 0.4, "egg", "cooked", 1, "egg", "omlet,egg podimas"],
  ["egg_bhurji", "Egg bhurji (2 eggs)", "முட்டை பொடிமாஸ்", "protein", "🍳", "serving", "servings", 130, 200, 13, 3, 15, 0.5, "egg", "cooked", 0.5, "egg", "egg podimas,scrambled egg"],
  ["egg_curry", "Egg curry (2 eggs + gravy)", "முட்டை குழம்பு", "protein", "🍛", "cup", "cups", 200, 260, 14, 8, 19, 1.5, "egg", "cooked", 0.5, "egg", "muttai kuzhambu"],
  ["chicken_curry", "Chicken curry (home-style)", "கோழி குழம்பு", "protein", "🍗", "cup (≈90 g meat)", "cups", 150, 250, 22, 7, 15, 1.5, "nonveg", "cooked", 0.5, "", "kozhi kuzhambu,chettinad chicken,chicken kuzhambu"],
  ["chicken_fry", "Chicken pepper fry", "மிளகு கோழி வறுவல்", "protein", "🍗", "serving (100 g)", "servings", 100, 210, 24, 4, 11, 1, "nonveg", "cooked", 0.5, "", "chicken chukka,chicken varuval"],
  ["grilled_chicken", "Grilled / tandoori chicken (skinless)", "", "protein", "🍗", "serving (100 g)", "servings", 100, 165, 28, 2, 5, 0, "nonveg", "cooked", 0.5, "dairy", "tandoori,chicken tikka"],
  ["chicken_soup", "Chicken clear soup", "கோழி சூப்", "protein", "🍲", "cup (250 ml)", "cups", 250, 90, 10, 3, 4, 0.5, "nonveg", "cooked", 0.5, "", "nattu kozhi soup,chicken rasam"],
  ["fish_curry", "Fish curry (meen kuzhambu)", "மீன் குழம்பு", "protein", "🐟", "cup (2 pieces)", "cups", 150, 200, 20, 7, 10, 1.5, "nonveg", "cooked", 0.5, "fish", "meen kulambu"],
  ["fish_fry", "Fish fry (shallow fried)", "மீன் வறுவல்", "protein", "🐟", "piece (80 g)", "pieces", 80, 180, 18, 3, 11, 0.3, "nonveg", "cooked", 1, "fish", "meen varuval"],
  ["grilled_fish", "Grilled / steamed fish", "", "protein", "🐟", "serving (100 g)", "servings", 100, 140, 24, 0, 4.5, 0, "nonveg", "cooked", 0.5, "fish", "vanjaram,seer fish"],
  ["prawn_thokku", "Prawn thokku", "இறால் தொக்கு", "protein", "🦐", "½ cup", "½ cups", 100, 170, 18, 5, 9, 1, "nonveg", "cooked", 1, "shellfish", "eral"],
  ["mutton_curry", "Mutton curry", "ஆட்டுக்கறி குழம்பு", "protein", "🍖", "cup", "cups", 150, 320, 22, 6, 23, 1, "nonveg", "cooked", 0.5, "", "mutton kuzhambu,kari kuzhambu"],
  ["paneer", "Paneer cubes", "பனீர்", "protein", "🧀", "serving (50 g)", "servings", 50, 140, 9, 1.5, 11, 0, "veg", "cooked", 0.5, "dairy", "cottage cheese"],
  ["paneer_bhurji", "Paneer bhurji", "பனீர் புர்ஜி", "protein", "🧀", "½ cup (100 g)", "½ cups", 100, 230, 13, 5, 17, 1, "veg", "cooked", 0.5, "dairy", ""],
  ["soya_curry", "Soya chunks curry", "சோயா குழம்பு", "protein", "🥘", "cup", "cups", 150, 180, 17, 14, 6, 6, "veg", "cooked", 0.5, "soy", "meal maker"],
  // ── Snacks ──
  ["chana_sundal", "Chickpea sundal", "கொண்டைக்கடலை சுண்டல்", "snack", "🫘", "½ cup", "½ cups", 75, 130, 6, 19, 3.5, 5.5, "veg", "cooked", 1, "", "sundal,kondakadalai sundal"],
  ["black_chana_sundal", "Black channa sundal", "கருப்பு கொண்டைக்கடலை சுண்டல்", "snack", "🫘", "½ cup", "½ cups", 75, 120, 6, 18, 3, 6, "veg", "cooked", 1, "", "kala chana"],
  ["green_gram_sundal", "Green gram sundal", "பச்சைப்பயறு சுண்டல்", "snack", "🫛", "½ cup", "½ cups", 75, 100, 6.5, 15, 2, 4, "veg", "cooked", 1, "", "pachai payaru sundal,moong sundal"],
  ["peanut_sundal", "Boiled peanut sundal", "வேர்க்கடலை சுண்டல்", "snack", "🥜", "½ cup (50 g)", "½ cups", 50, 160, 7, 6, 12, 4, "veg", "cooked", 1, "peanut", "verkadalai"],
  ["roasted_chana", "Roasted gram (pottukadalai)", "பொட்டுக்கடலை", "snack", "🫘", "handful (30 g)", "handfuls", 30, 110, 6.5, 17, 1.6, 5, "veg", "cooked", 0.5, "", "roasted chana,pottu kadalai,dalia"],
  ["almonds", "Almonds", "பாதாம்", "snack", "🌰", "10 almonds", "× 10 almonds", 12, 70, 2.5, 2.5, 6, 1.5, "veg", "raw", 0.5, "tree_nut", "badam"],
  ["walnuts", "Walnuts", "", "snack", "🌰", "4 halves", "× 4 halves", 14, 92, 2, 2, 9, 1, "veg", "raw", 1, "tree_nut", "akhrot"],
  ["peanuts", "Roasted peanuts", "வறுத்த வேர்க்கடலை", "snack", "🥜", "handful (30 g)", "handfuls", 30, 170, 7.5, 5, 14, 2.6, "veg", "cooked", 0.5, "peanut", "groundnut"],
  ["veg_soup", "Vegetable clear soup", "காய்கறி சூப்", "snack", "🍲", "cup (250 ml)", "cups", 250, 60, 2, 10, 1.5, 2.5, "veg", "cooked", 0.5, "", "soup"],
  ["tomato_soup", "Tomato soup (homemade)", "தக்காளி சூப்", "snack", "🍅", "cup (250 ml)", "cups", 250, 80, 2, 12, 2.5, 2, "veg", "cooked", 0.5, "", ""],
  ["murungai_soup", "Murungai keerai soup", "முருங்கைக்கீரை சூப்", "snack", "🍵", "cup (250 ml)", "cups", 250, 50, 3, 6, 1.5, 2, "veg", "cooked", 0.5, "", "drumstick leaf soup"],
  // ── Fruits ──
  ["banana_small", "Banana (small, poovan)", "பூவன் பழம்", "fruit", "🍌", "banana", "bananas", 80, 75, 0.9, 19, 0.2, 1.7, "veg", "raw", 1, "", "vazhaipazham"],
  ["banana", "Banana (medium)", "வாழைப்பழம்", "fruit", "🍌", "banana", "bananas", 118, 105, 1.3, 27, 0.4, 3.1, "veg", "raw", 1, "", "robusta"],
  ["guava", "Guava", "கொய்யா", "fruit", "🍐", "guava", "guavas", 100, 68, 2.6, 14, 1, 5.4, "veg", "raw", 1, "", "koyya"],
  ["apple", "Apple", "ஆப்பிள்", "fruit", "🍎", "apple", "apples", 150, 78, 0.4, 21, 0.3, 3.6, "veg", "raw", 1, "", ""],
  ["papaya", "Papaya", "பப்பாளி", "fruit", "🥭", "cup", "cups", 140, 60, 0.7, 15, 0.4, 2.5, "veg", "raw", 0.5, "", "pappali"],
  ["orange", "Orange / mosambi", "சாத்துக்குடி", "fruit", "🍊", "fruit", "fruits", 130, 55, 1, 12, 0.2, 2.5, "veg", "raw", 1, "", "sathukudi,orange"],
  ["watermelon", "Watermelon", "தர்பூசணி", "fruit", "🍉", "cup", "cups", 150, 45, 0.9, 11, 0.2, 0.6, "veg", "raw", 0.5, "", "tharpoosani"],
  ["pomegranate", "Pomegranate", "மாதுளை", "fruit", "🍎", "½ cup arils", "× ½ cup", 87, 72, 1.5, 16, 1, 3.5, "veg", "raw", 1, "", "madhulai"],
  ["pineapple", "Pineapple", "அன்னாசி", "fruit", "🍍", "cup", "cups", 165, 82, 0.9, 22, 0.2, 2.3, "veg", "raw", 0.5, "", ""],
  ["mango", "Mango", "மாம்பழம்", "fruit", "🥭", "cup", "cups", 165, 99, 1.4, 25, 0.6, 2.6, "veg", "raw", 0.5, "", "maambazham"],
  ["cucumber", "Cucumber / carrot sticks", "வெள்ளரிக்காய்", "fruit", "🥒", "cup", "cups", 120, 20, 0.8, 4.5, 0.1, 1.2, "veg", "raw", 0.5, "", "vellarikkai,carrot"],
  // ── Drinks ──
  ["buttermilk", "Buttermilk (neer mor)", "நீர் மோர்", "drink", "🥛", "glass (250 ml)", "glasses", 250, 35, 2, 3, 1, 0, "veg", "cooked", 1, "dairy", "mor,chaas"],
  ["milk", "Toned milk", "பால்", "drink", "🥛", "cup (200 ml)", "cups", 200, 116, 6.2, 9.4, 6, 0, "veg", "cooked", 0.5, "dairy", "paal"],
  ["filter_coffee", "Filter coffee (milk + 1 tsp sugar)", "ஃபில்டர் காபி", "drink", "☕", "cup (150 ml)", "cups", 150, 80, 3, 10, 3, 0, "veg", "cooked", 1, "dairy", "kaapi,coffee"],
  ["tea", "Tea (milk + 1 tsp sugar)", "டீ", "drink", "🍵", "cup (150 ml)", "cups", 150, 70, 2, 10, 2, 0, "veg", "cooked", 1, "dairy", "chai"],
  ["black_coffee", "Black coffee / green tea (no sugar)", "", "drink", "☕", "cup", "cups", 150, 2, 0.2, 0, 0, 0, "veg", "cooked", 1, "", "green tea,black tea"],
  ["tender_coconut", "Tender coconut water", "இளநீர்", "drink", "🥥", "glass (240 ml)", "glasses", 240, 45, 1.7, 9, 0.5, 2.6, "veg", "raw", 1, "", "elaneer,ilaneer"],
  // ── Treats (so they can be logged honestly) ──
  ["medu_vada", "Medu vada", "மெது வடை", "treat", "🍩", "vada", "vadas", 50, 150, 5, 14, 8, 2, "veg", "cooked", 1, "", "ulundu vadai,vadai"],
  ["masala_vada", "Masala vada", "மசால் வடை", "treat", "🧆", "vada", "vadas", 40, 140, 5, 13, 8, 3, "veg", "cooked", 1, "", "paruppu vadai"],
  ["bajji", "Bajji", "பஜ்ஜி", "treat", "🍤", "bajji", "bajjis", 35, 90, 1.5, 9, 5.5, 1, "veg", "cooked", 1, "", "bhaji,pakoda"],
  ["bonda", "Bonda", "போண்டா", "treat", "🥔", "bonda", "bondas", 50, 150, 3, 18, 7, 1.5, "veg", "cooked", 1, "", ""],
  ["murukku", "Murukku", "முறுக்கு", "treat", "🥨", "2 pieces (30 g)", "× 2 pieces", 30, 160, 2.5, 17, 9, 1, "veg", "cooked", 1, "", "chakli"],
  ["mixture", "Mixture", "மிக்சர்", "treat", "🥜", "handful (30 g)", "handfuls", 30, 160, 4, 14, 10, 2, "veg", "cooked", 1, "peanut", "namkeen"],
  ["biscuit", "Marie biscuits", "பிஸ்கட்", "treat", "🍪", "2 biscuits", "× 2 biscuits", 14, 62, 1, 10.5, 1.8, 0.3, "veg", "cooked", 1, "gluten", ""],
  ["kesari", "Rava kesari", "கேசரி", "treat", "🍮", "½ cup", "½ cups", 100, 250, 2.5, 38, 10, 0.5, "veg", "cooked", 1, "gluten,dairy", "sheera"],
  ["payasam", "Payasam", "பாயசம்", "treat", "🍮", "½ cup", "½ cups", 120, 200, 4, 32, 6, 0.5, "veg", "cooked", 1, "dairy", "kheer"],
  ["sweet_pongal", "Sweet pongal", "சர்க்கரை பொங்கல்", "treat", "🍯", "½ cup", "½ cups", 100, 230, 4, 40, 6, 1, "veg", "cooked", 1, "dairy", "sakkarai pongal"],
  // ── Raw ingredients (weigh before cooking) ──
  ["raw_rice", "Raw rice (uncooked)", "அரிசி", "raw", "🌾", "¼ cup (50 g)", "× ¼ cup", 50, 173, 3.4, 39, 0.3, 0.4, "veg", "raw", 1, "", "arisi", "¼ cup raw ≈ ¾ cup cooked"],
  ["raw_ragi_flour", "Ragi flour (raw)", "கேழ்வரகு மாவு", "raw", "🌾", "30 g", "× 30 g", 30, 96, 2.2, 21, 0.4, 3.4, "veg", "raw", 1, "", "ragi maavu"],
  ["raw_toor_dal", "Toor dal (raw)", "துவரம் பருப்பு", "raw", "🫘", "30 g", "× 30 g", 30, 100, 6.6, 17, 0.5, 2.7, "veg", "raw", 1, "", "thuvaram paruppu"],
  ["raw_moong_dal", "Moong dal (raw)", "பாசிப் பருப்பு", "raw", "🫛", "30 g", "× 30 g", 30, 104, 7.3, 17, 0.4, 2.5, "veg", "raw", 1, "", "pasi paruppu"],
  ["raw_oats", "Rolled oats (raw)", "ஓட்ஸ்", "raw", "🌾", "40 g", "× 40 g", 40, 150, 5.2, 27, 2.6, 4, "veg", "raw", 1, "gluten", "oats"],
  ["raw_millet", "Millet (raw, thinai/samai)", "சிறுதானியம்", "raw", "🌾", "¼ cup (50 g)", "× ¼ cup", 50, 175, 5.5, 33, 2, 3.5, "veg", "raw", 1, "", "", "¼ cup raw ≈ ¾ cup cooked"],
  ["raw_chicken", "Chicken breast (raw)", "கோழி", "raw", "🍗", "100 g", "× 100 g", 100, 120, 22.5, 0, 2.6, 0, "nonveg", "raw", 0.5, "", ""],
  ["raw_fish", "Fish fillet (raw)", "மீன்", "raw", "🐟", "100 g", "× 100 g", 100, 110, 21, 0, 2.5, 0, "nonveg", "raw", 0.5, "fish", ""],
  // ── Extras ──
  ["oil", "Cooking oil", "எண்ணெய்", "extra", "🫗", "tsp", "tsp", 5, 45, 0, 0, 5, 0, "veg", "raw", 1, "", "ennai,gingelly oil,sesame oil,groundnut oil"],
  ["ghee", "Ghee", "நெய்", "extra", "🧈", "tsp", "tsp", 5, 45, 0, 0, 5, 0, "veg", "raw", 1, "dairy", "nei"],
  ["coconut", "Grated coconut", "தேங்காய் துருவல்", "extra", "🥥", "2 tbsp", "× 2 tbsp", 15, 55, 0.5, 2.3, 5, 1.4, "veg", "raw", 1, "", "thengai"],
  ["sugar", "Sugar", "சர்க்கரை", "extra", "🍬", "tsp", "tsp", 5, 20, 0, 5, 0, 0, "veg", "raw", 1, "", "sakkarai"],
  ["jaggery", "Jaggery", "வெல்லம்", "extra", "🟫", "tsp", "tsp", 6, 23, 0, 5.8, 0, 0, "veg", "raw", 1, "", "vellam,karupatti"],
  ["appalam", "Appalam (fried)", "அப்பளம்", "extra", "🫓", "appalam", "appalams", 10, 50, 1.5, 4, 3, 0.5, "veg", "cooked", 1, "", "papad,pappadam"],
  ["pickle", "Pickle", "ஊறுகாய்", "extra", "🫙", "tsp", "tsp", 10, 30, 0.2, 1, 2.8, 0.3, "veg", "cooked", 1, "", "oorugai"],
];

export const FOODS: Food[] = ROWS.map((r) => ({
  id: r[0], name: r[1], tamil: r[2] || undefined, cat: r[3], emoji: r[4], unit: r[5], units: r[6],
  grams: r[7], kcal: r[8], p: r[9], c: r[10], f: r[11], fib: r[12], diet: r[13], state: r[14], step: r[15],
  allergens: r[16] ? r[16].split(",") : [],
  aliases: r[17] ? r[17].split(",") : [],
  note: r[18],
}));

export const FOOD_BY_ID: Record<string, Food> = Object.fromEntries(FOODS.map((f) => [f.id, f]));

export const CAT_LABEL: Record<FoodCat, string> = {
  tiffin: "Tiffin", bread: "Chapati & roti", rice: "Rice & millets", gravy: "Sambar, rasam & kuzhambu",
  side: "Poriyal & sides", chutney: "Chutneys", protein: "Egg, meat, fish & paneer", snack: "Snacks",
  fruit: "Fruits", drink: "Drinks", treat: "Treats", raw: "Raw ingredients", extra: "Oil, ghee & extras",
};

export function fmtQty(q: number) {
  const whole = Math.floor(q + 1e-9);
  const frac = Math.round((q - whole) * 100) / 100;
  const map: Record<string, string> = { "0.25": "¼", "0.5": "½", "0.75": "¾" };
  const fs = map[String(frac)];
  if (frac === 0) return String(whole);
  if (fs) return whole ? `${whole}${fs}` : fs;
  return String(Math.round(q * 10) / 10);
}

export function portionLabel(food: Food, qty: number) {
  // Units that are already a measure ("2 tbsp", "½ cup", "30 g") are multiplied: "2 × 2 tbsp".
  if (/^[\d½¼¾]/.test(food.unit)) return qty === 1 ? food.unit : `${fmtQty(qty)} × ${food.unit}`;
  return `${fmtQty(qty)} ${qty > 1 ? food.units : food.unit}`;
}

export function nutritionFor(food: Food, qty: number) {
  const r1 = (n: number) => Math.round(n * qty * 10) / 10;
  return {
    kcal: Math.round(food.kcal * qty),
    protein: r1(food.p),
    carbs: r1(food.c),
    fat: r1(food.f),
    fibre: r1(food.fib),
    grams: Math.round(food.grams * qty),
  };
}

function norm(s: string) {
  return s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9஀-௿ ]/g, " ").replace(/\s+/g, " ").trim();
}

/** Lightweight ranked search across English names, Tamil names and aliases. */
export function searchFoods(q: string, limit = 20, pool: Food[] = FOODS): Food[] {
  const n = norm(q);
  if (!n) return pool.slice(0, limit);
  const words = n.split(" ");
  const scored: { f: Food; s: number }[] = [];
  for (const f of pool) {
    const hay = [f.name, f.tamil ?? "", ...f.aliases].map(norm);
    let s = 0;
    for (const h of hay) {
      if (h === n) s = Math.max(s, 100);
      else if (h.startsWith(n)) s = Math.max(s, 80);
      else if (h.includes(n)) s = Math.max(s, 60);
      else if (words.every((w) => h.includes(w))) s = Math.max(s, 40);
    }
    if (s) scored.push({ f, s: s - f.name.length / 100 });
  }
  return scored.sort((a, b) => b.s - a.s).slice(0, limit).map((x) => x.f);
}

/** Map an AI-recognised label to the closest database food (or null). */
export function matchFood(label: string): Food | null {
  const hits = searchFoods(label, 1);
  if (hits.length) return hits[0];
  // try each word, longest first (e.g. "chettinad chicken gravy" → chicken)
  const words = norm(label).split(" ").filter((w) => w.length > 3).sort((a, b) => b.length - a.length);
  for (const w of words) {
    const h = searchFoods(w, 1);
    if (h.length) return h[0];
  }
  return null;
}
