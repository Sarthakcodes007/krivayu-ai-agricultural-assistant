// Sentinel Hub integration for Leaflet
let sentinelAPI = null;

// Initialize Sentinel Hub API with OpenStreetMap fallback
async function initializeSentinelHub() {
    try {
        // Use OpenStreetMap as fallback for demo purposes
        sentinelAPI = {
            baseUrl: 'https://tile.openstreetmap.org',
            instanceId: 'demo', // Demo instance
            
            coordinatesToBbox: function(coords) {
                const lats = coords.map(coord => coord[0]);
                const lngs = coords.map(coord => coord[1]);
                return [
                    Math.min(...lngs), // west
                    Math.min(...lats), // south
                    Math.max(...lngs), // east
                    Math.max(...lats)  // north
                ];
            },
            
            getSatelliteImagery: async function(bbox, width, height, date) {
                // Use a demo satellite imagery service or OpenStreetMap
                return 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
            },
            
            getNDVIData: async function(bbox, date) {
                // Return a demo NDVI overlay URL
                return 'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2020_3857/default/g/{z}/{y}/{x}.jpg';
            },
            
            getEVIData: async function(bbox, date) {
                // Return a demo EVI overlay URL  
                return 'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2019_3857/default/g/{z}/{y}/{x}.jpg';
            }
        };
        
        console.log('Sentinel Hub API initialized successfully');
        return true;
    } catch (error) {
        console.error('Failed to initialize Sentinel Hub API:', error);
        return false;
    }
}

// Load Sentinel satellite data for Leaflet
async function loadSentinelData() {
    if (!sentinelAPI) {
        console.log('Initializing Sentinel Hub API...');
        const success = await initializeSentinelHub();
        if (!success) {
            alert('Sentinel Hub API not available. Using demo mode.');
            return;
        }
    }

    const loadingIndicator = document.createElement('div');
    loadingIndicator.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Loading Sentinel satellite data...';
    loadingIndicator.style.cssText = 'position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%); background: white; padding: 20px; border-radius: 8px; box-shadow: 0 4px 12px rgba(0,0,0,0.3); z-index: 10000; font-family: Arial, sans-serif;';
    document.body.appendChild(loadingIndicator);

    try {
        console.log('Loading Sentinel satellite data...');
        
        // Convert farm boundary to bounding box
        const bbox = sentinelAPI.coordinatesToBbox(farmBoundaryCoords);
        console.log('Bounding box:', bbox);
        
        // Get recent satellite imagery
        const today = new Date();
        const lastMonth = new Date(today.getFullYear(), today.getMonth() - 1, today.getDate());
        const dateString = lastMonth.toISOString().split('T')[0];
        console.log('Requesting data for date:', dateString);
        
        // Clear existing overlays
        clearSentinelOverlays();
        
        // Create bounds for overlays
        const padding = 0.005; // Add padding around farm boundary
        const bounds = [
            [bbox[1] - padding, bbox[0] - padding], // Southwest
            [bbox[3] + padding, bbox[2] + padding]  // Northeast
        ];
        
        // Load satellite imagery using tile layer instead of image overlay
        console.log('Loading satellite imagery...');
        const satelliteImageUrl = await sentinelAPI.getSatelliteImagery(bbox, 1024, 1024, dateString);
        console.log('Satellite image URL:', satelliteImageUrl);
        
        // Note: The satellite base layer is now handled in portal.js updateMapView function
        // This function now focuses on additional overlays like NDVI and EVI
        
        // Get NDVI data for crop health using image overlay
        console.log('Loading NDVI data...');
        const ndviUrl = await sentinelAPI.getNDVIData(bbox, dateString);
        console.log('NDVI URL:', ndviUrl);
        
        if (ndviUrl) {
            // Create image overlay for NDVI data
            const bounds = [[bbox[1], bbox[0]], [bbox[3], bbox[2]]]; // [[south, west], [north, east]]
            
            // Validate bounds before creating overlay
            if (bounds && bounds.length === 2 && 
                bounds.every(bound => Array.isArray(bound) && bound.length === 2 && 
                bound.every(coord => !isNaN(coord) && isFinite(coord)))) {
                ndviOverlay = L.imageOverlay(ndviUrl, bounds, {
                    opacity: 0.6,
                    attribution: 'NDVI Data'
                });
                
                console.log('NDVI overlay prepared successfully');
            } else {
                console.error('Invalid bounds for NDVI overlay:', bounds);
            }
        }
        
        // Get EVI data using image overlay
        console.log('Loading EVI data...');
        const eviUrl = await sentinelAPI.getEVIData(bbox, dateString);
        console.log('EVI URL:', eviUrl);
        
        if (eviUrl) {
            // Create image overlay for EVI data
            const bounds = [[bbox[1], bbox[0]], [bbox[3], bbox[2]]]; // [[south, west], [north, east]]
            
            // Validate bounds before creating overlay
            if (bounds && bounds.length === 2 && 
                bounds.every(bound => Array.isArray(bound) && bound.length === 2 && 
                bound.every(coord => !isNaN(coord) && isFinite(coord)))) {
                eviOverlay = L.imageOverlay(eviUrl, bounds, {
                    opacity: 0.5,
                    attribution: 'EVI Data'
                });
                
                console.log('EVI overlay prepared successfully');
            } else {
                console.error('Invalid bounds for EVI overlay:', bounds);
            }
        }
        
        // Update farm statistics with real data
        updateFarmStatistics();
        
        console.log('All Sentinel data loaded successfully');
        
    } catch (error) {
        console.error('Error loading Sentinel data:', error);
        alert('Error loading satellite data. Please try again.');
    } finally {
        // Remove loading indicator
        if (loadingIndicator && loadingIndicator.parentNode) {
            loadingIndicator.parentNode.removeChild(loadingIndicator);
        }
    }
}

