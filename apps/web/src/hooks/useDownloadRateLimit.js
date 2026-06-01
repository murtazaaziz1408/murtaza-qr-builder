
import { useState, useCallback, useRef, useEffect } from 'react';

/**
 * Hook to manage download rate limiting and visual feedback
 * @param {number} cooldownMs - Cooldown period in milliseconds (default 1500)
 */
export const useDownloadRateLimit = (cooldownMs = 1500) => {
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState(0);
  const timeoutRef = useRef(null);

  const handleDownload = useCallback(async (downloadCallback) => {
    if (isDownloading) return;

    try {
      setIsDownloading(true);
      setDownloadProgress(10); // Initial progress indication
      
      // Execute the actual download logic
      await downloadCallback();
      
      setDownloadProgress(100);
      
      // Start cooldown timer
      timeoutRef.current = setTimeout(() => {
        setIsDownloading(false);
        setDownloadProgress(0);
      }, cooldownMs);
      
    } catch (error) {
      console.error('Download failed:', error);
      setIsDownloading(false);
      setDownloadProgress(0);
    }
  }, [isDownloading, cooldownMs]);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  return {
    isDownloading,
    downloadProgress,
    handleDownload
  };
};
