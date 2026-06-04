import { type UserProfile, type CalculatedNeeds, type Goal } from '../types';

export const calculateBMR = (profile: UserProfile): number => {
  const { weight, height, age, gender } = profile;
  
  // Mifflin-St Jeor Equation
  if (gender === 'Male') {
    return 10 * weight + 6.25 * height - 5 * age + 5;
  } else {
    return 10 * weight + 6.25 * height - 5 * age - 161;
  }
};

export const getActivityMultiplier = (level: UserProfile['activityLevel']): number => {
  switch (level) {
    case 'Sedentary': return 1.2;
    case 'Lightly Active': return 1.375;
    case 'Moderately Active': return 1.55;
    case 'Very Active': return 1.725;
    case 'Extra Active': return 1.9;
    default: return 1.2;
  }
};

export const getGoalModifier = (goal: Goal): number => {
  switch (goal) {
    case 'Weight Loss': return -500; // 500 calorie deficit
    case 'Muscle Building': return 500; // 500 calorie surplus
    case 'Nutrition-conscious': return 0; // Maintenance
    default: return 0;
  }
};

export const calculateNeeds = (profile: UserProfile): CalculatedNeeds => {
  const bmr = calculateBMR(profile);
  const tdee = Math.round(bmr * getActivityMultiplier(profile.activityLevel));
  const targetCalories = Math.round(tdee + getGoalModifier(profile.goal));

  // BMI Calculation
  // Height is in cm, convert to meters
  const heightInMeters = profile.height / 100;
  const bmi = Number((profile.weight / (heightInMeters * heightInMeters)).toFixed(1));

  // Macro Calculation based on Goal
  let proteinRatio = 0.3;
  let carbsRatio = 0.4;
  let fatsRatio = 0.3;

  if (profile.goal === 'Muscle Building') {
    proteinRatio = 0.3;
    carbsRatio = 0.5;
    fatsRatio = 0.2;
  } else if (profile.goal === 'Weight Loss') {
    proteinRatio = 0.4;
    carbsRatio = 0.3;
    fatsRatio = 0.3;
  }

  // 1g Protein = 4 calories, 1g Carbs = 4 calories, 1g Fat = 9 calories
  const proteinGr = Math.round((targetCalories * proteinRatio) / 4);
  const carbsGr = Math.round((targetCalories * carbsRatio) / 4);
  const fatsGr = Math.round((targetCalories * fatsRatio) / 9);

  return {
    bmi,
    targetCalories,
    macros: {
      proteinGr,
      carbsGr,
      fatsGr
    }
  };
};

// -----------------------------------------------------------------------------
// Dish Analysis & Recommendations
// -----------------------------------------------------------------------------

/**
 * Analyze a dish (set of selected ingredients) and provide simple diet recommendations
 * based on the user's goal and calculated macro targets.
 *
 * Returns two arrays:
 *  - include: ingredient categories or specific foods the user should add
 *  - avoid: ingredient categories or foods the user should limit/avoid
 */
