import React, { useState, useRef } from 'react';
import type { Ingredient } from '../types';
import { availableIngredients } from './IngredientSelector';
import { analyzeImageForIngredients } from '../utils/gemini';

interface AIVisionScannerProps {
  onDetectionComplete: (detectedIngredients: Ingredient[]) => void;
}

export const AIVisionScanner: React.FC<AIVisionScannerProps> = ({ onDetectionComplete }) => {
  const [isScanning, setIsScanning] = useState(false);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [detectedItems, setDetectedItems] = useState<Ingredient[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = reader.result as string;
        setImagePreview(base64);
        startScan(base64);
      };
      reader.readAsDataURL(file);
    }
  };

  const startScan = async (base64Image: string) => {
    setIsScanning(true);
    setDetectedItems([]);
    setErrorMsg(null);

    try {
      // If there's an API key, we do real AI analysis
      if (import.meta.env.VITE_GEMINI_API_KEY) {
        const aiIngredients = await analyzeImageForIngredients(base64Image);
        
        // Match AI ingredients with existing sources if possible
        const processedIngredients = aiIngredients.map(aiItem => {
          const name = aiItem.name.toLowerCase();
          const match = availableIngredients.find(avail => {
            const availName = avail.name.toLowerCase();
            return availName === name || availName.includes(name) || name.includes(availName);
          });
          return match || aiItem;
        });

        setDetectedItems(processedIngredients);
        onDetectionComplete(processedIngredients);
      } else {
        // Fallback mock if no API key is provided
        console.warn("No VITE_GEMINI_API_KEY found, falling back to mock detection.");
        setTimeout(() => {
          const count = Math.floor(Math.random() * 2) + 1;
          const shuffled = [...availableIngredients].sort(() => 0.5 - Math.random());
          const selected = shuffled.slice(0, count);
          
          setDetectedItems(selected);
          onDetectionComplete(selected);
          setIsScanning(false);
        }, 3000);
        return; // wait for timeout
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to analyze image using AI.');
    } finally {
      setIsScanning(false);
    }
  };

  const triggerUpload = () => {
    fileInputRef.current?.click();
  };

  const resetScanner = () => {
    setImagePreview(null);
    setDetectedItems([]);
    setIsScanning(false);
    setErrorMsg(null);
    if (fileInputRef.current) {
        fileInputRef.current.value = '';
    }
  };

  return (
    <div className="ai-vision-box">
      <div style={{ marginBottom: '1rem' }}>
        <h3 style={{ color: 'var(--accent-secondary)', fontSize: '1.4rem' }}>
          ✨ AI Dish & Ingredient Scanner
        </h3>
        <p style={{ fontSize: '0.9rem' }}>
          Upload a photo of your meal or ingredients and let the AI detect the macronutrient sources!
        </p>
        {!import.meta.env.VITE_GEMINI_API_KEY && (
          <p style={{ fontSize: '0.8rem', color: 'var(--warning)', marginTop: '0.5rem' }}>
            Warning: Real AI detection requires VITE_GEMINI_API_KEY in .env. Currently using simulation mode.
          </p>
        )}
      </div>

      {!imagePreview ? (
        <div 
          onClick={triggerUpload}
          style={{ 
            cursor: 'pointer',
            padding: '2rem',
            border: '2px dashed var(--accent-secondary)',
            borderRadius: 'var(--radius-lg)',
            background: 'rgba(139, 92, 246, 0.05)',
            transition: 'all 0.3s ease'
          }}
        >
          <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>📸</div>
          <button className="btn-primary">Upload Photo</button>
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleFileChange} 
            accept="image/*" 
            style={{ display: 'none' }} 
          />
        </div>
      ) : (
        <div style={{ animation: 'scaleIn 0.3s ease-out' }}>
          <div className="scanner-container">
            <img src={imagePreview} alt="Preview" className="scanner-image" />
            {isScanning && <div className="scanner-laser"></div>}
          </div>

          {isScanning ? (
            <div className="ai-loading-text">
              ANALYZING PIXELS & EXTRACTING MACROS...
            </div>
          ) : errorMsg ? (
            <div style={{ marginTop: '1.5rem', color: 'var(--error)' }}>
               <p>⚠️ {errorMsg}</p>
               <button onClick={resetScanner} className="btn-secondary" style={{ marginTop: '1rem' }}>Try Again</button>
            </div>
          ) : (
            <div style={{ marginTop: '1.5rem' }}>
              <div style={{ marginBottom: '1rem' }}>
                <span style={{ fontWeight: 700, color: 'var(--success)' }}>
                  ✓ AI DETECTION COMPLETE
                </span>
              </div>
              <div style={{ marginBottom: '1.5rem' }}>
                {detectedItems.map(item => (
                  <span key={item.id} className="detect-tag" title={item.category}>
                    {item.name} ({item.category})
                  </span>
                ))}
              </div>
              <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
                <button onClick={resetScanner} className="btn-secondary">Scan New Photo</button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
