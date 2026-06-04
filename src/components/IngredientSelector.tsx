import { type Ingredient, type IngredientCategory } from '../types';
import { AIVisionScanner } from './AIVisionScanner';

export const availableIngredients: Ingredient[] = [
  // Proteins
  { id: 'p1', name: 'Chicken Breast', category: 'Proteins', caloriesPer100g: 165, proteinPer100g: 31, carbsPer100g: 0, fatsPer100g: 3.6 },
  { id: 'p2', name: 'Tofu', category: 'Proteins', caloriesPer100g: 144, proteinPer100g: 16, carbsPer100g: 3, fatsPer100g: 9 },
  { id: 'p3', name: 'Lentils', category: 'Proteins', caloriesPer100g: 116, proteinPer100g: 9, carbsPer100g: 20, fatsPer100g: 0.4 },
  { id: 'p4', name: 'Eggs', category: 'Proteins', caloriesPer100g: 155, proteinPer100g: 13, carbsPer100g: 1.1, fatsPer100g: 11 },
  { id: 'p5', name: 'Whey Protein', category: 'Proteins', caloriesPer100g: 350, proteinPer100g: 80, carbsPer100g: 4, fatsPer100g: 1.5 },
  { id: 'p6', name: 'Salmon', category: 'Proteins', caloriesPer100g: 208, proteinPer100g: 20, carbsPer100g: 0, fatsPer100g: 13 },
  // Carbs
  { id: 'c1', name: 'Oats', category: 'Carbs', caloriesPer100g: 389, proteinPer100g: 16.9, carbsPer100g: 66.3, fatsPer100g: 6.9 },
  { id: 'c2', name: 'Brown Rice', category: 'Carbs', caloriesPer100g: 111, proteinPer100g: 2.6, carbsPer100g: 23, fatsPer100g: 0.9 },
  { id: 'c3', name: 'Sweet Potato', category: 'Carbs', caloriesPer100g: 86, proteinPer100g: 1.6, carbsPer100g: 20.1, fatsPer100g: 0.1 },
  { id: 'c4', name: 'Quinoa', category: 'Carbs', caloriesPer100g: 120, proteinPer100g: 4.4, carbsPer100g: 21.3, fatsPer100g: 1.9 },
  { id: 'c5', name: 'Whole Wheat Bread', category: 'Carbs', caloriesPer100g: 252, proteinPer100g: 12.5, carbsPer100g: 42.7, fatsPer100g: 3.5 },
  // Fats
  { id: 'f1', name: 'Avocado', category: 'Fats', caloriesPer100g: 160, proteinPer100g: 2, carbsPer100g: 8.5, fatsPer100g: 14.7 },
  { id: 'f2', name: 'Olive Oil', category: 'Fats', caloriesPer100g: 884, proteinPer100g: 0, carbsPer100g: 0, fatsPer100g: 100 },
  { id: 'f3', name: 'Almonds', category: 'Fats', caloriesPer100g: 579, proteinPer100g: 21.2, carbsPer100g: 21.6, fatsPer100g: 49.9 },
  { id: 'f4', name: 'Peanut Butter', category: 'Fats', caloriesPer100g: 588, proteinPer100g: 25, carbsPer100g: 20, fatsPer100g: 50 },
];

interface IngredientSelectorProps {
  selectedIngredients: Ingredient[];
  onToggleIngredient: (ingredient: Ingredient) => void;
}

export const IngredientSelector: React.FC<IngredientSelectorProps> = ({ selectedIngredients, onToggleIngredient }) => {
  const isSelected = (id: string) => selectedIngredients.some((ing) => ing.id === id);

  const handleDetection = (detected: Ingredient[]) => {
    detected.forEach(item => {
      // Only select if not already selected
      if (!isSelected(item.id)) {
        onToggleIngredient(item);
      }
    });
  };

  const renderCategory = (category: IngredientCategory) => {
    const items = availableIngredients.filter((ing) => ing.category === category);
    
    return (
      <div key={category} style={{ marginBottom: '2rem' }}>
        <h3 style={{ color: 'var(--text-secondary)', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>
          {category} Sources
        </h3>
        <div className="ingredient-grid">
          {items.map((ingredient) => (
            <div
              key={ingredient.id}
              className={`ingredient-card ${isSelected(ingredient.id) ? 'selected' : ''}`}
              onClick={() => onToggleIngredient(ingredient)}
            >
              <div className="name">{ingredient.name}</div>
              <div className="macros">
                <div>P: {ingredient.proteinPer100g}g</div>
                <div>C: {ingredient.carbsPer100g}g</div>
                <div>F: {ingredient.fatsPer100g}g</div>
                <div>{ingredient.caloriesPer100g} kcal</div>
              </div>
              {isSelected(ingredient.id) && (
                <div style={{ position: 'absolute', top: '5px', right: '5px', color: 'var(--accent-primary)' }}>
                  ✓
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  };

  const aiDetectedIngredients = selectedIngredients.filter(
    (sel) => !availableIngredients.some((avail) => avail.id === sel.id)
  );

  return (
    <div className="glass-panel" style={{ animation: 'scaleIn 0.5s ease forwards' }}>
      <h2 style={{ marginBottom: '1rem', color: 'var(--accent-secondary)' }}>Select Your Preferred Foods</h2>
      
      <AIVisionScanner onDetectionComplete={handleDetection} />

      {aiDetectedIngredients.length > 0 && (
        <div style={{ marginBottom: '2rem', padding: '1.5rem', background: 'rgba(16, 185, 129, 0.05)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--success)' }}>
          <h3 style={{ color: 'var(--success)', marginBottom: '1rem' }}>🤖 AI Detected Ingredients</h3>
          <div className="ingredient-grid">
            {aiDetectedIngredients.map((ingredient) => (
              <div
                key={ingredient.id}
                className="ingredient-card selected"
                onClick={() => onToggleIngredient(ingredient)}
              >
                <div className="name">{ingredient.name}</div>
                <div className="macros">
                  <div style={{ color: 'var(--success)' }}>{ingredient.category}</div>
                  <div>P: {ingredient.proteinPer100g}g</div>
                  <div>C: {ingredient.carbsPer100g}g</div>
                  <div>F: {ingredient.fatsPer100g}g</div>
                </div>
                <div style={{ position: 'absolute', top: '5px', right: '5px', color: 'var(--success)' }}>
                  ✓
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <p style={{ marginTop: '2rem' }}>Or choose manually from the ingredients below:</p>
      
      {renderCategory('Proteins')}
      {renderCategory('Carbs')}
      {renderCategory('Fats')}
    </div>
  );
};
