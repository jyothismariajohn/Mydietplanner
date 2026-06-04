import { useState, useMemo } from 'react';
import { type UserProfile, type Ingredient, type CalculatedNeeds } from './types';
import { UserProfileForm } from './components/UserProfileForm';
import { IngredientSelector } from './components/IngredientSelector';
import { DietPlanDisplay } from './components/DietPlanDisplay';
import { calculateNeeds } from './utils/calculations';
import './index.css';

function App() {
  console.log('App.tsx: component rendering');
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [profile, setProfile] = useState<UserProfile>({
    age: 25,
    gender: 'Male',
    weight: 75,
    height: 175,
    activityLevel: 'Moderately Active',
    goal: 'Weight Loss',
  });
  const [selectedIngredients, setSelectedIngredients] = useState<Ingredient[]>([]);

  const handleProfileChange = (updatedProfile: UserProfile) => {
    setProfile(updatedProfile);
  };

  const handleToggleIngredient = (ingredient: Ingredient) => {
    setSelectedIngredients((prev) =>
      prev.some((ing) => ing.id === ingredient.id)
        ? prev.filter((ing) => ing.id !== ingredient.id)
        : [...prev, ingredient]
    );
  };

  const needs: CalculatedNeeds = useMemo(() => calculateNeeds(profile), [profile]);

  const handleNext = () => {
    if (step === 1) setStep(2);
    else if (step === 2) setStep(3);
  };

  const handleBack = () => {
    if (step === 3) setStep(2);
    else if (step === 2) setStep(1);
  };

  return (
    <div className="app-container">
      <header>
        <h1>Smart Diet Planner</h1>
        <p className="hero-subtitle">
          Professional nutrition planning tailored to your body type and goals.
        </p>
      </header>

      <main className="main-content">
        {step === 1 && (
          <div style={{ maxWidth: '600px', margin: '0 auto', width: '100%' }}>
            <UserProfileForm 
              profile={profile} 
              onChange={handleProfileChange} 
              onSubmit={handleNext} 
            />
          </div>
        )}

        {step === 2 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
            <IngredientSelector 
              selectedIngredients={selectedIngredients} 
              onToggleIngredient={handleToggleIngredient} 
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '1rem' }}>
              <button onClick={handleBack} className="btn-secondary">Back</button>
              <button 
                onClick={handleNext} 
                className="btn-primary"
                disabled={selectedIngredients.length === 0}
              >
                Generate Diet Plan
              </button>
            </div>
            {selectedIngredients.length === 0 && (
              <p style={{ color: 'var(--warning)', textAlign: 'center', fontSize: '0.9rem' }}>
                Please select at least one ingredient from each category for better results.
              </p>
            )}
          </div>
        )}

        {step === 3 && (
          <DietPlanDisplay 
            profile={profile} 
            needs={needs} 
            selectedIngredients={selectedIngredients} 
            onBack={handleBack}
          />
        )}
      </main>

      <footer style={{ marginTop: 'auto', padding: '2rem 0', textAlign: 'center', color: 'var(--text-tertiary)', fontSize: '0.8rem' }}>
        <p>&copy; {new Date().getFullYear()} Smart Diet Planner. All rights reserved.</p>
        <p style={{ marginTop: '0.5rem' }}>Personalized nutrition, simplified.</p>
      </footer>
    </div>
  );
}

export default App;
