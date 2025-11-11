export interface SuggestedDish {
  name: string;
}

export interface MacroNutrient {
  value: number;
  dv: number;
}
export interface OtherNutrient {
  name: string;
  amount: string;
  dv: number;
}

export interface NutritionInfo {
    calories: { value: number };
    protein: MacroNutrient;
    carbs: MacroNutrient;
    fat: MacroNutrient;
    other: OtherNutrient[];
}

export interface Recipe {
  recipeName: string;
  cookingTime: string;
  difficulty: string;
  ingredients: string[];
  instructions: string[];
  nutrition: NutritionInfo;
  suggestedDishes: SuggestedDish[];
}

export interface SavedRecipeItem {
  recipe: Recipe;
  image: string;
}
