import React, { useState } from 'react';
import { type Ingredient, type CalculatedNeeds, type UserProfile } from '../types';
import { getDietRecommendations, suggestDishFromIngredients } from '../utils/calculations';

interface DietPlanDisplayProps {
  profile: UserProfile;
  needs: CalculatedNeeds;
  selectedIngredients: Ingredient[];
  onBack: () => void;
}

type MealType = 'Breakfast' | 'Lunch' | 'Snack' | 'Dinner';

const MEAL_DISTRIBUTION: { name: MealType; ratio: number; icon: string; time: string }[] = [
  { name: 'Breakfast', ratio: 0.25, icon: '🌅', time: '7:00 – 8:00 AM' },
  { name: 'Lunch',     ratio: 0.35, icon: '☀️',  time: '12:30 – 1:30 PM' },
  { name: 'Snack',     ratio: 0.10, icon: '🍎',  time: '4:00 – 4:30 PM' },
  { name: 'Dinner',    ratio: 0.30, icon: '🌙',  time: '7:30 – 8:30 PM' },
];

const CATEGORY_META: Record<string, { color: string; label: string }> = {
  Proteins: { color: '#f97316', label: '🥩 Protein' },
  Carbs:    { color: '#3b82f6', label: '🌾 Carb' },
  Fats:     { color: '#a855f7', label: '🫒 Fat' },
};

