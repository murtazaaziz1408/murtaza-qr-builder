
import React, { useState, useEffect, useRef } from 'react';
import QRCode from 'qrcode';
import { 
  Tabs, 
  TabsContent, 
  TabsList, 
  TabsTrigger 
} from '@/components/ui/tabs';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card } from '@/components/ui/card';
import { 
  Download, 
  ScanLine, 
  Link2, 
  Palette, 
  Shapes, 
  Image as ImageIcon,
  Check,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Instagram,
  MessageCircle
} from 'lucide-react';
import { 
  validateURL, 
  sanitizeInput, 
  detectHTMLTags, 
  generateSecureBlob 
} from '@/lib/securityUtils';
import { useDownloadRateLimit } from '@/hooks/useDownloadRateLimit';

const PRESET_COLORS = [
  { name: 'Black', hex: '#000000' },
  { name: 'Dark Blue', hex: '#1e3a8a' },
  { name: 'Orange', hex: '#ea580c' },
  { name: 'Red', hex: '#dc2626' },
  { name: 'Dark Green', hex: '#15803d' },
];

const MAX_URL_LENGTH = 2048;

const QRCodeGenerator = () => {
  const [url, setUrl] = useState('');
  const [validationState, setValidationState] = useState({ status: 'idle', message: '' });
  
  // Customization States
  const [dotStyle, setDotStyle] = useState('standard');
  const [markerStyle, setMarkerStyle] = useState('sharp');
  const [color, setColor] = useState('#000000');
  
  // Export States
  const [format, setFormat] = useState('png');
  const [quality, setQuality] = useState('medium');

  const [qrMatrix, setQrMatrix] = useState(null);
  const svgRef = useRef(null);
  
  const { isDownloading, handleDownload: executeDownload } = useDownloadRateLimit(1500);

  const qualityMap = {
    low: 200,
    medium: 500,
    high: 1000
  };

  // Generate matrix in real-time only if valid
  useEffect(() => {
    if (validationState.status === 'error' || !url.trim()) {
      setQrMatrix(null);
      return;
    }

    const textToEncode = sanitizeInput(url.trim());
    try {
      const qrc = QRCode.create(textToEncode, { errorCorrectionLevel: 'H' });
      setQrMatrix({
        size: qrc.modules.size,
        data: qrc.modules.data
      });
    } catch (err) {
      console.error('Failed to generate QR matrix:', err);
      setValidationState({ status: 'error', message: 'Data too complex or invalid for QR generation.' });
    }
  }, [url, validationState.status]);

  const handleUrlChange = (e) => {
    const rawInput = e.target.value;
    
    // 1. Length check
    if (rawInput.length > MAX_URL_LENGTH) {
      setValidationState({ 
        status: 'error', 
        message: `Input exceeds maximum length of ${MAX_URL_LENGTH} characters.` 
      });
      setUrl(rawInput.slice(0, MAX_URL_LENGTH));
      return;
    }

    setUrl(rawInput);

    // 2. Empty check
    if (!rawInput.trim()) {
      setValidationState({ status: 'idle', message: '' });
      return;
    }

    // 3. Security check: HTML tags
    if (detectHTMLTags(rawInput)) {
      setValidationState({ 
        status: 'error', 
        message: 'Security alert: HTML or script tags are not allowed.' 
      });
      return;
    }

    // 4. Format validation
    const { isValid, error } = validateURL(rawInput);
    if (!isValid) {
      setValidationState({ status: 'error', message: error });
    } else {
      setValidationState({ status: 'success', message: 'Valid URL format.' });
    }
  };

  const isDark = (r, c, size, data) => {
    if (r < 0 || r >= size || c < 0 || c >= size) return false;
    return data[r * size + c];
  };

  const isMarker = (r, c, size) => {
    if (r < 7 && c < 7) return true;
    if (r < 7 && c >= size - 7) return true;
    if (r >= size - 7 && c < 7) return true;
    return false;
  };

  const renderMarker = (x, y, style) => {
    if (style === 'rounded') {
      return (
        <g transform={`translate(${x}, ${y})`} key={`marker-${x}-${y}`}>
          <rect x="0" y="0" width="7" height="7" rx="1.5" fill={color} />
          <rect x="1" y="1" width="5" height="5" rx="1" fill="#FFFFFF" />
          <rect x="2" y="2" width="3" height="3" rx="0.5" fill={color} />
        </g>
      );
    }
    if (style === 'circle') {
      return (
        <g transform={`translate(${x}, ${y})`} key={`marker-${x}-${y}`}>
          <circle cx="3.5" cy="3.5" r="3.5" fill={color} />
          <circle cx="3.5" cy="3.5" r="2.5" fill="#FFFFFF" />
          <circle cx="3.5" cy="3.5" r="1.5" fill={color} />
        </g>
      );
    }
    return (
      <g transform={`translate(${x}, ${y})`} key={`marker-${x}-${y}`}>
        <rect x="0" y="0" width="7" height="7" fill={color} />
        <rect x="1" y="1" width="5" height="5" fill="#FFFFFF" />
        <rect x="2" y="2" width="3" height="3" fill={color} />
      </g>
    );
  };

  const renderSVGPaths = () => {
    if (!qrMatrix) return null;
    const { size, data } = qrMatrix;
    const elements = [];

    elements.push(renderMarker(0, 0, markerStyle));
    elements.push(renderMarker(size - 7, 0, markerStyle));
    elements.push(renderMarker(0, size - 7, markerStyle));

    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (isMarker(r, c, size)) continue;
        if (isDark(r, c, size, data)) {
          if (dotStyle === 'fluid') {
            elements.push(<circle key={`dot-${r}-${c}`} cx={c + 0.5} cy={r + 0.5} r="0.5" fill={color} />);
          } else if (dotStyle === 'rounded') {
            elements.push(<rect key={`dot-${r}-${c}`} x={c} y={r} width="1" height="1" rx="0.35" fill={color} />);
          } else {
            elements.push(<rect key={`dot-${r}-${c}`} x={c} y={r} width="1.05" height="1.05" fill={color} />);
          }
        }
      }
    }

    return elements;
  };

  const triggerDownload = async () => {
    if (validationState.status === 'error' || !url.trim()) {
      return;
    }

    const svgElement = svgRef.current;
    if (!svgElement) return;

    const xmlSerializer = new XMLSerializer();
    const svgString = xmlSerializer.serializeToString(svgElement);
    const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
    const DOMURL = window.URL || window.webkitURL || window;
    const svgUrl = DOMURL.createObjectURL(svgBlob);

    if (format === 'svg') {
      const link = document.createElement('a');
      link.href = svgUrl;
      link.download = 'secure-qrcode.svg';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      DOMURL.revokeObjectURL(svgUrl);
      return;
    }

    return new Promise((resolve, reject) => {
      const img = new window.Image();
      img.crossOrigin = 'anonymous'; // Security enhancement for external assets
      const targetSize = qualityMap[quality];
      
      img.onload = async () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = targetSize;
          canvas.height = targetSize;
          const ctx = canvas.getContext('2d');
          
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, targetSize, targetSize);
          ctx.drawImage(img, 0, 0, targetSize, targetSize);
          
          // Use secure blob generation
          const blob = await generateSecureBlob(canvas, `image/${format}`);
          const blobUrl = DOMURL.createObjectURL(blob);
          
          const link = document.createElement('a');
          link.href = blobUrl;
          link.download = `secure-qrcode.${format}`;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          
          DOMURL.revokeObjectURL(blobUrl);
          DOMURL.revokeObjectURL(svgUrl);
          resolve();
        } catch (err) {
          console.error('Secure download failed:', err);
          reject(err);
        }
      };
      
      img.onerror = () => {
        DOMURL.revokeObjectURL(svgUrl);
        reject(new Error('Failed to load SVG into image for conversion'));
      };
      
      img.src = svgUrl;
    });
  };

  const viewBoxSize = qrMatrix ? qrMatrix.size + 4 : 33;

  return (
    <div className="min-h-screen bg-background py-12 px-4 sm:px-6 flex items-start sm:items-center justify-center">
      <Card className="w-full max-w-[600px] bg-card rounded-2xl shadow-xl overflow-hidden border-0 ring-1 ring-border">
        
        {/* BRANDING HEADER */}
        <div className="pt-10 pb-6 px-6 text-center border-b border-border/50 bg-slate-50/50 dark:bg-slate-900/30">
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-slate-700 dark:from-indigo-400 dark:to-slate-300">
            Murtaza QR Builder
          </h1>
          <p className="text-sm text-muted-foreground mt-2 font-medium">
            Create, customize, and securely export professional QR codes
          </p>
        </div>

        {/* TOP SECTION: Preview & Banner */}
        <div className="bg-slate-50 dark:bg-slate-900/50 pt-10 pb-8 px-6 flex flex-col items-center border-b border-border transition-smooth relative overflow-hidden">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-primary/5 rounded-full blur-3xl pointer-events-none" />
          
          <div className="w-56 h-56 bg-white p-4 rounded-2xl shadow-sm border border-border flex items-center justify-center relative z-10">
            {qrMatrix ? (
              <svg 
                ref={svgRef}
                xmlns="http://www.w3.org/2000/svg" 
                viewBox={`-2 -2 ${viewBoxSize} ${viewBoxSize}`} 
                className="w-full h-full transition-opacity duration-300 opacity-100"
                aria-label="Generated QR Code"
              >
                <rect x="-2" y="-2" width={viewBoxSize} height={viewBoxSize} fill="#FFFFFF" />
                {renderSVGPaths()}
              </svg>
            ) : (
              <div className="flex flex-col items-center justify-center w-full h-full bg-slate-100 rounded-lg text-muted-foreground">
                {validationState.status === 'error' ? (
                  <AlertCircle className="w-8 h-8 mb-2 opacity-50 text-destructive" />
                ) : (
                  <ScanLine className="w-8 h-8 mb-2 opacity-20" />
                )}
                <span className="text-xs font-medium px-4 text-center">
                  {validationState.status === 'error' ? 'Invalid input' : 'Awaiting valid URL'}
                </span>
              </div>
            )}
          </div>
          
          <div className="mt-8 px-5 py-2.5 bg-secondary text-secondary-foreground text-sm font-medium rounded-full flex items-center gap-2.5 shadow-sm border border-border/50 z-10">
            <ScanLine className="w-4 h-4 text-primary" />
            Scan your QR code to test it out
          </div>
        </div>

        {/* TABS & CONFIGURATION */}
        <Tabs defaultValue="link" className="w-full flex flex-col">
          <div className="border-b border-border bg-card px-4 sm:px-6 pt-4 pb-0">
            <TabsList className="w-full flex bg-transparent h-auto p-0 gap-2 overflow-x-auto no-scrollbar justify-start sm:justify-center pb-4">
              <TabsTrigger 
                value="link" 
                className="rounded-full px-5 py-2.5 text-sm font-medium text-muted-foreground data-[state=active]:bg-secondary data-[state=active]:text-secondary-foreground data-[state=active]:shadow-none transition-all"
              >
                <Link2 className="w-4 h-4 mr-2 inline-block" />
                Link
              </TabsTrigger>
              <TabsTrigger 
                value="style" 
                className="rounded-full px-5 py-2.5 text-sm font-medium text-muted-foreground data-[state=active]:bg-secondary data-[state=active]:text-secondary-foreground data-[state=active]:shadow-none transition-all"
              >
                <Shapes className="w-4 h-4 mr-2 inline-block" />
                Style
              </TabsTrigger>
              <TabsTrigger 
                value="color" 
                className="rounded-full px-5 py-2.5 text-sm font-medium text-muted-foreground data-[state=active]:bg-secondary data-[state=active]:text-secondary-foreground data-[state=active]:shadow-none transition-all"
              >
                <Palette className="w-4 h-4 mr-2 inline-block" />
                Color
              </TabsTrigger>
              <TabsTrigger 
                value="format" 
                className="rounded-full px-5 py-2.5 text-sm font-medium text-muted-foreground data-[state=active]:bg-secondary data-[state=active]:text-secondary-foreground data-[state=active]:shadow-none transition-all"
              >
                <ImageIcon className="w-4 h-4 mr-2 inline-block" />
                File format
              </TabsTrigger>
            </TabsList>
          </div>

          <div className="p-6 sm:p-8 bg-card flex-1">
            
            {/* LINK TAB */}
            <TabsContent value="link" className="mt-0 space-y-4 focus-visible:outline-none focus-visible:ring-0">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label htmlFor="url" className="text-sm font-semibold">
                    Destination URL
                  </Label>
                  <span className={`text-xs font-medium ${url.length >= MAX_URL_LENGTH ? 'text-destructive' : 'text-muted-foreground'}`}>
                    {url.length} / {MAX_URL_LENGTH}
                  </span>
                </div>
                <Input
                  id="url"
                  type="url"
                  placeholder="https://example.com"
                  value={url}
                  onChange={handleUrlChange}
                  maxLength={MAX_URL_LENGTH}
                  className={`h-12 bg-background transition-all duration-200 
                    ${validationState.status === 'error' ? 'input-error-state' : ''}
                    ${validationState.status === 'success' ? 'input-success-state' : ''}
                    ${validationState.status === 'idle' ? 'focus-visible:ring-primary/30' : ''}
                  `}
                />
                
                {/* Validation Feedback */}
                <div className="min-h-[24px] flex items-center">
                  {validationState.status === 'error' && (
                    <p className="text-sm text-destructive font-medium flex items-center gap-1.5 animate-in slide-in-from-top-1">
                      <AlertCircle className="w-4 h-4" />
                      {validationState.message}
                    </p>
                  )}
                  {validationState.status === 'success' && (
                    <p className="text-sm text-[hsl(var(--success))] font-medium flex items-center gap-1.5 animate-in slide-in-from-top-1">
                      <CheckCircle2 className="w-4 h-4" />
                      {validationState.message}
                    </p>
                  )}
                  {validationState.status === 'idle' && (
                    <p className="text-sm text-muted-foreground">
                      Your QR code updates automatically as you type.
                    </p>
                  )}
                </div>
              </div>
            </TabsContent>

            {/* STYLE TAB */}
            <TabsContent value="style" className="mt-0 space-y-8 focus-visible:outline-none focus-visible:ring-0">
              <div className="space-y-4">
                <Label className="text-sm font-semibold">Dots shape</Label>
                <div className="grid grid-cols-3 gap-3">
                  {['standard', 'rounded', 'fluid'].map((style) => (
                    <button 
                      key={style}
                      onClick={() => setDotStyle(style)}
                      className={`flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all ${dotStyle === style ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/30 hover:bg-muted/50'}`}
                    >
                      <div className="w-8 h-8 grid grid-cols-2 gap-1">
                        {[...Array(4)].map((_, i) => (
                          <div key={i} className={`bg-foreground ${style === 'rounded' ? 'rounded-[3px]' : style === 'fluid' ? 'rounded-full' : 'rounded-none'}`}></div>
                        ))}
                      </div>
                      <span className="text-xs font-medium mt-2 capitalize">{style}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-4">
                <Label className="text-sm font-semibold">Marker border</Label>
                <div className="grid grid-cols-3 gap-3">
                  <button 
                    onClick={() => setMarkerStyle('sharp')}
                    className={`flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all ${markerStyle === 'sharp' ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/30 hover:bg-muted/50'}`}
                  >
                    <svg viewBox="0 0 7 7" className="w-8 h-8 text-foreground">
                      <path d="M0,0 h7 v7 h-7 Z M1,1 v5 h5 v-5 Z M2,2 h3 v3 h-3 Z" fill="currentColor" fillRule="evenodd" />
                    </svg>
                    <span className="text-xs font-medium mt-2">Sharp</span>
                  </button>
                  <button 
                    onClick={() => setMarkerStyle('rounded')}
                    className={`flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all ${markerStyle === 'rounded' ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/30 hover:bg-muted/50'}`}
                  >
                    <svg viewBox="0 0 7 7" className="w-8 h-8 text-foreground">
                      <rect x="0" y="0" width="7" height="7" rx="1.5" fill="currentColor" />
                      <rect x="1" y="1" width="5" height="5" rx="1" fill="none" stroke="white" strokeWidth="2" className="dark:stroke-slate-900" />
                      <rect x="2" y="2" width="3" height="3" rx="0.5" fill="currentColor" />
                    </svg>
                    <span className="text-xs font-medium mt-2">Rounded</span>
                  </button>
                  <button 
                    onClick={() => setMarkerStyle('circle')}
                    className={`flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all ${markerStyle === 'circle' ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/30 hover:bg-muted/50'}`}
                  >
                    <svg viewBox="0 0 7 7" className="w-8 h-8 text-foreground">
                      <circle cx="3.5" cy="3.5" r="3.5" fill="currentColor" />
                      <circle cx="3.5" cy="3.5" r="2.5" fill="none" stroke="white" strokeWidth="2" className="dark:stroke-slate-900" />
                      <circle cx="3.5" cy="3.5" r="1.5" fill="currentColor" />
                    </svg>
                    <span className="text-xs font-medium mt-2">Circle</span>
                  </button>
                </div>
              </div>
            </TabsContent>

            {/* COLOR TAB */}
            <TabsContent value="color" className="mt-0 space-y-6 focus-visible:outline-none focus-visible:ring-0">
              <div className="space-y-4">
                <Label className="text-sm font-semibold">Foreground color</Label>
                <div className="flex flex-wrap gap-4">
                  {PRESET_COLORS.map((preset) => (
                    <button
                      key={preset.hex}
                      onClick={() => setColor(preset.hex)}
                      className={`relative w-12 h-12 rounded-full shadow-sm border-2 transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background ${color === preset.hex ? 'border-primary scale-110' : 'border-transparent'}`}
                      style={{ backgroundColor: preset.hex }}
                      aria-label={`Select ${preset.name} color`}
                      title={preset.name}
                    >
                      {color === preset.hex && (
                        <Check className="w-5 h-5 text-white absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 drop-shadow-md" />
                      )}
                    </button>
                  ))}
                  
                  <div className="relative w-12 h-12 rounded-full overflow-hidden border-2 border-border flex items-center justify-center hover:scale-110 transition-transform">
                    <input 
                      type="color" 
                      value={color}
                      onChange={(e) => setColor(e.target.value)}
                      className="absolute -inset-4 w-24 h-24 cursor-pointer opacity-0"
                      title="Custom color"
                    />
                    <div className="w-full h-full pointer-events-none flex items-center justify-center bg-gradient-to-br from-purple-400 via-pink-500 to-red-500">
                      <Palette className="w-4 h-4 text-white" />
                    </div>
                  </div>
                </div>
                <p className="text-sm text-muted-foreground mt-4">
                  Select a color to ensure good contrast with the white background.
                </p>
              </div>
            </TabsContent>

            {/* FORMAT TAB */}
            <TabsContent value="format" className="mt-0 space-y-6 focus-visible:outline-none focus-visible:ring-0">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="space-y-3">
                  <Label htmlFor="format-select" className="text-sm font-semibold">
                    Export format
                  </Label>
                  <Select value={format} onValueChange={setFormat}>
                    <SelectTrigger id="format-select" className="h-12">
                      <SelectValue placeholder="Select format" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="png">PNG (Best for web)</SelectItem>
                      <SelectItem value="jpg">JPG (Smaller size)</SelectItem>
                      <SelectItem value="svg">SVG (Vector / Print)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-3">
                  <Label htmlFor="quality-select" className="text-sm font-semibold">
                    Resolution quality
                  </Label>
                  <Select value={quality} onValueChange={setQuality} disabled={format === 'svg'}>
                    <SelectTrigger id="quality-select" className="h-12">
                      <SelectValue placeholder="Select quality" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">Low (200×200px)</SelectItem>
                      <SelectItem value="medium">Medium (500×500px)</SelectItem>
                      <SelectItem value="high">High (1000×1000px)</SelectItem>
                    </SelectContent>
                  </Select>
                  {format === 'svg' && (
                    <p className="text-xs text-muted-foreground">
                      Quality does not apply to SVG vector graphics.
                    </p>
                  )}
                </div>
              </div>
            </TabsContent>
          </div>
        </Tabs>

        {/* FIXED FOOTER WITH DOWNLOAD BUTTON */}
        <div className="p-6 sm:p-8 bg-card border-t border-border mt-auto flex flex-col gap-6">
          <Button 
            onClick={() => executeDownload(triggerDownload)} 
            disabled={!qrMatrix || validationState.status === 'error' || isDownloading}
            className={`w-full h-14 text-base font-semibold shadow-md transition-all active:scale-[0.98] ${isDownloading ? 'btn-disabled-state' : ''}`}
            size="lg"
          >
            {isDownloading ? (
              <>
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                Downloading...
              </>
            ) : (
              <>
                <Download className="mr-2 h-5 w-5" /> 
                Download QR Code
              </>
            )}
          </Button>

          {/* BRAND FOOTER / SOCIALS */}
          <div className="pt-6 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-4">
            <span className="text-sm text-muted-foreground font-medium">
              &copy; {new Date().getFullYear()} Created by Murtaza
            </span>
            <div className="flex items-center gap-5">
              <a 
                href="https://www.instagram.com/murtazaaziz1408?igsh=dmdkeW9vMHYydGUw" 
                target="_blank" 
                rel="noopener noreferrer" 
                className="text-muted-foreground hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
                aria-label="Instagram"
              >
                <Instagram className="w-5 h-5" />
              </a>
              <a 
                href="https://wa.me/916290645217" 
                target="_blank" 
                rel="noopener noreferrer" 
                className="text-muted-foreground hover:text-green-600 dark:hover:text-green-500 transition-colors"
                aria-label="WhatsApp"
              >
                <MessageCircle className="w-5 h-5" />
              </a>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default QRCodeGenerator;
