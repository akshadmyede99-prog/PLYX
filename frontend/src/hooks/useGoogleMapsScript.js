import { useState, useEffect } from 'react';

export const useGoogleMapsScript = (apiKey) => {
  const [isLoaded, setIsLoaded] = useState(false);
  const [loadError, setLoadError] = useState(null);

  useEffect(() => {
    if (!apiKey) {
      setLoadError(new Error('Google Maps API key is not defined'));
      return;
    }

    if (window.google && window.google.maps) {
      setIsLoaded(true);
      return;
    }

    const scriptId = 'google-maps-script';
    let script = document.getElementById(scriptId);

    if (!script) {
      script = document.createElement('script');
      script.id = scriptId;
      script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=places`;
      script.async = true;
      script.defer = true;
      
      script.onload = () => setIsLoaded(true);
      script.onerror = () => setLoadError(new Error('Failed to load Google Maps script'));
      
      document.body.appendChild(script);
    } else {
      script.addEventListener('load', () => setIsLoaded(true));
      script.addEventListener('error', () => setLoadError(new Error('Failed to load Google Maps script')));
    }
  }, [apiKey]);

  return { isLoaded, loadError };
};
