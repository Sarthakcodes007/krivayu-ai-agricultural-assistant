// Sentinel Hub API Integration for Agricultural Mapping
class SentinelHubAPI {
    constructor(clientId = null, clientSecret = null) {
        this.clientId = clientId || '785f806d-c639-4666-b71a-34612ef02797';
        this.clientSecret = clientSecret || '5JTayfFxpQAzYf3A9maPuZK6RAIC6Wsf';
        this.baseUrl = 'https://services.sentinel-hub.com';
        this.accessToken = null;
        this.tokenExpiry = null;
    }

    async getAccessToken() {
        if (this.accessToken && this.tokenExpiry && Date.now() < this.tokenExpiry) {
            return this.accessToken;
        }

        try {
            console.log('Authenticating with Sentinel Hub...');
            const response = await fetch(`${this.baseUrl}/oauth/token`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                },
                body: `grant_type=client_credentials&client_id=${this.clientId}&client_secret=${this.clientSecret}`
            });

            console.log('Auth response status:', response.status);
            
            if (!response.ok) {
                const errorText = await response.text();
                console.error('Authentication failed:', response.status, errorText);
                throw new Error(`Authentication failed: ${response.status} - ${errorText}`);
            }

            const data = await response.json();
            console.log('Authentication successful');
            this.accessToken = data.access_token;
            this.tokenExpiry = Date.now() + (data.expires_in * 1000);
            return this.accessToken;
        } catch (error) {
            console.error('Error getting access token:', error);
            throw error;
        }
    }

    async getSatelliteImagery(bbox, width = 512, height = 512, date = null) {
        try {
            console.log('Getting satellite imagery for bbox:', bbox);
            const token = await this.getAccessToken();
            const targetDate = date || new Date().toISOString().split('T')[0];
            
            console.log('Using date:', targetDate);
            
            const evalscript = `
                //VERSION=3
                function setup() {
                    return {
                        input: ["B02", "B03", "B04"],
                        output: { bands: 3 }
                    };
                }
                
                function evaluatePixel(sample) {
                    return [sample.B04 * 2.5, sample.B03 * 2.5, sample.B02 * 2.5];
                }
            `;

            const requestBody = {
                input: {
                    bounds: {
                        bbox: bbox,
                        properties: { crs: "http://www.opengis.net/def/crs/EPSG/0/4326" }
                    },
                    data: [{
                        type: "sentinel-2-l2a",
                        dataFilter: {
                            timeRange: {
                                from: `${targetDate}T00:00:00Z`,
                                to: `${targetDate}T23:59:59Z`
                            }
                        }
                    }]
                },
                output: {
                    width: width,
                    height: height,
                    responses: [{
                        identifier: "default",
                        format: { type: "image/png" }
                    }]
                },
                evalscript: evalscript
            };

            console.log('Sending request to Sentinel Hub API...');
            const response = await fetch(`${this.baseUrl}/api/v1/process`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(requestBody)
            });

            console.log('Satellite imagery response status:', response.status);
            
            if (response.ok) {
                const blob = await response.blob();
                const imageUrl = URL.createObjectURL(blob);
                console.log('Satellite imagery loaded successfully');
                return imageUrl;
            } else {
                const errorText = await response.text();
                console.error('Satellite imagery request failed:', response.status, errorText);
                return null;
            }
        } catch (error) {
            console.error('Error fetching satellite imagery:', error);
            return null;
        }
    }

    async getNDVIData(bbox, width = 512, height = 512, date = null) {
        try {
            console.log('Getting NDVI data for bbox:', bbox);
            const token = await this.getAccessToken();
            const targetDate = date || new Date().toISOString().split('T')[0];
            
            console.log('Using date for NDVI:', targetDate);
            
            const evalscript = `
                //VERSION=3
                function setup() {
                    return {
                        input: ["B04", "B08"],
                        output: { bands: 3 }
                    };
                }
                
                function evaluatePixel(sample) {
                    let ndvi = (sample.B08 - sample.B04) / (sample.B08 + sample.B04);
                    
                    if (ndvi < -0.2) return [0.5, 0.5, 0.5]; // Gray for water/no vegetation
                    if (ndvi < 0.1) return [0.8, 0.4, 0.2]; // Brown for bare soil
                    if (ndvi < 0.3) return [1.0, 1.0, 0.0]; // Yellow for sparse vegetation
                    if (ndvi < 0.5) return [0.5, 1.0, 0.0]; // Light green for moderate vegetation
                    if (ndvi < 0.7) return [0.0, 0.8, 0.0]; // Green for healthy vegetation
                    return [0.0, 0.5, 0.0]; // Dark green for very healthy vegetation
                }
            `;

            const requestBody = {
                input: {
                    bounds: {
                        bbox: bbox,
                        properties: { crs: "http://www.opengis.net/def/crs/EPSG/0/4326" }
                    },
                    data: [{
                        type: "sentinel-2-l2a",
                        dataFilter: {
                            timeRange: {
                                from: `${targetDate}T00:00:00Z`,
                                to: `${targetDate}T23:59:59Z`
                            }
                        }
                    }]
                },
                output: {
                    width: width,
                    height: height,
                    responses: [{
                        identifier: "default",
                        format: { type: "image/png" }
                    }]
                },
                evalscript: evalscript
            };

            console.log('Sending NDVI request to Sentinel Hub API...');
            const response = await fetch(`${this.baseUrl}/api/v1/process`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(requestBody)
            });

            console.log('NDVI response status:', response.status);
            
            if (response.ok) {
                const blob = await response.blob();
                const imageUrl = URL.createObjectURL(blob);
                console.log('NDVI data loaded successfully');
                return imageUrl;
            } else {
                const errorText = await response.text();
                console.error('NDVI request failed:', response.status, errorText);
                return null;
            }
        } catch (error) {
            console.error('Error fetching NDVI data:', error);
            return null;
        }
    }

    async getEVIData(bbox, width = 512, height = 512, date = null) {
        try {
            console.log('Getting EVI data for bbox:', bbox);
            const token = await this.getAccessToken();
            const targetDate = date || new Date().toISOString().split('T')[0];
            
            console.log('Using date for EVI:', targetDate);
            
            const evalscript = `
                //VERSION=3
                function setup() {
                    return {
                        input: ["B02", "B04", "B08"],
                        output: { bands: 3 }
                    };
                }
                
                function evaluatePixel(sample) {
                    let evi = 2.5 * ((sample.B08 - sample.B04) / (sample.B08 + 6 * sample.B04 - 7.5 * sample.B02 + 1));
                    
                    if (evi < -0.2) return [0.4, 0.4, 0.4]; // Dark gray for water/no vegetation
                    if (evi < 0.1) return [0.6, 0.3, 0.1]; // Brown for bare soil
                    if (evi < 0.3) return [1.0, 0.8, 0.0]; // Yellow for sparse vegetation
                    if (evi < 0.5) return [0.6, 1.0, 0.2]; // Light green for moderate vegetation
                    if (evi < 0.7) return [0.2, 0.8, 0.2]; // Green for healthy vegetation
                    return [0.0, 0.6, 0.0]; // Dark green for very healthy vegetation
                }
            `;

            const requestBody = {
                input: {
                    bounds: {
                        bbox: bbox,
                        properties: { crs: "http://www.opengis.net/def/crs/EPSG/0/4326" }
                    },
                    data: [{
                        type: "sentinel-2-l2a",
                        dataFilter: {
                            timeRange: {
                                from: `${targetDate}T00:00:00Z`,
                                to: `${targetDate}T23:59:59Z`
                            }
                        }
                    }]
                },
                output: {
                    width: width,
                    height: height,
                    responses: [{
                        identifier: "default",
                        format: { type: "image/png" }
                    }]
                },
                evalscript: evalscript
            };

            console.log('Sending EVI request to Sentinel Hub API...');
            const response = await fetch(`${this.baseUrl}/api/v1/process`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(requestBody)
            });

            console.log('EVI response status:', response.status);
            
            if (response.ok) {
                const blob = await response.blob();
                const imageUrl = URL.createObjectURL(blob);
                console.log('EVI data loaded successfully');
                return imageUrl;
            } else {
                const errorText = await response.text();
                console.error('EVI request failed:', response.status, errorText);
                return null;
            }
        } catch (error) {
            console.error('Error fetching EVI data:', error);
            return null;
        }
    }

    async getInfraredData(bbox, width = 512, height = 512, date = null) {
        try {
            console.log('Getting Infrared data for bbox:', bbox);
            const token = await this.getAccessToken();
            const targetDate = date || new Date().toISOString().split('T')[0];
            
            console.log('Using date for Infrared:', targetDate);
            
            const evalscript = `
                //VERSION=3
                function setup() {
                    return {
                        input: ["B04", "B08", "B11"],
                        output: { bands: 3 }
                    };
                }
                
                function evaluatePixel(sample) {
                    // False color infrared (NIR, Red, Green)
                    return [sample.B08 * 2.5, sample.B04 * 2.5, sample.B03 * 2.5];
                }
            `;

            const requestBody = {
                input: {
                    bounds: {
                        bbox: bbox,
                        properties: { crs: "http://www.opengis.net/def/crs/EPSG/0/4326" }
                    },
                    data: [{
                        type: "sentinel-2-l2a",
                        dataFilter: {
                            timeRange: {
                                from: `${targetDate}T00:00:00Z`,
                                to: `${targetDate}T23:59:59Z`
                            }
                        }
                    }]
                },
                output: {
                    width: width,
                    height: height,
                    responses: [{
                        identifier: "default",
                        format: { type: "image/png" }
                    }]
                },
                evalscript: evalscript
            };

            console.log('Sending Infrared request to Sentinel Hub API...');
            const response = await fetch(`${this.baseUrl}/api/v1/process`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(requestBody)
            });

            console.log('Infrared response status:', response.status);
            
            if (response.ok) {
                const blob = await response.blob();
                const imageUrl = URL.createObjectURL(blob);
                console.log('Infrared data loaded successfully');
                return imageUrl;
            } else {
                const errorText = await response.text();
                console.error('Infrared request failed:', response.status, errorText);
                return null;
            }
        } catch (error) {
            console.error('Error fetching Infrared data:', error);
            return null;
        }
    }

    async getMoistureData(bbox, width = 512, height = 512, date = null) {
        try {
            console.log('Getting Moisture data for bbox:', bbox);
            const token = await this.getAccessToken();
            const targetDate = date || new Date().toISOString().split('T')[0];
            
            console.log('Using date for Moisture:', targetDate);
            
            const evalscript = `
                //VERSION=3
                function setup() {
                    return {
                        input: ["B08", "B11", "B12"],
                        output: { bands: 3 }
                    };
                }
                
                function evaluatePixel(sample) {
                    // Moisture index using SWIR bands
                    let moisture = (sample.B08 - sample.B11) / (sample.B08 + sample.B11);
                    
                    if (moisture < -0.4) return [0.8, 0.2, 0.2]; // Red for very dry
                    if (moisture < -0.2) return [1.0, 0.5, 0.0]; // Orange for dry
                    if (moisture < 0.0) return [1.0, 1.0, 0.0]; // Yellow for moderate
                    if (moisture < 0.2) return [0.5, 1.0, 0.5]; // Light green for moist
                    return [0.0, 0.0, 1.0]; // Blue for very moist/water
                }
            `;

            const requestBody = {
                input: {
                    bounds: {
                        bbox: bbox,
                        properties: { crs: "http://www.opengis.net/def/crs/EPSG/0/4326" }
                    },
                    data: [{
                        type: "sentinel-2-l2a",
                        dataFilter: {
                            timeRange: {
                                from: `${targetDate}T00:00:00Z`,
                                to: `${targetDate}T23:59:59Z`
                            }
                        }
                    }]
                },
                output: {
                    width: width,
                    height: height,
                    responses: [{
                        identifier: "default",
                        format: { type: "image/png" }
                    }]
                },
                evalscript: evalscript
            };

            console.log('Sending Moisture request to Sentinel Hub API...');
            const response = await fetch(`${this.baseUrl}/api/v1/process`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(requestBody)
            });

            console.log('Moisture response status:', response.status);
            
            if (response.ok) {
                const blob = await response.blob();
                const imageUrl = URL.createObjectURL(blob);
                console.log('Moisture data loaded successfully');
                return imageUrl;
            } else {
                const errorText = await response.text();
                console.error('Moisture request failed:', response.status, errorText);
                return null;
            }
        } catch (error) {
            console.error('Error fetching Moisture data:', error);
            return null;
        }
    }

    async getFarmStatistics(geometry, date = null) {
        try {
            const token = await this.getAccessToken();
            const targetDate = date || new Date().toISOString().split('T')[0];
            
            const requestBody = {
                input: {
                    bounds: {
                        geometry: geometry,
                        properties: { crs: "http://www.opengis.net/def/crs/EPSG/0/4326" }
                    },
                    data: [{
                        type: "sentinel-2-l2a",
                        dataFilter: {
                            timeRange: {
                                from: `${targetDate}T00:00:00Z`,
                                to: `${targetDate}T23:59:59Z`
                            }
                        }
                    }]
                },
                aggregation: {
                    timeRange: {
                        from: `${targetDate}T00:00:00Z`,
                        to: `${targetDate}T23:59:59Z`
                    },
                    aggregationInterval: {
                        of: "P1D"
                    },
                    evalscript: `
                        //VERSION=3
                        function setup() {
                            return {
                                input: ["B04", "B08"],
                                output: [
                                    { id: "ndvi", bands: 1, sampleType: "FLOAT32" },
                                    { id: "dataMask", bands: 1 }
                                ]
                            };
                        }
                        
                        function evaluatePixel(sample) {
                            let ndvi = (sample.B08 - sample.B04) / (sample.B08 + sample.B04);
                            return {
                                ndvi: [ndvi],
                                dataMask: [sample.dataMask]
                            };
                        }
                    `,
                    resx: 10,
                    resy: 10
                },
                calculations: {
                    ndvi: {
                        statistics: {
                            default: {
                                percentiles: {
                                    k: [25, 50, 75, 90, 95]
                                }
                            }
                        }
                    }
                }
            };

            const response = await fetch(`${this.baseUrl}/api/v1/statistics`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(requestBody)
            });

            if (response.ok) {
                return await response.json();
            } else {
                console.warn('Statistics not available');
                return null;
            }
        } catch (error) {
            console.error('Error fetching farm statistics:', error);
            return null;
        }
    }

    // Utility functions
    static coordinatesToBbox(coordinates) {
        let minLat = Infinity, maxLat = -Infinity;
        let minLng = Infinity, maxLng = -Infinity;
        
        coordinates.forEach(coord => {
            // Handle both array format [lat, lng] and object format {lat, lng}
            const lat = Array.isArray(coord) ? coord[0] : coord.lat;
            const lng = Array.isArray(coord) ? coord[1] : coord.lng;
            
            minLat = Math.min(minLat, lat);
            maxLat = Math.max(maxLat, lat);
            minLng = Math.min(minLng, lng);
            maxLng = Math.max(maxLng, lng);
        });
        
        return [minLng, minLat, maxLng, maxLat];
    }

    static coordinatesToGeometry(coordinates) {
        const coords = coordinates.map(coord => [coord.lng, coord.lat]);
        coords.push(coords[0]); // Close the polygon
        
        return {
            type: "Polygon",
            coordinates: [coords]
        };
    }

    // Enhanced batch processing for larger areas
    async getBatchStatistics(geometries, dateFrom, dateTo) {
        try {
            const token = await this.getAccessToken();
            
            const requestBody = {
                input: {
                    bounds: {
                        geometry: {
                            type: "FeatureCollection",
                            features: geometries.map((geom, index) => ({
                                type: "Feature",
                                properties: { id: index },
                                geometry: geom
                            }))
                        },
                        properties: { crs: "http://www.opengis.net/def/crs/EPSG/0/4326" }
                    },
                    data: [{
                        type: "sentinel-2-l2a",
                        dataFilter: {
                            timeRange: {
                                from: `${dateFrom}T00:00:00Z`,
                                to: `${dateTo}T23:59:59Z`
                            }
                        }
                    }]
                },
                aggregation: {
                    timeRange: {
                        from: `${dateFrom}T00:00:00Z`,
                        to: `${dateTo}T23:59:59Z`
                    },
                    aggregationInterval: {
                        of: "P7D" // Weekly intervals
                    },
                    evalscript: `
                        //VERSION=3
                        function setup() {
                            return {
                                input: ["B04", "B08", "B02", "B03"],
                                output: [
                                    { id: "ndvi", bands: 1, sampleType: "FLOAT32" },
                                    { id: "evi", bands: 1, sampleType: "FLOAT32" },
                                    { id: "dataMask", bands: 1 }
                                ]
                            };
                        }
                        
                        function evaluatePixel(sample) {
                            let ndvi = (sample.B08 - sample.B04) / (sample.B08 + sample.B04);
                            let evi = 2.5 * (sample.B08 - sample.B04) / (sample.B08 + 6 * sample.B04 - 7.5 * sample.B02 + 1);
                            
                            return {
                                ndvi: [ndvi],
                                evi: [evi],
                                dataMask: [sample.dataMask]
                            };
                        }
                    `,
                    resx: 10,
                    resy: 10
                },
                calculations: {
                    ndvi: {
                        statistics: {
                            default: {
                                percentiles: {
                                    k: [10, 25, 50, 75, 90, 95]
                                }
                            }
                        }
                    },
                    evi: {
                        statistics: {
                            default: {
                                percentiles: {
                                    k: [10, 25, 50, 75, 90, 95]
                                }
                            }
                        }
                    }
                }
            };

            const response = await fetch(`${this.baseUrl}/api/v1/statistics/batch`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(requestBody)
            });

            if (response.ok) {
                return await response.json();
            } else {
                console.warn('Batch statistics not available');
                return null;
            }
        } catch (error) {
            console.error('Error fetching batch statistics:', error);
            return null;
        }
    }
}

    /**
     * Generate satellite imagery from field image segmentation
     */
    async simulateSatelliteImagery(bbox) {
        console.log('Generating satellite imagery from field segmentation for bbox:', bbox);
        
        // Check if field segmentation is available
        if (window.fieldSegmentation && window.fieldSegmentation.canvas) {
            return window.fieldSegmentation.getFieldImageDataURL();
        }
        
        // Fallback to original SVG pattern if segmentation not available
        const svg = `<svg width="512" height="512" xmlns="http://www.w3.org/2000/svg">
            <defs>
                <pattern id="field" patternUnits="userSpaceOnUse" width="64" height="64">
                    <rect width="64" height="64" fill="#6a8a3a"/>
                    <rect x="0" y="0" width="32" height="32" fill="#729242"/>
                    <rect x="32" y="32" width="32" height="32" fill="#729242"/>
                </pattern>
            </defs>
            <rect width="512" height="512" fill="url(#field)"/>
        </svg>`;
        
        return 'data:image/svg+xml;base64,' + btoa(svg);
    }

    /**
     * Generate NDVI data from field image segmentation
     */
    async simulateNDVIData(bbox) {
        console.log('Generating NDVI data from field segmentation for bbox:', bbox);
        
        // Check if field segmentation is available
        if (window.fieldSegmentation && window.fieldSegmentation.canvas) {
            return window.fieldSegmentation.generateNDVIOverlay();
        }
        
        // Fallback to original SVG gradient if segmentation not available
        const svg = `<svg width="512" height="512" xmlns="http://www.w3.org/2000/svg">
            <defs>
                <radialGradient id="ndvi" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stop-color="#008000" stop-opacity="0.8"/>
                    <stop offset="30%" stop-color="#40a040" stop-opacity="0.7"/>
                    <stop offset="60%" stop-color="#ffff00" stop-opacity="0.6"/>
                    <stop offset="100%" stop-color="#ff0000" stop-opacity="0.5"/>
                </radialGradient>
            </defs>
            <rect width="512" height="512" fill="url(#ndvi)"/>
        </svg>`;
        
        return 'data:image/svg+xml;base64,' + btoa(svg);
    }

    /**
     * Generate EVI data from field image segmentation
     */
    async simulateEVIData(bbox) {
        console.log('Generating EVI data from field segmentation for bbox:', bbox);
        
        // Check if field segmentation is available
        if (window.fieldSegmentation && window.fieldSegmentation.canvas) {
            return window.fieldSegmentation.generateEVIOverlay();
        }
        
        // Fallback to original SVG gradient if segmentation not available
        const svg = `<svg width="512" height="512" xmlns="http://www.w3.org/2000/svg">
            <defs>
                <linearGradient id="evi" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stop-color="#004000" stop-opacity="0.7"/>
                    <stop offset="50%" stop-color="#008000" stop-opacity="0.8"/>
                    <stop offset="100%" stop-color="#00a000" stop-opacity="0.6"/>
                </linearGradient>
            </defs>
            <rect width="512" height="512" fill="url(#evi)"/>
        </svg>`;
        
        return 'data:image/svg+xml;base64,' + btoa(svg);
    }
}

// Export for use in other files
if (typeof module !== 'undefined' && module.exports) {
    module.exports = SentinelHubAPI;
}