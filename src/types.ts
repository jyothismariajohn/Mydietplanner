export type Goal = 'Muscle Building' | 'Weight Loss' | 'Nutrition-conscious';
export type ActivityLevel = 'Sedentary' | 'Lightly Active' | 'Moderately Active' | 'Very Active' | 'Extra Active';

export interface UserProfile {
  age: number;
  gender: 'Male' | 'Female';
  weight: number; // in kg
  height: number; // in cm
  activityLevel: ActivityLevel;
  goal: Goal;
}

export type MacroRatio = {
  protein: number;
  carbs: number;
  fats: number;
};

export interface CalculatedNeeds {
  bmi: number;
  targetCalories: number;
  macros: {
    proteinGr: number;
    carbsGr: number;
    fatsGr: number;
  };
}

export type IngredientCategory = 'Proteins' | 'Carbs' | 'Fats';

export interface Ingredient {
  id: string;
  name: string;
  category: IngredientCategory;
  caloriesPer100g: number;
  proteinPer100g: number;
  carbsPer100g: number;
  fatsPer100g: number;
}
