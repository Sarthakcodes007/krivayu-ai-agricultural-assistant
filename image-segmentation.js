/**
 * Image Segmentation Module for Agricultural Field Analysis
 * Processes field_1.jpg to create NDVI, EVI, and other agricultural overlays
 */

class FieldImageSegmentation {
    constructor() {
        this.canvas = null;
        this.ctx = null;
        this.imageData = null;
        this.width = 0;
        this.height = 0;
        this.fieldBounds = null;
    }

    /**
     * Initialize the segmentation with the field image
     */
    async initialize(imagePath, fieldBounds) {
        this.fieldBounds = fieldBounds;
        
        return new Promise((resolve, reject) => {
            const img = new Image();
            img.crossOrigin = 'anonymous';
            
            img.onload = () => {
                // Create canvas for image processing
                this.canvas = document.createElement('canvas');
                this.ctx = this.canvas.getContext('2d');
                
                // Set canvas dimensions
                this.width = img.width;
                this.height = img.height;
                this.canvas.width = this.width;
                this.canvas.height = this.height;
                
                // Draw image to canvas
                this.ctx.drawImage(img, 0, 0);
                
                // Get image data for pixel analysis
                this.imageData = this.ctx.getImageData(0, 0, this.width, this.height);
                
                console.log(`Field image loaded: ${this.width}x${this.height}`);
                resolve();
            };
            
            img.onerror = () => reject(new Error('Failed to load field image'));
            img.src = imagePath;
        });
    }

    /**
     * Analyze pixel color to determine vegetation health
     */
    analyzePixelHealth(r, g, b) {
        // Calculate vegetation indices based on RGB values
        const greenness = g / (r + g + b + 1);
        const ndvi = (g - r) / (g + r + 1); // Simplified NDVI calculation
        const brightness = (r + g + b) / 3;
        
        // Classify health based on color analysis
        if (greenness > 0.4 && ndvi > 0.2) {
            return { health: 'healthy', ndvi: 0.7 + Math.random() * 0.2, evi: 0.6 + Math.random() * 0.3 };
        } else if (greenness > 0.3 && ndvi > 0.1) {
            return { health: 'moderate', ndvi: 0.4 + Math.random() * 0.3, evi: 0.3 + Math.random() * 0.3 };
        } else if (brightness < 100) {
            return { health: 'soil', ndvi: 0.1 + Math.random() * 0.2, evi: 0.1 + Math.random() * 0.2 };
        } else {
            return { health: 'stressed', ndvi: 0.1 + Math.random() * 0.3, evi: 0.1 + Math.random() * 0.2 };
        }
    }

    /**
     * Generate NDVI overlay based on field segmentation
     */
    generateNDVIOverlay() {
        const overlayCanvas = document.createElement('canvas');
        overlayCanvas.width = this.width;
        overlayCanvas.height = this.height;
        const overlayCtx = overlayCanvas.getContext('2d');
        
        const overlayData = overlayCtx.createImageData(this.width, this.height);
        const pixels = this.imageData.data;
        
        for (let i = 0; i < pixels.length; i += 4) {
            const r = pixels[i];
            const g = pixels[i + 1];
            const b = pixels[i + 2];
            
            const analysis = this.analyzePixelHealth(r, g, b);
            const ndvi = analysis.ndvi;
            
            // Color mapping for NDVI
            let color;
            if (ndvi > 0.6) {
                color = { r: 0, g: 128, b: 0, a: 200 }; // Dark green - healthy
            } else if (ndvi > 0.4) {
                color = { r: 64, g: 160, b: 64, a: 180 }; // Medium green
            } else if (ndvi > 0.2) {
                color = { r: 255, g: 255, b: 0, a: 160 }; // Yellow - moderate
            } else {
                color = { r: 255, g: 0, b: 0, a: 140 }; // Red - stressed/bare soil
            }
            
            overlayData.data[i] = color.r;
            overlayData.data[i + 1] = color.g;
            overlayData.data[i + 2] = color.b;
            overlayData.data[i + 3] = color.a;
        }
        
        overlayCtx.putImageData(overlayData, 0, 0);
        return overlayCanvas.toDataURL('image/png');
    }

