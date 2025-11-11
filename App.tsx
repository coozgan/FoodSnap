
import React, { useState, useCallback, useRef } from 'react';
import { Spinner } from './components/Spinner';
import { getRecipeFromImage, getRecipeFromName, generateImageForDish } from './services/geminiService';
import { Recipe } from './types';
import { RecipeScreen } from './components/RecipeScreen';
import { SavedRecipesScreen } from './components/SavedRecipesScreen';

type View = 'camera' | 'loading' | 'result' | 'error' | 'saved';

const App: React.FC = () => {
  const [view, setView] = useState<View>('camera');
  const [image, setImage] = useState<string | null>(null);
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loadingMessage, setLoadingMessage] = useState('Finding the perfect recipe...');
  
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);


  const handleImageSubmit = useCallback(async (file: File) => {
    setView('loading');
    setLoadingMessage('Analyzing your photo...');
    setError(null);
    setRecipe(null);
    const imageUrl = URL.createObjectURL(file);
    setImage(imageUrl);

    try {
      const base64data = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          const result = reader.result as string;
          resolve(result.split(',')[1]);
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });

      const generatedRecipe = await getRecipeFromImage(base64data);
      
      if (generatedRecipe.recipeName.toLowerCase().includes('food not found')) {
        setError("Oops! It looks like there's no food in that picture. Please try snapping a photo of a delicious dish.");
        setView('error');
        return;
      }

      setRecipe(generatedRecipe);
      setView('result');

    } catch (err) {
      console.error(err);
      setError('Sorry, I couldn\'t find a recipe for that dish. Please try another photo.');
      setView('error');
    }
  }, []);
  
  const handleRecipeSearch = useCallback(async (dishName: string) => {
    setView('loading');
    setLoadingMessage(`Getting recipe for ${dishName}...`);
    setError(null);
    setRecipe(null);
    setImage(null);

    try {
      const [newRecipe, newImage] = await Promise.all([
        getRecipeFromName(dishName),
        generateImageForDish(dishName)
      ]);
      
      setRecipe(newRecipe);
      setImage(newImage);
      setView('result');
    } catch (err) {
      console.error(err);
      setError(`Sorry, I couldn't find a recipe for ${dishName}. Please try again.`);
      setView('error');
    }
  }, []);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      handleImageSubmit(file);
    }
    event.target.value = '';
  };

  const triggerGalleryUpload = () => {
    galleryInputRef.current?.click();
  };

  const triggerCameraCapture = () => {
    cameraInputRef.current?.click();
  };

  const handleReset = () => {
    setView('camera');
    setImage(null);
    setRecipe(null);
    setError(null);
  };
  
  const handleShowSaved = () => {
    setView('saved');
  };

  const handleSelectSavedRecipe = (savedRecipe: Recipe, savedImage: string) => {
    setRecipe(savedRecipe);
    setImage(savedImage);
    setView('result');
  };

  if (view === 'saved') {
    return <SavedRecipesScreen onBack={handleReset} onSelectRecipe={handleSelectSavedRecipe} />;
  }

  if (view === 'result' && recipe && image) {
    return <RecipeScreen recipe={recipe} image={image} onBack={handleReset} onSelectDish={handleRecipeSearch} />;
  }
  
  return (
    <div className="h-full w-full mx-auto max-w-lg flex items-center justify-center p-0 sm:p-4">
      <input type="file" accept="image/*" ref={galleryInputRef} onChange={handleFileChange} className="hidden" />
      <input type="file" accept="image/*" capture="environment" ref={cameraInputRef} onChange={handleFileChange} className="hidden" />

      <div className="relative bg-white dark:bg-surface-dark rounded-none sm:rounded-[2.5rem] shadow-2xl w-full h-full max-h-[850px] flex flex-col">
        {/* Header */}
        <header className="flex justify-center items-center pt-6 pb-2 px-6 flex-shrink-0">
          <h1 className="text-xl font-bold text-text-light dark:text-text-dark">FoodSnap</h1>
        </header>

        {/* Main content area */}
        <main className="flex-grow flex flex-col justify-between px-6 pb-6 mt-2">
          {/* Image/Camera trigger area */}
          <div 
            className="relative flex-grow rounded-2xl overflow-hidden cursor-pointer group"
            onClick={triggerCameraCapture} // Click image to open camera
          >
            <img 
              src="https://storage.cloud.google.com/joshyfruit-hackathon-assets-bucket/asset/img/food-snap-bg.png" 
              alt="A vibrant caprese salad on a white plate"
              className="absolute inset-0 w-full h-full object-cover transition-transform duration-300 group-hover:scale-105" 
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent flex items-end justify-center p-6">
                <div className="flex shrink-0 items-center justify-center rounded-full size-20 bg-white/80 backdrop-blur-sm text-black ring-4 ring-white/30">
                  <span className="material-symbols-outlined text-primary text-5xl" style={{ fontVariationSettings: "'FILL' 1" }}>photo_camera</span>
                </div>
            </div>
          </div>

          {/* Bottom Action Section */}
          <div className="pt-8 flex-shrink-0">
              <div className="text-center">
                  <h2 className="text-2xl font-bold text-text-light dark:text-text-dark flex items-center justify-center gap-2">
                      What are you cooking?
                      <span className="material-symbols-outlined text-primary text-3xl">restaurant</span>
                  </h2>
              </div>
              <div className="mt-6 flex flex-col sm:flex-row gap-4">
                  <button onClick={triggerGalleryUpload} className="w-full h-14 font-bold text-base rounded-full flex items-center justify-center gap-2 transition-colors duration-200 bg-primary hover:bg-green-600 text-white">
                      Browse Photo Library
                  </button>
                  <button onClick={handleShowSaved} className="w-full h-14 font-bold text-base rounded-full flex items-center justify-center gap-2 transition-colors duration-200 bg-gray-100 hover:bg-gray-200 dark:bg-surface-dark dark:hover:bg-gray-700 text-text-light dark:text-text-dark">
                      Recent Snaps
                  </button>
              </div>
          </div>
        </main>

        {/* Loading/Error Overlay */}
        {(view === 'loading' || view === 'error') && (
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50 rounded-none sm:rounded-[2.5rem]">
            {view === 'loading' && (
              <div className="text-center text-white flex flex-col items-center gap-4">
                <Spinner />
                <p>{loadingMessage}</p>
              </div>
            )}
            {view === 'error' && (
              <div className="bg-white dark:bg-surface-dark p-6 rounded-lg text-center shadow-xl">
                <p className="text-text-light dark:text-text-dark">{error}</p>
                <button onClick={handleReset} className="mt-4 bg-primary text-white font-bold py-2 px-6 rounded-full">Try Again</button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default App;