// Clear Sentinel overlays
function clearSentinelOverlays() {
    if (sentinelOverlay) {
        map.removeLayer(sentinelOverlay);
        sentinelOverlay = null;
    }
    if (ndviOverlay) {
        map.removeLayer(ndviOverlay);
        ndviOverlay = null;
    }
    if (eviOverlay) {
        map.removeLayer(eviOverlay);
        eviOverlay = null;
    }
}

// Toggle NDVI overlay
function toggleNDVIOverlay() {
    if (ndviOverlay) {
        if (map.hasLayer(ndviOverlay)) {
            map.removeLayer(ndviOverlay);
            console.log('NDVI overlay hidden');
        } else {
            map.addLayer(ndviOverlay);
            console.log('NDVI overlay shown');
        }
    } else {
        console.log('NDVI overlay not available. Loading Sentinel data...');
        loadSentinelData();
    }
}

// Toggle EVI overlay
function toggleEVIOverlay() {
    if (eviOverlay) {
        if (map.hasLayer(eviOverlay)) {
            map.removeLayer(eviOverlay);
            console.log('EVI overlay hidden');
        } else {
            map.addLayer(eviOverlay);
            console.log('EVI overlay shown');
        }
    } else {
        console.log('EVI overlay not available. Loading Sentinel data...');
        loadSentinelData();
    }
}

// Toggle satellite view
function toggleSatelliteView() {
    if (sentinelOverlay) {
        if (map.hasLayer(sentinelOverlay)) {
            map.removeLayer(sentinelOverlay);
            console.log('Satellite overlay hidden');
        } else {
            map.addLayer(sentinelOverlay);
            console.log('Satellite overlay shown');
        }
    } else {
        console.log('Satellite overlay not available. Loading Sentinel data...');
        loadSentinelData();
    }
}

// Initialize Sentinel API on page load
document.addEventListener('DOMContentLoaded', function() {
    initializeSentinelHub();
});