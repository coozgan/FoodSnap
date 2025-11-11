import React, { useState, useEffect } from 'react';
import { Recipe, OtherNutrient, SuggestedDish, SavedRecipeItem } from '../types';
import { generateImageForDish } from '../services/geminiService';
import { Spinner } from './Spinner';


interface RecipeScreenProps {
  recipe: Recipe;
  image: string;
  onBack: () => void;
  onSelectDish: (dishName: string) => void;
}

type Tab = 'Ingredients' | 'Instructions' | 'Nutrition';

const NutrientBar: React.FC<{
  label: string;
  value: number;
  unit: string;
  dv: number;
  color: string;
}> = ({ label, value, unit, dv, color }) => {
  const widthPercentage = Math.min(dv, 100);
  return (
    <div>
      <div className="flex justify-between items-center mb-1">
        <span className="font-semibold text-sm text-text-light dark:text-text-dark">{label}</span>
        <span className="text-sm text-subtext-light dark:text-subtext-dark">{value.toFixed(0)}{unit}</span>
      </div>
      <div className="relative w-full">
        <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2"></div>
        <div 
          className="absolute top-0 left-0 h-2 rounded-full" 
          style={{ width: `${widthPercentage}%`, backgroundColor: color, transition: 'width 0.5s ease-in-out' }}
        />
      </div>
       <div className="text-right text-xs mt-1 text-subtext-light dark:text-subtext-dark">{dv}% DV</div>
    </div>
  );
};

const NutrientGridItem: React.FC<{ nutrient: OtherNutrient, servings: number }> = ({ nutrient, servings }) => {
  const iconMap: Record<string, string> = {
    'Sodium': 'water_drop',
    'Vitamin C': 'spa',
    'Calcium': 'local_drink',
    'Iron': 'opacity',
  };
  
  const parseAmount = (amount: string) => {
    const value = parseFloat(amount);
    const unit = amount.replace(/[0-9.-]/g, '');
    return { value, unit };
  };
  
  const { value, unit } = parseAmount(nutrient.amount);
  const totalAmount = value * servings;
  const totalDv = nutrient.dv * servings;

  return (
    <div className="flex flex-col items-start gap-2 bg-surface-light dark:bg-surface-dark p-4 rounded-lg">
       <div className="flex items-center justify-center rounded-full bg-primary/20 text-primary size-10 shrink-0">
          <span className="material-symbols-outlined text-lg">{iconMap[nutrient.name] || 'science'}</span>
        </div>
      <p className="text-base font-semibold leading-normal flex-1 truncate text-text-light dark:text-text-dark">{nutrient.name}</p>
      <div className="w-full text-left">
        <p className="text-sm font-medium leading-normal text-text-light dark:text-text-dark">{`${totalAmount.toFixed(0)}${unit}`}</p>
        <p className="text-xs text-subtext-light dark:text-subtext-dark">{totalDv}% DV</p>
      </div>
    </div>
  );
};


