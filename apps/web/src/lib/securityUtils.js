
import DOMPurify from 'dompurify';

/**
 * Validates if a string is a properly formatted URL
 * @param {string} url - The URL to validate
 * @returns {{isValid: boolean, error: string|null}}
 */
export const validateURL = (url) => {
  if (!url || typeof url !== 'string') {
    return { isValid: false, error: 'URL cannot be empty' };
  }

  const trimmedUrl = url.trim();
  
  if (trimmedUrl.length > 2048) {
    return { isValid: false, error: 'URL exceeds maximum length of 2048 characters' };
  }

  // Regex for validating HTTP/HTTPS/FTP URLs and basic domain formats
  const urlPattern = /^(https?:\/\/|ftp:\/\/)?([a-zA-Z0-9.-]+(:[a-zA-Z0-9.&%$-]+)*@)*((25[0-5]|2[0-4][0-9]|1[0-9]{2}|[1-9][0-9]?)(\.(25[0-5]|2[0-4][0-9]|1[0-9]{2}|[1-9]?[0-9])){3}|([a-zA-Z0-9-]+\.)*[a-zA-Z0-9-]+\.(com|edu|gov|int|mil|net|org|biz|arpa|info|name|pro|aero|coop|museum|[a-zA-Z]{2}))(:[0-9]+)*(\/($|[a-zA-Z0-9.,?'\\+&%$#=~_-]+))*$/;

  if (!urlPattern.test(trimmedUrl)) {
    return { isValid: false, error: 'Please enter a valid URL format (e.g., https://example.com)' };
  }

  return { isValid: true, error: null };
};

/**
 * Sanitizes input to prevent XSS attacks
 * @param {string} input - The raw input string
 * @returns {string} Sanitized string
 */
export const sanitizeInput = (input) => {
  if (!input || typeof input !== 'string') return '';
  // Use DOMPurify for robust HTML sanitization
  return DOMPurify.sanitize(input.trim(), {
    ALLOWED_TAGS: [], // Strip all tags
    ALLOWED_ATTR: []  // Strip all attributes
  });
};

/**
 * Detects the presence of HTML or script tags in a string
 * @param {string} input - The string to check
 * @returns {boolean} True if tags are detected
 */
export const detectHTMLTags = (input) => {
  if (!input || typeof input !== 'string') return false;
  const htmlTagPattern = /<[a-z][\s\S]*>/i;
  const scriptPattern = /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi;
  return htmlTagPattern.test(input) || scriptPattern.test(input);
};

/**
 * Escapes HTML special characters for safe display
 * @param {string} text - The text to escape
 * @returns {string} Escaped text
 */
export const escapeHTML = (text) => {
  if (!text || typeof text !== 'string') return '';
  const map = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
  };
  return text.replace(/[&<>"']/g, (m) => map[m]);
};

/**
 * Securely generates a blob from a canvas element
 * @param {HTMLCanvasElement} canvas - The source canvas
 * @param {string} mimeType - The target MIME type (e.g., 'image/png')
 * @returns {Promise<Blob>}
 */
export const generateSecureBlob = (canvas, mimeType = 'image/png') => {
  return new Promise((resolve, reject) => {
    try {
      if (!canvas || !(canvas instanceof HTMLCanvasElement)) {
        throw new Error('Invalid canvas element provided');
      }
      
      canvas.toBlob((blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error('Failed to generate image blob'));
        }
      }, mimeType);
    } catch (error) {
      reject(new Error(`Secure blob generation failed: ${error.message}`));
    }
  });
};
