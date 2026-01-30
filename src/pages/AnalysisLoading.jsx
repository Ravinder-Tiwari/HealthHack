// src/pages/AnalysisLoading.jsx
import React, { useEffect, useState, useContext, useRef } from 'react';
import { LanguageContext } from '../context/LanguageContext';
import geminiService from '../services/api/geminiService';

const AnalysisLoading = ({ onNavigate, patientData }) => {
  const { currentLanguage } = useContext(LanguageContext);
  const [loadingStage, setLoadingStage] = useState('processing');
  const [error, setError] = useState(null);

  // 🔒 HARD GUARD: prevents multiple API calls
  const hasStartedRef = useRef(false);

  const text = {
    en: {
      analyzing: "Analyzing Your Symptoms...",
      processing: "Our AI is processing your information",
      completing: "Almost done, preparing results...",
      error: "Analysis Error",
      errorMessage: "Unable to complete analysis. Using standard recommendations.",
      retry: "Try Again",
      poweredBy: "Powered by Google Gemini AI"
    },
    hi: {
      analyzing: "आपके लक्षणों का विश्लेषण कर रहे हैं...",
      processing: "हमारी AI आपकी जानकारी को संसाधित कर रही है",
      completing: "लगभग हो गया, परिणाम तैयार कर रहे हैं...",
      error: "विश्लेषण त्रुटि",
      errorMessage: "विश्लेषण पूरा करने में असमर्थ। मानक सुझाव का उपयोग कर रहे हैं।",
      retry: "पुनः प्रयास करें",
      poweredBy: "Google Gemini AI द्वारा संचालित"
    }
  };

  const getText = (key) => {
    const currentText = text[currentLanguage] || text.en;
    return currentText[key] || text.en[key] || key;
  };

  useEffect(() => {
    // 🛑 Prevent duplicate execution
    if (hasStartedRef.current) return;
    hasStartedRef.current = true;

    let isCancelled = false;

    const performAnalysis = async () => {
      try {
        setLoadingStage('processing');
        await new Promise(resolve => setTimeout(resolve, 2000));

        if (isCancelled) return;
        setLoadingStage('completing');

        // 🔥 SINGLE Gemini call
        const analysisResult = await geminiService.analyzeSymptoms(patientData);

        if (isCancelled) return;

        localStorage.setItem('analysisResults', JSON.stringify(analysisResult));
        localStorage.setItem('patientData', JSON.stringify(patientData));

        await new Promise(resolve => setTimeout(resolve, 1000));

        if (!isCancelled) {
          onNavigate('results');
        }

      } catch (err) {
        console.error('Analysis error:', err);
        if (isCancelled) return;

        setError(err.message || 'Analysis failed');

        setTimeout(() => {
          if (isCancelled) return;

          const fallbackResult = geminiService.getMockResponse(patientData);
          localStorage.setItem('analysisResults', JSON.stringify(fallbackResult));
          localStorage.setItem('patientData', JSON.stringify(patientData));
          onNavigate('results');
        }, 2000);
      }
    };

    performAnalysis();

    return () => {
      isCancelled = true;
    };
  }, []); // ✅ EMPTY dependency array (intentional)

  const handleRetry = () => {
    window.location.reload();
  };

  const getLoadingMessage = () => {
    switch (loadingStage) {
      case 'processing':
        return getText('processing');
      case 'completing':
        return getText('completing');
      default:
        return getText('processing');
    }
  };

  const getProgressPercentage = () => {
    switch (loadingStage) {
      case 'processing':
        return '33%';
      case 'completing':
        return '85%';
      default:
        return '10%';
    }
  };

  if (error) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        color: 'white',
        textAlign: 'center',
        padding: '2rem'
      }}>
        <div style={{ fontSize: '4rem', marginBottom: '2rem' }}>⚠️</div>
        <h2>{getText('error')}</h2>
        <p>{getText('errorMessage')}</p>
        <button onClick={handleRetry}>{getText('retry')}</button>
      </div>
    );
  }

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      color: 'white',
      textAlign: 'center'
    }}>
      <div style={{ fontSize: '4rem', marginBottom: '2rem' }}>🔍</div>
      <h2>{getText('analyzing')}</h2>
      <p>{getLoadingMessage()}</p>

      <div style={{
        width: '300px',
        height: '6px',
        background: 'rgba(255,255,255,0.3)',
        borderRadius: '3px',
        marginTop: '2rem'
      }}>
        <div style={{
          width: getProgressPercentage(),
          height: '100%',
          background: 'linear-gradient(90deg, #4285f4, #34a853, #fbbc05, #ea4335)',
          transition: 'width 0.5s ease'
        }} />
      </div>

      <div style={{ marginTop: '2rem', fontSize: '0.7rem', opacity: 0.6 }}>
        {getText('poweredBy')}
      </div>
    </div>
  );
};

export default AnalysisLoading;