export const getDietRecommendations = (
  selectedIngredients: import('../types').Ingredient[],
  profile: import('../types').UserProfile
): { include: string[]; avoid: string[] } => {
  // Calculate total macros from selected ingredients (per 100g assumed for simplicity)
  const totals = selectedIngredients.reduce(
    (acc, ing) => {
      acc.calories += ing.caloriesPer100g;
      acc.protein += ing.proteinPer100g;
      acc.carbs += ing.carbsPer100g;
      acc.fats += ing.fatsPer100g;
      return acc;
    },
    { calories: 0, protein: 0, carbs: 0, fats: 0 }
  );

  // Get target macros from existing calculation logic
  const { macros } = calculateNeeds(profile);

  const include: string[] = [];
  const avoid: string[] = [];

  // Simple heuristic: compare each macro percentage against target ratio
  const totalMacroGrams = totals.protein + totals.carbs + totals.fats;
  if (totalMacroGrams === 0) {
    // No ingredients selected – nothing to recommend yet
    return { include: [], avoid: [] };
  }
  const proteinPct = (totals.protein / totalMacroGrams) * 100;
  const carbsPct = (totals.carbs / totalMacroGrams) * 100;
  const fatsPct = (totals.fats / totalMacroGrams) * 100;

  // Desired ratios based on goal (mirroring calculateNeeds defaults)
  let targetProtein = 30,
    targetCarbs = 40,
    targetFats = 30;
  if (profile.goal === 'Muscle Building') {
    targetProtein = 30;
    targetCarbs = 50;
    targetFats = 20;
  } else if (profile.goal === 'Weight Loss') {
    targetProtein = 40;
    targetCarbs = 30;
    targetFats = 30;
  }

  // Evaluate each macro
  if (proteinPct < targetProtein) include.push('More protein‑rich foods (e.g., lean meats, legumes, tofu)');
  if (carbsPct > targetCarbs) avoid.push('Reduce carb‑dense foods (e.g., refined grains, sugary snacks)');
  if (fatsPct > targetFats) avoid.push('Limit high‑fat foods (e.g., fried items, heavy sauces)');

  // Category‑level hints based on selected ingredient categories
  const selectedCategories = new Set(selectedIngredients.map((i) => i.category));
  const allCategories: import('../types').IngredientCategory[] = ['Proteins', 'Carbs', 'Fats'];
  allCategories.forEach((cat) => {
    if (!selectedCategories.has(cat)) include.push(`Consider adding ${cat.toLowerCase()} sources`);
  });

  return { include, avoid };
};

// -----------------------------------------------------------------------------
// Dish Suggestion Engine
// -----------------------------------------------------------------------------

export interface DishSuggestion {
  name: string;
  emoji: string;
  description: string;
  prepTip: string;
  cookTime: string;
}

/**
 * Suggests a real dish that can be prepared using the selected ingredients.
 * Uses ingredient names and categories to find the best matching recipe.
 */