export const DietPlanDisplay: React.FC<DietPlanDisplayProps> = ({
  profile, needs, selectedIngredients, onBack,
}) => {
  const { bmi, targetCalories, macros } = needs;
  const { include, avoid } = getDietRecommendations(selectedIngredients, profile);
  const [expandedMeal, setExpandedMeal] = useState<string | null>('Breakfast');

  const bmiCategory = () => {
    if (bmi < 18.5) return { text: 'Underweight', color: 'var(--warning)' };
    if (bmi < 25)   return { text: 'Normal',      color: 'var(--success)' };
    if (bmi < 30)   return { text: 'Overweight',  color: 'var(--warning)' };
    return              { text: 'Obese',         color: 'var(--error)' };
  };
  const category = bmiCategory();

  const renderMealCard = (mealName: MealType, ratio: number, icon: string, time: string) => {
    const mealCalories = Math.round(targetCalories * ratio);
    const mealProtein  = Math.round(macros.proteinGr * ratio);
    const mealCarbs    = Math.round(macros.carbsGr   * ratio);
    const mealFats     = Math.round(macros.fatsGr    * ratio);

    const dish = suggestDishFromIngredients(selectedIngredients, mealName);
    const isExpanded = expandedMeal === mealName;

    // Serving size per ingredient
    const ingredientsWithServings = selectedIngredients.map((ing) => {
      let serving = 0;
      if (ing.category === 'Proteins' && ing.proteinPer100g > 0) {
        serving = Math.round((mealProtein / ing.proteinPer100g) * 100);
      } else if (ing.category === 'Carbs' && ing.carbsPer100g > 0) {
        serving = Math.round((mealCarbs / ing.carbsPer100g) * 100);
      } else if (ing.category === 'Fats' && ing.fatsPer100g > 0) {
        serving = Math.round((mealFats / ing.fatsPer100g) * 100);
      }
      return { ...ing, serving: Math.min(serving, 500) }; // cap at 500g for display sanity
    });

    return (
      <div
        key={mealName}
        className={`meal-card-v2 ${isExpanded ? 'expanded' : ''}`}
        onClick={() => setExpandedMeal(isExpanded ? null : mealName)}
      >
        {/* ── Meal Header Row ── */}
        <div className="meal-card-v2__header">
          <div className="meal-card-v2__left">
            <span className="meal-card-v2__meal-icon">{icon}</span>
            <div>
              <p className="meal-card-v2__meal-type">{mealName}</p>
              <p className="meal-card-v2__meal-time">{time}</p>
            </div>
          </div>
          <div className="meal-card-v2__right">
            <span className="meal-card-v2__kcal">{mealCalories} kcal</span>
            <span className={`meal-card-v2__chevron ${isExpanded ? 'rotated' : ''}`}>›</span>
          </div>
        </div>

        {/* ── Dish Suggestion Banner ── */}
        <div className="dish-suggestion">
          <span className="dish-suggestion__emoji">{dish.emoji}</span>
          <div className="dish-suggestion__content">
            <p className="dish-suggestion__name">{dish.name}</p>
            <p className="dish-suggestion__desc">{dish.description}</p>
          </div>
          <span className="dish-suggestion__time">⏱ {dish.cookTime}</span>
        </div>

        {/* ── Expanded Detail ── */}
        {isExpanded && (
          <div className="meal-card-v2__detail" onClick={(e) => e.stopPropagation()}>
            {/* Ingredients as macro pills */}
            <div className="meal-ingredients">
              <p className="meal-ingredients__title">Ingredients & Portions</p>
              <div className="meal-ingredients__list">
                {ingredientsWithServings.map((ing) => {
                  const meta = CATEGORY_META[ing.category] ?? { color: '#64748b', label: ing.category };
                  return (
                    <div key={ing.id} className="ingredient-pill" style={{ '--pill-color': meta.color } as React.CSSProperties}>
                      <span className="ingredient-pill__tag">{meta.label}</span>
                      <span className="ingredient-pill__name">{ing.name}</span>
                      <span className="ingredient-pill__amount">{ing.serving}g</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Macro split */}
            <div className="meal-macros-row">
              <div className="macro-chip macro-chip--protein">
                <span className="macro-chip__label">Protein</span>
                <span className="macro-chip__value">{mealProtein}g</span>
              </div>
              <div className="macro-chip macro-chip--carbs">
                <span className="macro-chip__label">Carbs</span>
                <span className="macro-chip__value">{mealCarbs}g</span>
              </div>
              <div className="macro-chip macro-chip--fats">
                <span className="macro-chip__label">Fats</span>
                <span className="macro-chip__value">{mealFats}g</span>
              </div>
            </div>

            {/* Prep tip */}
            <div className="prep-tip">
              <span className="prep-tip__icon">👨‍🍳</span>
              <p className="prep-tip__text"><strong>Prep Tip:</strong> {dish.prepTip}</p>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="glass-panel" style={{ animation: 'fadeInUp 0.6s ease' }}>
      {/* ── Page Header ── */}
      <div className="diet-plan-header">
        <h2 style={{ color: 'var(--accent-primary)', margin: 0 }}>Your Personalized Diet Plan</h2>
        <button onClick={onBack} className="btn-secondary">← Back</button>
      </div>

      {/* ── Stats Row ── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
        <div className="stat-box">
          <div className="label">Your BMI</div>
          <div className="value">{bmi}</div>
          <div style={{ fontSize: '0.8rem', color: category.color, fontWeight: 700 }}>{category.text}</div>
        </div>
        <div className="stat-box">
          <div className="label">Daily Target</div>
          <div className="value">{targetCalories} kcal</div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-tertiary)' }}>{profile.goal}</div>
        </div>
        <div className="stat-box">
          <div className="label">Macros (P / C / F)</div>
          <div className="value" style={{ fontSize: '1.1rem' }}>
            {macros.proteinGr}g / {macros.carbsGr}g / {macros.fatsGr}g
          </div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-tertiary)' }}>Daily targets</div>
        </div>
      </div>

      {/* ── Section: Daily Meal Schedule ── */}
      <div className="section-header">
        <h3>🗓️ Daily Meal Schedule</h3>
        <p className="section-sub">Click a meal to see the full breakdown & prep tips</p>
      </div>

      <div className="meal-schedule">
        {MEAL_DISTRIBUTION.map(({ name, ratio, icon, time }) =>
          renderMealCard(name, ratio, icon, time)
        )}
      </div>

      {/* ── Recommendations ── */}
      {(include.length > 0 || avoid.length > 0) && (
        <div className="recommendations" style={{ marginTop: '2rem' }}>
          <h3 style={{ marginBottom: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>
            Diet Recommendations
          </h3>
          <div style={{ display: 'flex', gap: '2rem', flexWrap: 'wrap' }}>
            {include.length > 0 && (
              <div style={{ flex: '1', minWidth: '200px' }}>
                <h4 style={{ color: 'var(--success)', marginBottom: '0.75rem' }}>✅ Include</h4>
                <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {include.map((item, idx) => (
                    <li key={idx} style={{ background: 'rgba(16,185,129,0.08)', padding: '0.5rem 0.75rem', borderRadius: '8px', fontSize: '0.9rem', borderLeft: '3px solid var(--success)' }}>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {avoid.length > 0 && (
              <div style={{ flex: '1', minWidth: '200px' }}>
                <h4 style={{ color: 'var(--error)', marginBottom: '0.75rem' }}>⚠️ Avoid</h4>
                <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {avoid.map((item, idx) => (
                    <li key={idx} style={{ background: 'rgba(239,68,68,0.08)', padding: '0.5rem 0.75rem', borderRadius: '8px', fontSize: '0.9rem', borderLeft: '3px solid var(--error)' }}>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── Pro Tip ── */}
      <div style={{ marginTop: '2rem', padding: '1.5rem', background: 'rgba(59, 130, 246, 0.05)', borderRadius: 'var(--radius-md)', border: '1px dashed var(--accent-primary)' }}>
        <h4 style={{ color: 'var(--accent-primary)', marginBottom: '0.5rem' }}>💧 Pro Tip:</h4>
        <p style={{ margin: 0, fontSize: '0.9rem' }}>
          Remember to stay hydrated! Aim for at least 3–4 liters of water daily. Consistency is key to reaching your goal of <strong>{profile.goal}</strong>.
        </p>
      </div>

      <div style={{ marginTop: '2rem', display: 'flex', justifyContent: 'center' }}>
        <button onClick={onBack} className="btn-secondary" style={{ padding: '0.8rem 2rem' }}>
          ← Back to Selection
        </button>
      </div>
    </div>
  );
};
