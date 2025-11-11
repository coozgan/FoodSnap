import React, { useState, useEffect } from 'react';
import { Recipe, SavedRecipeItem } from '../types';

interface SavedRecipesScreenProps {
  onBack: () => void;
  onSelectRecipe: (recipe: Recipe, image: string) => void;
}

export const SavedRecipesScreen: React.FC<SavedRecipesScreenProps> = ({ onBack, onSelectRecipe }) => {
  const [savedRecipes, setSavedRecipes] = useState<SavedRecipeItem[]>([]);

  useEffect(() => {
    try {
      const storedRecipes = JSON.parse(localStorage.getItem('saved_recipes') || '[]');
      setSavedRecipes(storedRecipes);
    } catch (error) {
      console.error("Failed to load saved recipes:", error);
      setSavedRecipes([]);
    }
  }, []);

  return (
    <div className="relative flex h-auto min-h-screen w-full flex-col font-display bg-background-light dark:bg-background-dark">
      {/* Header */}
      <div className="flex items-center p-4 pb-2 justify-between sticky top-0 z-20 bg-background-light dark:bg-background-dark">
        <button onClick={onBack} className="flex size-12 shrink-0 items-center justify-center rounded-full">
          <span className="material-symbols-outlined text-text-light dark:text-text-dark text-2xl">arrow_back</span>
        </button>
        <h2 className="text-text-light dark:text-text-dark text-lg font-bold leading-tight tracking-[-0.015em] flex-1 text-center">Saved Recipes</h2>
        <div className="w-12"></div> {/* Spacer */}
      </div>
      
      {/* Content */}
      <div className="p-4 flex-grow">
        {savedRecipes.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center py-20">
            <span className="material-symbols-outlined text-6xl text-subtext-light dark:text-subtext-dark mb-4">bookmark</span>
            <p className="text-lg font-bold text-text-light dark:text-text-dark">No Saved Recipes</p>
            <p className="text-subtext-light dark:text-subtext-dark max-w-xs mx-auto">Your saved recipes will appear here. Start exploring and save your favorites!</p>
            <button onClick={onBack} className="mt-6 bg-primary text-white font-bold py-3 px-8 rounded-full">Find Recipes</button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4">
            {savedRecipes.map((item, index) => (
              <div key={index} className="flex flex-col gap-2 cursor-pointer group" onClick={() => onSelectRecipe(item.recipe, item.image)}>
                <div 
                  className="w-full h-40 bg-cover bg-center rounded-lg bg-surface-light dark:bg-surface-dark transition-transform duration-300 group-hover:scale-105"
                  style={{ backgroundImage: `url('${item.image}')` }}
                />
                <p className="font-semibold text-sm text-text-light dark:text-text-dark line-clamp-2">{item.recipe.recipeName}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