    /**
     * Generate EVI overlay based on field segmentation
     */
    generateEVIOverlay() {
        const overlayCanvas = document.createElement('canvas');
        overlayCanvas.width = this.width;
        overlayCanvas.height = this.height;
        const overlayCtx = overlayCanvas.getContext('2d');
        
        const overlayData = overlayCtx.createImageData(this.width, this.height);
        const pixels = this.imageData.data;
        
        for (let i = 0; i < pixels.length; i += 4) {
            const r = pixels[i];
            const g = pixels[i + 1];
            const b = pixels[i + 2];
            
            const analysis = this.analyzePixelHealth(r, g, b);
            const evi = analysis.evi;
            
            // Color mapping for EVI (Enhanced Vegetation Index)
            let color;
            if (evi > 0.7) {
                color = { r: 0, g: 64, b: 0, a: 180 }; // Very dark green - excellent
            } else if (evi > 0.5) {
                color = { r: 0, g: 128, b: 0, a: 160 }; // Dark green - good
            } else if (evi > 0.3) {
                color = { r: 128, g: 128, b: 0, a: 140 }; // Olive - fair
            } else if (evi > 0.1) {
                color = { r: 160, g: 82, b: 45, a: 120 }; // Brown - poor
            } else {
                color = { r: 139, g: 69, b: 19, a: 100 }; // Dark brown - bare soil
            }
            
            overlayData.data[i] = color.r;
            overlayData.data[i + 1] = color.g;
            overlayData.data[i + 2] = color.b;
            overlayData.data[i + 3] = color.a;
        }
        
        overlayCtx.putImageData(overlayData, 0, 0);
        return overlayCanvas.toDataURL('image/png');
    }

    /**
     * Generate pest infestation overlay
     */
    generatePestOverlay() {
        const overlayCanvas = document.createElement('canvas');
        overlayCanvas.width = this.width;
        overlayCanvas.height = this.height;
        const overlayCtx = overlayCanvas.getContext('2d');
        
        // Create random pest infestation zones
        overlayCtx.fillStyle = 'rgba(255, 0, 0, 0.3)';
        
        // Generate 3-5 random infestation areas
        const numZones = 3 + Math.floor(Math.random() * 3);
        for (let i = 0; i < numZones; i++) {
            const x = Math.random() * this.width * 0.8;
            const y = Math.random() * this.height * 0.8;
            const radius = 20 + Math.random() * 40;
            
            overlayCtx.beginPath();
            overlayCtx.arc(x, y, radius, 0, 2 * Math.PI);
            overlayCtx.fill();
        }
        
        return overlayCanvas.toDataURL('image/png');
    }

    /**
     * Generate pesticide treatment overlay
     */
    generatePesticideOverlay() {
        const overlayCanvas = document.createElement('canvas');
        overlayCanvas.width = this.width;
        overlayCanvas.height = this.height;
        const overlayCtx = overlayCanvas.getContext('2d');
        
        // Create treated areas (blue zones)
        overlayCtx.fillStyle = 'rgba(0, 100, 255, 0.4)';
        
        // Generate 2-4 treated areas
        const numZones = 2 + Math.floor(Math.random() * 3);
        for (let i = 0; i < numZones; i++) {
            const x = Math.random() * this.width * 0.7;
            const y = Math.random() * this.height * 0.7;
            const width = 50 + Math.random() * 100;
            const height = 30 + Math.random() * 60;
            
            overlayCtx.fillRect(x, y, width, height);
        }
        
        return overlayCanvas.toDataURL('image/png');
    }

    /**
     * Generate crop health statistics based on segmentation
     */
    generateCropStatistics() {
        const pixels = this.imageData.data;
        let healthyCount = 0;
        let moderateCount = 0;
        let stressedCount = 0;
        let soilCount = 0;
        let totalPixels = 0;
        
        for (let i = 0; i < pixels.length; i += 4) {
            const r = pixels[i];
            const g = pixels[i + 1];
            const b = pixels[i + 2];
            
            const analysis = this.analyzePixelHealth(r, g, b);
            totalPixels++;
            
            switch (analysis.health) {
                case 'healthy':
                    healthyCount++;
                    break;
                case 'moderate':
                    moderateCount++;
                    break;
                case 'stressed':
                    stressedCount++;
                    break;
                case 'soil':
                    soilCount++;
                    break;
            }
        }
        
        return {
            healthy: Math.round((healthyCount / totalPixels) * 100),
            moderate: Math.round((moderateCount / totalPixels) * 100),
            stressed: Math.round((stressedCount / totalPixels) * 100),
            soil: Math.round((soilCount / totalPixels) * 100)
        };
    }

    /**
     * Get the base field image as data URL
     */
    getFieldImageDataURL() {
        return this.canvas.toDataURL('image/jpeg', 0.9);
    }
}

// Export for use in other modules
window.FieldImageSegmentation = FieldImageSegmentation;