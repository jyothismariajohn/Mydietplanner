import React from 'react';
import { type UserProfile } from '../types';

interface UserProfileFormProps {
  profile: UserProfile;
  onChange: (profile: UserProfile) => void;
  onSubmit: () => void;
}

export const UserProfileForm: React.FC<UserProfileFormProps> = ({ profile, onChange, onSubmit }) => {
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    onChange({
      ...profile,
      [name]: name === 'age' || name === 'weight' || name === 'height' ? Number(value) : value,
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit();
  };

  return (
    <div className="glass-panel">
      <h2 style={{ marginBottom: '1.5rem', color: 'var(--accent-primary)' }}>Your Profile</h2>
      <form onSubmit={handleSubmit}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
          <div className="form-group">
            <label htmlFor="age">Age</label>
            <input
              type="number"
              id="age"
              name="age"
              value={profile.age || ''}
              onChange={handleChange}
              min="15"
              max="100"
              required
            />
          </div>
          <div className="form-group">
            <label htmlFor="gender">Gender</label>
            <select id="gender" name="gender" value={profile.gender} onChange={handleChange}>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
            </select>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
          <div className="form-group">
            <label htmlFor="weight">Weight (kg)</label>
            <input
              type="number"
              id="weight"
              name="weight"
              value={profile.weight || ''}
              onChange={handleChange}
              min="30"
              max="300"
              required
            />
          </div>
          <div className="form-group">
            <label htmlFor="height">Height (cm)</label>
            <input
              type="number"
              id="height"
              name="height"
              value={profile.height || ''}
              onChange={handleChange}
              min="100"
              max="250"
              required
            />
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="activityLevel">Activity Level</label>
          <select id="activityLevel" name="activityLevel" value={profile.activityLevel} onChange={handleChange}>
            <option value="Sedentary">Sedentary (Office job, little to no exercise)</option>
            <option value="Lightly Active">Lightly Active (1-3 days/week exercise)</option>
            <option value="Moderately Active">Moderately Active (3-5 days/week exercise)</option>
            <option value="Very Active">Very Active (6-7 days/week hard exercise)</option>
            <option value="Extra Active">Extra Active (Very hard exercise & physical job)</option>
          </select>
        </div>

        <div className="form-group">
          <label htmlFor="goal">Primary Goal</label>
          <select id="goal" name="goal" value={profile.goal} onChange={handleChange}>
            <option value="Weight Loss">Weight Loss (Caloric Deficit)</option>
            <option value="Muscle Building">Muscle Building (Caloric Surplus)</option>
            <option value="Nutrition-conscious">Nutrition Conscious (Maintenance)</option>
          </select>
        </div>

        <button type="submit" className="btn-primary" style={{ width: '100%', marginTop: '1rem' }}>
          Calculate Needs & Next Step
        </button>
      </form>
    </div>
  );
};