export const RecipeScreen: React.FC<RecipeScreenProps> = ({ recipe, image, onBack, onSelectDish }) => {
  const [activeTab, setActiveTab] = useState<Tab>('Ingredients');
  const [servings, setServings] = useState(1);
  const [checkedIngredients, setCheckedIngredients] = useState<boolean[]>(
    () => Array(recipe.ingredients.length).fill(false)
  );
  const [suggestedDishImages, setSuggestedDishImages] = useState<Record<string, string>>({});
  const [loadingImages, setLoadingImages] = useState<Record<string, boolean>>({});
  const [isSaved, setIsSaved] = useState(false);
  const [shuffledSuggestions, setShuffledSuggestions] = useState<SuggestedDish[]>([]);

  useEffect(() => {
    if (!recipe) return;
    try {
      const savedRecipes: SavedRecipeItem[] = JSON.parse(localStorage.getItem('saved_recipes') || '[]');
      const alreadySaved = savedRecipes.some(item => item.recipe.recipeName === recipe.recipeName);
      setIsSaved(alreadySaved);
    } catch (error) {
      console.error("Failed to read saved recipes from localStorage", error);
      setIsSaved(false);
    }
  }, [recipe]);

  useEffect(() => {
    setCheckedIngredients(Array(recipe.ingredients.length).fill(false));
    setServings(1);
    setActiveTab('Ingredients');

    if (recipe.suggestedDishes) {
      const shuffleArray = (array: SuggestedDish[]) => {
          const newArray = [...array];
          for (let i = newArray.length - 1; i > 0; i--) {
              const j = Math.floor(Math.random() * (i + 1));
              [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
          }
          return newArray;
      };
      const shuffled = shuffleArray(recipe.suggestedDishes);
      setShuffledSuggestions(shuffled);

      const generateImages = async () => {
        const initialLoadingState: Record<string, boolean> = {};
        shuffled.forEach(dish => {
          initialLoadingState[dish.name] = true;
        });
        setLoadingImages(initialLoadingState);

        for (const dish of shuffled) {
          try {
            const generatedImage = await generateImageForDish(dish.name);
            setSuggestedDishImages(prev => ({ ...prev, [dish.name]: generatedImage }));
          } catch (error) {
            console.error(`Failed to generate image for ${dish.name}`, error);
          } finally {
            setLoadingImages(prev => ({ ...prev, [dish.name]: false }));
          }
        }
      };
      generateImages();
    }
    
    return () => {
        setSuggestedDishImages({});
        setLoadingImages({});
        setShuffledSuggestions([]);
    }
  }, [recipe]);

  const handleCheckboxChange = (index: number) => {
    const newCheckedState = [...checkedIngredients];
    newCheckedState[index] = !newCheckedState[index];
    setCheckedIngredients(newCheckedState);
  };
  
  const handleSaveToggle = () => {
    if (!recipe) return;

    try {
      const savedRecipes: SavedRecipeItem[] = JSON.parse(localStorage.getItem('saved_recipes') || '[]');

      if (isSaved) {
        if (window.confirm('Remove this recipe from your saved list?')) {
          const updatedRecipes = savedRecipes.filter(item => item.recipe.recipeName !== recipe.recipeName);
          localStorage.setItem('saved_recipes', JSON.stringify(updatedRecipes));
          setIsSaved(false);
        }
      } else {
        const newSavedRecipe: SavedRecipeItem = { recipe, image };
        if (!savedRecipes.some(item => item.recipe.recipeName === recipe.recipeName)) {
          const updatedRecipes = [...savedRecipes, newSavedRecipe];
          localStorage.setItem('saved_recipes', JSON.stringify(updatedRecipes));
          setIsSaved(true);
        }
      }
    } catch (error) {
      console.error("Failed to update saved recipes in localStorage", error);
    }
  };

  const handleShare = async () => {
    if (!recipe) return;

    if (navigator.share) {
      try {
        await navigator.share({
          title: recipe.recipeName,
          text: `Check out this delicious recipe for ${recipe.recipeName} from FoodSnap!`,
          url: window.location.href,
        });
      } catch (err) {
        // Silently fail if user cancels share dialog
      }
    } else if (navigator.clipboard) {
        try {
            await navigator.clipboard.writeText(window.location.href);
            alert('Recipe link copied to clipboard!');
        } catch (err) {
            console.error('Failed to copy recipe link: ', err);
            alert('Could not copy link to clipboard.');
        }
    } else {
        alert('Sharing is not supported on this browser.');
    }
  };
  
  const TabButton: React.FC<{ name: Tab }> = ({ name }) => (
    <button
      onClick={() => setActiveTab(name)}
      className="flex flex-col items-center justify-center pb-[13px] pt-4 flex-1"
    >
      <p className={`text-sm font-bold leading-normal tracking-[0.015em] ${activeTab === name ? 'text-text-light dark:text-text-dark' : 'text-subtext-light dark:text-subtext-dark'}`}>
        {name}
      </p>
       <div className={`w-full mt-3 h-[3px] ${activeTab === name ? 'bg-primary' : 'bg-transparent'}`}/>
    </button>
  );

  return (
    <div className="relative flex h-auto min-h-screen w-full flex-col font-display bg-background-light dark:bg-background-dark overflow-x-hidden">
      <div className="flex items-center p-4 pb-2 justify-between sticky top-0 z-20 bg-background-light dark:bg-background-dark">
        <button onClick={onBack} className="flex size-12 shrink-0 items-center justify-center rounded-full">
          <span className="material-symbols-outlined text-text-light dark:text-text-dark text-2xl">arrow_back</span>
        </button>
        <h2 className="text-text-light dark:text-text-dark text-lg font-bold leading-tight tracking-[-0.015em] flex-1 text-center">Recipe</h2>
        <div className="flex w-12 items-center justify-end">
          <button onClick={handleShare} className="flex items-center justify-center h-12 w-12 rounded-full">
            <span className="material-symbols-outlined text-text-light dark:text-text-dark text-2xl">share</span>
          </button>
        </div>
      </div>

      <div className="px-4 py-3">
        <div 
            className="w-full bg-center bg-no-repeat bg-cover flex flex-col justify-end overflow-hidden rounded-xl min-h-80" 
            style={{ backgroundImage: `url("${image}")` }}
        />
      </div>

      <h1 className="text-text-light dark:text-text-dark tracking-tight text-[32px] font-bold leading-tight px-4 text-left pb-3 pt-4">
        {recipe.recipeName}
      </h1>

      <div className="px-4 grid grid-cols-2">
        <div className="flex flex-col gap-1 border-t border-solid border-gray-200 dark:border-gray-700 py-4 pr-2">
          <p className="text-subtext-light dark:text-subtext-dark text-sm font-normal leading-normal">Cooking Time</p>
          <p className="text-text-light dark:text-text-dark text-base font-medium leading-normal">{recipe.cookingTime}</p>
        </div>
        <div className="flex flex-col gap-1 border-t border-solid border-gray-200 dark:border-gray-700 py-4 pl-2">
          <p className="text-subtext-light dark:text-subtext-dark text-sm font-normal leading-normal">Difficulty</p>
          <p className="text-text-light dark:text-text-dark text-base font-medium leading-normal">{recipe.difficulty}</p>
        </div>
      </div>

      <div className="pt-4 sticky top-[72px] bg-background-light dark:bg-background-dark z-20">
        <div className="flex border-b border-surface-light dark:border-surface-dark px-4 justify-between">
          <TabButton name="Ingredients" />
          <TabButton name="Instructions" />
          <TabButton name="Nutrition" />
        </div>
      </div>

      <div className="p-4">
        {activeTab === 'Ingredients' && (
          <div className="flex flex-col gap-4">
            {recipe.ingredients.map((ingredient, index) => (
              <label key={index} className="flex items-center gap-4 cursor-pointer">
                <input
                  type="checkbox"
                  checked={checkedIngredients[index]}
                  onChange={() => handleCheckboxChange(index)}
                  className="h-6 w-6 rounded border-2 border-gray-300 dark:border-gray-600 text-primary focus:ring-primary bg-transparent dark:bg-background-dark dark:checked:bg-primary"
                />
                <span className={`text-text-light dark:text-text-dark text-base ${checkedIngredients[index] ? 'line-through' : ''}`}>
                  {ingredient}
                </span>
              </label>
            ))}
          </div>
        )}
        {activeTab === 'Instructions' && (
            <ol className="list-decimal list-inside space-y-3 text-text-light dark:text-text-dark">
                {recipe.instructions.map((step, index) => (
                    <li key={index}>{step}</li>
                ))}
            </ol>
        )}
        {activeTab === 'Nutrition' && recipe.nutrition && (
          <div className="py-1">
              <div className="flex justify-between items-center pb-3">
                <h2 className="text-text-light dark:text-text-dark text-[22px] font-bold leading-tight tracking-[-0.015em]">Nutrition Facts</h2>
                <div className="flex items-center gap-2 rounded-full bg-surface-light dark:bg-surface-dark p-1">
                  <button onClick={() => setServings(s => Math.max(1, s - 1))} className="flex items-center justify-center size-8 rounded-full bg-background-light dark:bg-background-dark text-text-light dark:text-text-dark">
                    <span className="material-symbols-outlined text-base">remove</span>
                  </button>
                  <p className="text-sm font-medium whitespace-nowrap px-1">{servings} serving{servings > 1 ? 's' : ''}</p>
                  <button onClick={() => setServings(s => s + 1)} className="flex items-center justify-center size-8 rounded-full bg-background-light dark:bg-background-dark text-text-light dark:text-text-dark">
                    <span className="material-symbols-outlined text-base">add</span>
                  </button>
                </div>
              </div>
              <div className="bg-surface-light dark:bg-surface-dark p-4 rounded-lg">
                <div className="text-center mb-6">
                  <p className="text-sm text-subtext-light dark:text-subtext-dark">Amount Per Serving</p>
                  <p className="text-4xl font-bold text-text-light dark:text-text-dark">{Math.round(recipe.nutrition.calories.value * servings)}</p>
                  <p className="text-sm text-subtext-light dark:text-subtext-dark">Calories</p>
                </div>
                <div className="space-y-4">
                  <NutrientBar label="Fat" value={recipe.nutrition.fat.value * servings} unit="g" dv={recipe.nutrition.fat.dv * servings} color="#f59e0b" />
                  <NutrientBar label="Carbs" value={recipe.nutrition.carbs.value * servings} unit="g" dv={recipe.nutrition.carbs.dv * servings} color="#84cc16" />
                  <NutrientBar label="Protein" value={recipe.nutrition.protein.value * servings} unit="g" dv={recipe.nutrition.protein.dv * servings} color="#3b82f6" />
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-2 pt-4">
                {recipe.nutrition.other.map(nutrient => (
                  <NutrientGridItem key={nutrient.name} nutrient={nutrient} servings={servings} />
                ))}
              </div>

              <div className="pt-8 pb-4">
                  <p className="text-xs text-subtext-light dark:text-subtext-dark text-center">
                    Nutritional information is an estimate and may vary based on ingredients and preparation. Consult a nutritionist for personalized advice.
                  </p>
              </div>
          </div>
        )}
      </div>

      <div className="py-6 bg-background-light dark:bg-background-dark">
        <h3 className="text-lg font-bold text-text-light dark:text-text-dark px-4 pb-4">Suggestions for you</h3>
        <div className="flex gap-4 overflow-x-auto px-4 pb-4" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
          {shuffledSuggestions.map((dish, index) => (
            <div key={index} className="flex-none w-40 cursor-pointer" onClick={() => onSelectDish(dish.name)}>
              <div className="flex flex-col gap-2">
                 <div className="w-full h-28 bg-surface-light dark:bg-surface-dark rounded-lg flex items-center justify-center">
                    {loadingImages[dish.name] && <Spinner />}
                    {suggestedDishImages[dish.name] && (
                        <div 
                            className="w-full h-full bg-cover bg-center rounded-lg" 
                            style={{ backgroundImage: `url('${suggestedDishImages[dish.name]}')` }}
                        />
                    )}
                </div>
                <p className="font-semibold text-sm text-text-light dark:text-text-dark">{dish.name}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="sticky bottom-0 mt-auto bg-background-light/80 dark:bg-background-dark/80 backdrop-blur-sm p-4 border-t border-surface-light dark:border-surface-dark">
        <button 
          onClick={handleSaveToggle}
          className={`w-full h-14 font-bold text-base rounded-full flex items-center justify-center gap-2 transition-colors duration-200 ${
            isSaved 
            ? 'bg-green-600 hover:bg-green-700 text-white' 
            : 'bg-primary hover:bg-green-600 text-white'
          }`}
        >
          <span className="material-symbols-outlined">{isSaved ? 'check_circle' : 'bookmark_add'}</span>
          {isSaved ? 'Saved' : 'Save Recipe'}
        </button>
      </div>
    </div>
  );
};