export const suggestDishFromIngredients = (
  ingredients: import('../types').Ingredient[],
  mealType: 'Breakfast' | 'Lunch' | 'Snack' | 'Dinner'
): DishSuggestion => {
  const names = ingredients.map((i) => i.name.toLowerCase());
  const categories = new Set(ingredients.map((i) => i.category));

  const hasProtein = categories.has('Proteins');
  const hasCarbs = categories.has('Carbs');
  const hasFats = categories.has('Fats');

  const has = (keyword: string) => names.some((n) => n.includes(keyword));

  // ── Keyword-driven matches (most specific first) ──────────────────────────

  // Egg-based combinations
  if (has('egg')) {
    if (mealType === 'Breakfast') {
      if (has('oat')) {
        return { name: 'Egg & Oat Power Bowl', emoji: '🥚', description: 'Scrambled eggs over oatmeal with a drizzle of healthy fats.', prepTip: 'Cook oats first, then top with soft scrambled eggs and a pinch of salt.', cookTime: '10 min' };
      }
      if (has('avocado') || has('bread')) {
        return { name: 'Avocado Egg Toast', emoji: '🥑', description: 'Poached or fried egg on top of avocado spread over toasted bread.', prepTip: 'Toast the bread, smash avocado with lemon juice, and top with a perfect egg.', cookTime: '7 min' };
      }
      return { name: 'Herb Scrambled Eggs', emoji: '🍳', description: 'Fluffy eggs scrambled with fresh herbs and a touch of butter.', prepTip: 'Beat eggs with a splash of milk, cook on low heat, and stir gently.', cookTime: '5 min' };
    }
    if (mealType === 'Lunch') {
      if (has('rice') || has('grain')) {
        return { name: 'Egg Fried Rice', emoji: '🍚', description: 'Quick stir-fried rice with scrambled eggs and garden vegetables.', prepTip: 'Sauté chopped veggies, add cooked rice and eggs, and splash with soy sauce.', cookTime: '10 min' };
      }
      return { name: 'Egg Salad Wrap', emoji: '🌯', description: 'Creamy chopped egg salad stuffed inside a whole-grain wrap.', prepTip: 'Boil eggs, mash with a touch of yogurt or mayo, celery, and roll in a wrap.', cookTime: '12 min' };
    }
    if (mealType === 'Snack') {
      return { name: 'Protein Egg Bites', emoji: '🥚', description: 'Convenient hard-boiled eggs or baked egg bites for on-the-go fuel.', prepTip: 'Boil eggs for 9 minutes, cool in ice water, peel, and sprinkle with pepper.', cookTime: '10 min' };
    }
    if (mealType === 'Dinner') {
      return { name: 'Garden Vegetable Frittata', emoji: '🥘', description: 'Fluffy baked egg dish packed with colorful seasonal vegetables.', prepTip: 'Whisk eggs, pour over sautéed vegetables in an oven-safe skillet, and bake until set.', cookTime: '20 min' };
    }
  }

  // Chicken-based combinations
  if (has('chicken')) {
    if (mealType === 'Breakfast') {
      if (has('bread') || has('toast')) {
        return { name: 'Chicken & Avocado Toast', emoji: '🍞', description: 'Sliced lean chicken breast with avocado spread on whole-grain toast.', prepTip: 'Use pre-cooked or shredded chicken breast to save time in the morning.', cookTime: '5 min' };
      }
      return { name: 'Morning Chicken Omelet', emoji: '🍳', description: 'Fluffy egg omelet stuffed with shredded chicken breast and spinach.', prepTip: 'Sauté shredded chicken first, pour beaten eggs over, and fold.', cookTime: '8 min' };
    }
    if (mealType === 'Lunch') {
      if (has('rice') || has('grain')) {
        return { name: 'Chicken Rice Bowl', emoji: '🍚', description: 'Sautéed or grilled chicken over steamed rice with fresh herbs.', prepTip: 'Season chicken with garlic and herbs. Grill 6-7 min per side. Serve over rice.', cookTime: '25 min' };
      }
      if (has('pasta') || has('noodle')) {
        return { name: 'Chicken Herb Pasta', emoji: '🍝', description: 'Tender chicken strips tossed with whole-grain pasta in olive oil.', prepTip: 'Boil pasta, sauté chicken with garlic, combine, and garnish with parsley.', cookTime: '20 min' };
      }
      return { name: 'Crisp Chicken Salad', emoji: '🥗', description: 'Sliced grilled chicken breast on a bed of fresh greens and cucumbers.', prepTip: 'Toss greens with a squeeze of lemon and olive oil before topping with warm chicken.', cookTime: '15 min' };
    }
    if (mealType === 'Snack') {
      return { name: 'Grilled Chicken & Hummus Wrap', emoji: '🌯', description: 'A light chicken wrap spread with creamy hummus and rolled tightly.', prepTip: 'Use a whole-wheat wrap, spread hummus, lay sliced chicken, and roll.', cookTime: '5 min' };
    }
    if (mealType === 'Dinner') {
      return { name: 'Herbed Grilled Chicken Plate', emoji: '🍗', description: 'Perfectly seasoned chicken breast grilled to perfection with side greens.', prepTip: 'Marinate chicken in lemon juice, garlic, and thyme for 15 minutes before cooking.', cookTime: '20 min' };
    }
  }

  // Salmon / Fish based combinations
  if (has('salmon') || has('tuna') || has('fish')) {
    const fishName = has('salmon') ? 'Salmon' : (has('tuna') ? 'Tuna' : 'Fish');
    if (mealType === 'Breakfast') {
      if (has('bread') || has('toast')) {
        return { name: `Smoked ${fishName} Toast`, emoji: '🍞', description: `Savory smoked ${fishName.toLowerCase()} on crispy whole-grain toast.`, prepTip: 'Spread a thin layer of low-fat cream cheese or avocado, top with fish.', cookTime: '5 min' };
      }
      return { name: `Savory ${fishName} Egg Scramble`, emoji: '🍳', description: `Soft scrambled eggs folded with delicate flakes of cooked ${fishName.toLowerCase()}.`, prepTip: 'Whisk eggs, cook until almost set, fold in cooked fish gently at the end.', cookTime: '8 min' };
    }
    if (mealType === 'Lunch') {
      if (has('rice') || has('grain')) {
        return { name: `${fishName} Rice Power Bowl`, emoji: '🍚', description: `Flaky cooked ${fishName.toLowerCase()} served over warm rice and greens.`, prepTip: 'Squeeze fresh lemon juice over the fish and rice for a bright flavor profile.', cookTime: '15 min' };
      }
      return { name: `${fishName} Avocado Salad`, emoji: '🥗', description: `Rich ${fishName.toLowerCase()} tossed with creamy avocado cubes and fresh greens.`, prepTip: 'Mash avocado with lime juice as a dressing, toss with lettuce and fish.', cookTime: '10 min' };
    }
    if (mealType === 'Snack') {
      return { name: `${fishName} Cucumber Bites`, emoji: '🥒', description: `Crisp cucumber rounds topped with seasoned ${fishName.toLowerCase()} salad.`, prepTip: 'Slice cucumber thick, top with a small dollop of mixed fish salad.', cookTime: '5 min' };
    }
    if (mealType === 'Dinner') {
      return { name: `Pan-Seared ${fishName} Fillet`, emoji: '🐟', description: `Beautifully seared ${fishName.toLowerCase()} cooked golden brown with light seasoning.`, prepTip: 'Sauté in olive oil skin-side down first to get a delicious crispy finish.', cookTime: '12 min' };
    }
  }

  // Beef-based
  if (has('beef') || has('steak')) {
    if (mealType === 'Breakfast') {
      return { name: 'Beef & Egg Morning Hash', emoji: '🍳', description: 'Lean beef cooked with potatoes or veggies, topped with a fried egg.', prepTip: 'Sauté ground beef or leftover steak strips with diced onions before adding the egg.', cookTime: '15 min' };
    }
    if (mealType === 'Lunch') {
      if (has('rice') || has('grain')) {
        return { name: 'Beef Rice Bowl', emoji: '🥩', description: 'Flavorful pan-seared beef strips served on top of fluffy rice.', prepTip: 'Cook beef on high heat quickly to keep it tender. Serve with a sprinkle of sesame seeds.', cookTime: '15 min' };
      }
      return { name: 'Beef & Greens Stir-Fry', emoji: '🥢', description: 'Quick stir-fried beef with mixed fresh greens and savory sauce.', prepTip: 'Thinly slice beef against the grain, flash fry, and toss with spinach or broccoli.', cookTime: '12 min' };
    }
    if (mealType === 'Snack') {
      return { name: 'Beef Jerky & Almonds', emoji: '🥜', description: 'A high-protein, zero-carb snack perfect for keeping hunger away.', prepTip: 'Choose low-sodium grass-fed beef jerky and pair with a handful of raw nuts.', cookTime: '2 min' };
    }
    if (mealType === 'Dinner') {
      return { name: 'Pan-Seared Sirloin Steak', emoji: '🥩', description: 'Perfectly seared juicy steak seasoned with garlic, salt, and pepper.', prepTip: 'Let the meat come to room temperature, sear in a hot pan for 3 min per side, then rest.', cookTime: '15 min' };
    }
  }

  // Tofu-based
  if (has('tofu')) {
    if (mealType === 'Breakfast') {
      return { name: 'Tofu Scramble', emoji: '🍳', description: 'Crumbled tofu seasoned with turmeric and herbs to mimic scrambled eggs.', prepTip: 'Mash tofu with a fork, cook with a pinch of turmeric, salt, and nutritional yeast.', cookTime: '8 min' };
    }
    if (mealType === 'Lunch') {
      if (has('rice')) {
        return { name: 'Crispy Tofu Rice Bowl', emoji: '🍚', description: 'Golden pan-fried tofu cubes served over hot rice with a light soy glaze.', prepTip: 'Press tofu well to extract water before cubing and pan-searing for a crispy texture.', cookTime: '20 min' };
      }
      return { name: 'Tofu Garden Salad', emoji: '🥗', description: 'Crisp green salad topped with marinated baked tofu cubes.', prepTip: 'Cube tofu, toss in soy sauce and garlic, bake at 200°C for 20 minutes, then toss with greens.', cookTime: '25 min' };
    }
    if (mealType === 'Snack') {
      return { name: 'Air-Fried Crispy Tofu Bites', emoji: '🍿', description: 'Crunchy bite-sized tofu cooked with minimal oil.', prepTip: 'Lightly coat pressed tofu cubes with cornstarch and air fry at 190°C for 15 minutes.', cookTime: '15 min' };
    }
    if (mealType === 'Dinner') {
      return { name: 'Sesame Ginger Tofu Stir-Fry', emoji: '🥢', description: 'Tofu and colorful veggies stir-fried in a zesty sesame-ginger sauce.', prepTip: 'Sauté garlic, ginger, and vegetables, add cooked tofu, and toss with sauce.', cookTime: '15 min' };
    }
  }

  // Paneer-based
  if (has('paneer')) {
    if (mealType === 'Breakfast') {
      return { name: 'Spiced Paneer Bhurji', emoji: '🧀', description: 'Crumbled paneer cooked with mild spices, onions, and tomatoes.', prepTip: 'Sauté onions and tomatoes, add crumbled paneer and a pinch of turmeric and garam masala.', cookTime: '10 min' };
    }
    if (mealType === 'Lunch') {
      return { name: 'Paneer Rice bowl', emoji: '🍚', description: 'Grilled paneer cubes seasoned and served over warm rice.', prepTip: 'Slightly pan-sear paneer cubes with cumin seeds and serve over basmati rice.', cookTime: '15 min' };
    }
    if (mealType === 'Snack') {
      return { name: 'Grilled Herb Paneer Cubes', emoji: '🍢', description: 'Lightly grilled paneer skewers seasoned with Italian herbs.', prepTip: 'Dust paneer with mixed herbs and a drop of olive oil, sear all sides on a grill pan.', cookTime: '8 min' };
    }
    if (mealType === 'Dinner') {
      return { name: 'Paneer Vegetable Sauté', emoji: '🥘', description: 'Paneer tossed with capsicum, onions, and mild spices.', prepTip: 'Sauté veggies on high heat, add paneer at the end so it stays soft and creamy.', cookTime: '12 min' };
    }
  }

  // Oats-based
  if (has('oat')) {
    if (mealType === 'Breakfast') {
      if (has('banana') || has('berry') || has('fruit')) {
        return { name: 'Fruit & Oat Porridge', emoji: '🫐', description: 'Creamy cooked oats topped with fresh fruits and seeds.', prepTip: 'Boil oats in milk or water, stir constantly, and top with fresh berries.', cookTime: '7 min' };
      }
      return { name: 'Nut Butter Overnight Oats', emoji: '🥜', description: 'Oats soaked in milk overnight with a rich dollop of peanut butter.', prepTip: 'Mix oats, milk, and peanut butter in a jar and refrigerate overnight.', cookTime: '5 min' };
    }
    if (mealType === 'Lunch') {
      return { name: 'Savory Vegetable Oats', emoji: '🥣', description: 'Oats cooked savory-style with mixed vegetables and spices.', prepTip: 'Sauté carrots and peas, add oats and vegetable broth, and cook until tender.', cookTime: '12 min' };
    }
    if (mealType === 'Snack') {
      return { name: 'Oat & Seed Energy Bites', emoji: '🍪', description: 'No-bake oat clusters rolled with seeds and honey.', prepTip: 'Mix rolled oats, ground flaxseed, honey, and nut butter, roll into balls, and chill.', cookTime: '10 min' };
    }
    if (mealType === 'Dinner') {
      return { name: 'Light Golden Turmeric Oats', emoji: '🥣', description: 'Soothing oats cooked with turmeric, black pepper, and herbs.', prepTip: 'Simmer oats with a pinch of turmeric, black pepper, and spinach leaves.', cookTime: '8 min' };
    }
  }

  // Bread / Toast based
  if (has('bread')) {
    if (mealType === 'Breakfast') {
      if (has('avocado')) {
        return { name: 'Classic Avocado Toast', emoji: '🥑', description: 'Smashed avocado seasoned with sea salt and red pepper flakes on toast.', prepTip: 'Toast bread to a golden brown, smash fresh ripe avocado, and spread evenly.', cookTime: '5 min' };
      }
      return { name: 'Nut Butter Morning Toast', emoji: '🍞', description: 'Crispy whole-grain toast spread with almond or peanut butter.', prepTip: 'Spread nut butter immediately after toasting so it melts slightly.', cookTime: '3 min' };
    }
    if (mealType === 'Lunch') {
      return { name: 'Toasted Veggie Sandwich', emoji: '🥪', description: 'Warm toasted sandwich stuffed with sliced cucumber, tomato, and lettuce.', prepTip: 'Use spicy mustard or hummus inside the bread for extra flavor without extra fat.', cookTime: '8 min' };
    }
    if (mealType === 'Snack') {
      return { name: 'Cinnamon Toast Bites', emoji: '🍞', description: 'Lighter toast strips dusted with a touch of sweet cinnamon.', prepTip: 'Lightly toast, slice into strips, brush with a drop of coconut oil, and dust with cinnamon.', cookTime: '5 min' };
    }
    if (mealType === 'Dinner') {
      return { name: 'Garlic Herb Toast & Soup Side', emoji: '🥣', description: 'Toasted garlic bread perfect for pairing with a light evening soup.', prepTip: 'Rub a cut garlic clove over hot toasted bread and drizzle with olive oil.', cookTime: '5 min' };
    }
  }

  // Avocado / healthy fats
  if (has('avocado')) {
    if (mealType === 'Breakfast') {
      return { name: 'Creamy Avocado Morning Spread', emoji: '🥑', description: 'Smashed avocado seasoned and served alongside soft breakfast items.', prepTip: 'Mash avocado with a squeeze of lime juice and a pinch of chili flakes.', cookTime: '5 min' };
    }
    if (mealType === 'Lunch') {
      return { name: 'Avocado Salad Bowl', emoji: '🥗', description: 'Creamy avocado chunks tossed in a refreshing seasonal green salad.', prepTip: 'Slice avocado right before serving to keep it fresh and green.', cookTime: '8 min' };
    }
    if (mealType === 'Snack') {
      return { name: 'Guacamole Bites', emoji: '🥑', description: 'Homemade chunky guacamole dip paired with fresh veggie sticks.', prepTip: 'Mash avocado with diced tomato, red onion, coriander, lime juice, and salt.', cookTime: '8 min' };
    }
    if (mealType === 'Dinner') {
      return { name: 'Avocado Stuffed Veggie Half', emoji: '🥑', description: 'Halved avocado stuffed with finely chopped fresh vegetables and herbs.', prepTip: 'Cut avocado in half, remove stone, fill the center with seasoned tomato salsa.', cookTime: '7 min' };
    }
  }

  // ── Category-combination fallbacks ────────────────────────────────────────
  const mealDefaults: Record<string, Record<string, DishSuggestion>> = {
    Breakfast: {
      all: { name: 'Balanced Power Breakfast', emoji: '☀️', description: 'A complete breakfast combining your selected protein, carbs, and healthy fats.', prepTip: 'Prepare each ingredient separately and plate together for a balanced start.', cookTime: '15 min' },
      proteinCarbs: { name: 'High-Energy Morning Bowl', emoji: '🥣', description: 'Protein and carbs combined for a high-energy morning.', prepTip: 'Combine your protein source with cooked carbs and season to taste.', cookTime: '10 min' },
      proteinFats: { name: 'Keto-Style Breakfast', emoji: '🍳', description: 'Protein with healthy fats for a low-carb morning boost.', prepTip: 'Cook your protein in a healthy fat like olive oil or avocado oil.', cookTime: '10 min' },
    },
    Lunch: {
      all: { name: 'Macro-Balanced Lunch Bowl', emoji: '🥗', description: 'A complete lunch with protein, carbs, and fats for sustained afternoon energy.', prepTip: 'Assemble ingredients in a bowl, season with herbs and a squeeze of lemon.', cookTime: '20 min' },
      proteinCarbs: { name: 'Protein & Carb Power Plate', emoji: '🍽️', description: 'Perfect fuel for an active afternoon with lean protein and complex carbs.', prepTip: 'Grill or bake your protein, serve alongside cooked carbs.', cookTime: '20 min' },
      proteinFats: { name: 'High-Satiety Lunch Plate', emoji: '🥩', description: 'Protein-fat combo that keeps you full and focused through the afternoon.', prepTip: 'Cook protein in a healthy fat, serve with a side salad.', cookTime: '15 min' },
    },
    Snack: {
      all: { name: 'Balanced Energy Snack', emoji: '🫙', description: 'A well-rounded mini-meal to keep you going between main meals.', prepTip: 'Keep portions small — aim for about 10–15% of your daily calories.', cookTime: '5 min' },
      proteinFats: { name: 'Protein-Fat Snack', emoji: '🥜', description: 'A satisfying protein and fat snack to curb hunger without spiking blood sugar.', prepTip: 'Mix ingredients into a small bowl or eat as separate bites.', cookTime: '2 min' },
      proteinCarbs: { name: 'Pre/Post-Workout Snack', emoji: '⚡', description: 'Protein and quick carbs — ideal before or after exercise.', prepTip: 'Eat 30–45 minutes before or after a workout for best results.', cookTime: '5 min' },
    },
    Dinner: {
      all: { name: 'Recovery Dinner Bowl', emoji: '🌙', description: 'A complete evening meal to support muscle repair and overnight recovery.', prepTip: 'Keep dinner lighter on carbs if your goal is weight loss, heavier if muscle building.', cookTime: '25 min' },
      proteinCarbs: { name: 'Muscle-Building Dinner', emoji: '💪', description: 'Protein and carbs at dinner to fuel overnight muscle synthesis.', prepTip: 'Cook protein to your preferred method, pair with slow-digesting carbs.', cookTime: '25 min' },
      proteinFats: { name: 'Low-Carb Evening Plate', emoji: '🥦', description: 'A hearty protein-fat dinner that promotes fat burning overnight.', prepTip: 'Sauté or bake protein in healthy fats, serve with non-starchy vegetables.', cookTime: '20 min' },
    },
  };

  const mealMap = mealDefaults[mealType] || mealDefaults['Lunch'];
  if (hasProtein && hasCarbs && hasFats) return mealMap.all;
  if (hasProtein && hasCarbs) return mealMap.proteinCarbs;
  if (hasProtein && hasFats) return mealMap.proteinFats;

  // Ultimate fallback
  return { name: 'Custom Nutrition Meal', emoji: '🍴', description: 'A meal crafted from your selected ingredients to meet your nutritional targets.', prepTip: 'Prepare your selected ingredients using your preferred cooking method.', cookTime: '15–20 min' };
};

