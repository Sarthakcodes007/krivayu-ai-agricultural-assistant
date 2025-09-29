// Global variables for Leaflet Map
let map;
let farmBoundary;
let infestationZones = [];
let pesticideZones = [];
let currentMapType = 'satellite';
let sentinelOverlay = null;
let ndviOverlay = null;
let eviOverlay = null;
let fieldSegmentation; // Add field segmentation instance

// Farm coordinates for Amritsar, Punjab (major agricultural region with wheat and paddy fields)
const farmCenter = [31.6340, 74.8723];
const farmBoundaryCoords = [
    [31.6355, 74.8705],
    [31.6365, 74.8735],
    [31.6345, 74.8745],
    [31.6325, 74.8740],
    [31.6315, 74.8715],
    [31.6330, 74.8700]
];

// Infestation zones (23% of farm area)
const infestationZoneCoords = [
    [
        [31.6350, 74.8710],
        [31.6360, 74.8720],
        [31.6355, 74.8730],
        [31.6345, 74.8725]
    ],
    [
        [31.6320, 74.8720],
        [31.6330, 74.8730],
        [31.6325, 74.8735],
        [31.6315, 74.8730]
    ]
];

// Pesticide treatment zones (78% of farm area)
const pesticideTreatmentCoords = [
    [
        [31.6335, 74.8705],
        [31.6360, 74.8710],
        [31.6365, 74.8730],
        [31.6340, 74.8740],
        [31.6320, 74.8735],
        [31.6315, 74.8720]
    ]
];

// Initialize Leaflet Map with Satellite Imagery
function initMap() {
    // Create map with satellite imagery as base
    map = L.map('farmMap').setView(farmCenter, 17);

    // Add satellite imagery tile layer as default
    const satelliteLayer = L.tileLayer('https://mt1.google.com/vt/lyrs=s&x={x}&y={y}&z={z}', {
        attribution: 'Imagery © Google',
        maxZoom: 20
    });
    
    satelliteLayer.addTo(map);
    
    // Add error handling for tile loading
    satelliteLayer.on('tileerror', function(error) {
        console.error('Google satellite tile loading error:', error);
        // Fallback to Bing satellite if Google fails
        const bingLayer = L.tileLayer('https://ecn.t3.tiles.virtualearth.net/tiles/a{q}.jpeg?g=1', {
            attribution: '© Microsoft Bing Maps',
            maxZoom: 19,
            subdomains: '0123'
        });
        bingLayer.addTo(map);
        
        bingLayer.on('tileerror', function(error2) {
            console.error('Bing satellite tile loading error:', error2);
            // Final fallback to OpenStreetMap
            L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                attribution: '© OpenStreetMap contributors'
            }).addTo(map);
        });
    });
    
    console.log('Map initialized with Google satellite imagery');

    // Create farm boundary
    farmBoundary = L.polygon(farmBoundaryCoords, {
        color: '#2E7D32',
        weight: 3,
        opacity: 0.8,
        fillColor: '#4CAF50',
        fillOpacity: 0.1
    }).addTo(map);

    // Add farm boundary popup
    farmBoundary.bindPopup(`
        <div style="padding: 10px;">
            <h4 style="margin: 0 0 10px 0; color: #2E7D32;">Rajesh Kumar's Farm</h4>
            <p style="margin: 5px 0;"><strong>Total Area:</strong> 12.5 acres</p>
            <p style="margin: 5px 0;"><strong>Crop Type:</strong> Rice & Wheat</p>
            <p style="margin: 5px 0;"><strong>Soil Type:</strong> Sandy Loam Soil</p>
            <p style="margin: 5px 0;"><strong>Last Survey:</strong> Today</p>
        </div>
    `);

    // Initialize overlays
    initializeInfestationZones();
    initializePesticideZones();
    
    // Add farm marker
    const farmMarker = L.marker(farmCenter).addTo(map);
    
    farmMarker.bindPopup(`
        <div style="padding: 10px;">
            <h4 style="margin: 0 0 10px 0; color: #2E7D32;">🏡 Farm Center</h4>
            <p style="margin: 5px 0;"><strong>Owner:</strong> Rajesh Kumar</p>
            <p style="margin: 5px 0;"><strong>Coordinates:</strong> ${farmCenter[0].toFixed(4)}°N, ${farmCenter[1].toFixed(4)}°E</p>
            <p style="margin: 5px 0;"><strong>Elevation:</strong> 234m above sea level</p>
        </div>
    `);

    // Load Sentinel Hub data automatically
    setTimeout(() => {
        console.log('Auto-loading Sentinel data...');
        if (typeof loadSentinelData === 'function') {
            loadSentinelData();
        } else {
            console.error('loadSentinelData function not found');
        }
    }, 1000);

    // Initialize other components
    console.log('Initializing Sentinel API...');
    if (typeof initializeSentinelAPI === 'function') {
        initializeSentinelAPI();
    } else {
        console.error('initializeSentinelAPI function not found');
    }
    updateFarmStatistics();
}

// Initialize infestation zones
function initializeInfestationZones() {
    infestationZoneCoords.forEach((zoneCoords, index) => {
        const infestationZone = L.polygon(zoneCoords, {
            color: '#FF5722',
            weight: 2,
            opacity: 0.8,
            fillColor: '#FF5722',
            fillOpacity: 0.4
        }).addTo(map);
        
        infestationZones.push(infestationZone);
        
        // Add popup for infestation zones
        infestationZone.bindPopup(`
            <div style="padding: 10px;">
                <h4 style="margin: 0 0 10px 0; color: #FF5722;">🐛 Infestation Zone ${index + 1}</h4>
                <p style="margin: 5px 0;"><strong>Severity:</strong> ${index === 0 ? 'High' : 'Medium'}</p>
                <p style="margin: 5px 0;"><strong>Affected Area:</strong> ${index === 0 ? '1.2' : '1.7'} acres</p>
                <p style="margin: 5px 0;"><strong>Pest Type:</strong> Brown Plant Hopper</p>
                <p style="margin: 5px 0;"><strong>Treatment:</strong> ${index === 0 ? 'Urgent' : 'Scheduled'}</p>
            </div>
        `);
    });
}

// Initialize pesticide zones
function initializePesticideZones() {
    pesticideTreatmentCoords.forEach((zoneCoords, index) => {
        const pesticideZone = L.polygon(zoneCoords, {
            color: '#2196F3',
            weight: 2,
            opacity: 0.6,
            fillColor: '#2196F3',
            fillOpacity: 0.2
        }).addTo(map);
        
        pesticideZones.push(pesticideZone);
        
        // Add popup for pesticide zones
        pesticideZone.bindPopup(`
            <div style="padding: 10px;">
                <h4 style="margin: 0 0 10px 0; color: #2196F3;">💧 Treatment Zone ${index + 1}</h4>
                <p style="margin: 5px 0;"><strong>Coverage:</strong> 9.75 acres (78%)</p>
                <p style="margin: 5px 0;"><strong>Pesticide Type:</strong> Organic Bio-pesticide</p>
                <p style="margin: 5px 0;"><strong>Application Date:</strong> Yesterday</p>
                <p style="margin: 5px 0;"><strong>Effectiveness:</strong> 85%</p>
                <p style="margin: 5px 0;"><strong>Next Treatment:</strong> In 7 days</p>
            </div>
        `);
    });
}

// Portal functionality
document.addEventListener('DOMContentLoaded', function() {
    // Check if user is logged in
    const isLoggedIn = sessionStorage.getItem('isLoggedIn');
    const username = sessionStorage.getItem('username');
    
    if (!isLoggedIn || isLoggedIn !== 'true') {
        // Redirect to login page if not logged in
        window.location.href = 'login.html';
        return;
    }
    
    // Update welcome message with username if available
    if (username) {
        const welcomeMessage = document.querySelector('.welcome-message');
        if (welcomeMessage) {
            welcomeMessage.textContent = `Welcome back, ${username}! Your agricultural management dashboard`;
        }
    }
    
    // Initialize dashboard
    initializeDashboard();
    
    // Initialize map
    initMap();
    
    // Initialize map controls
    initializeMapControls();
    
    // Initialize animations
    initializeAnimations();
    
    // Initialize real-time updates
    initializeRealTimeUpdates();
    
    // Initialize Sentinel Hub API
    console.log('Initializing Sentinel Hub API in DOMContentLoaded...');
    if (typeof initializeSentinelAPI === 'function') {
        initializeSentinelAPI();
    } else {
        console.error('initializeSentinelAPI function not available in DOMContentLoaded');
    }
    
    // Logout functionality
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', function() {
            // Add loading state
            this.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Logging out...';
            this.disabled = true;
            
            // Clear session storage
            sessionStorage.removeItem('isLoggedIn');
            sessionStorage.removeItem('username');
            
            // Show logout message
            showMessage('Logging out...', 'info');
            
            // Redirect to home page after a short delay
            setTimeout(() => {
                window.location.href = 'index.html';
            }, 1500);
        });
    }
    
    // Function to show messages
    function showMessage(message, type) {
        // Remove existing message if any
        const existingMessage = document.querySelector('.portal-message');
        if (existingMessage) {
            existingMessage.remove();
        }
        
        // Create message element
        const messageDiv = document.createElement('div');
        messageDiv.className = `portal-message ${type}`;
        messageDiv.innerHTML = `
            <i class="fas fa-info-circle"></i>
            <span>${message}</span>
        `;
        
        // Insert message at the top of main content
        const mainContent = document.querySelector('.portal-main');
        if (mainContent) {
            mainContent.insertBefore(messageDiv, mainContent.firstChild);
        }
        
        // Auto-remove message after 3 seconds
        setTimeout(() => {
            if (messageDiv.parentNode) {
                messageDiv.remove();
            }
        }, 3000);
    }
    
    // Dashboard initialization
    function initializeDashboard() {
        // Animate progress bars
        animateProgressBars();
        
        // Load farmer data
        loadFarmerData();
        
        // Initialize tooltips
        initializeTooltips();
    }
    
    // Animate progress bars with realistic data
    function animateProgressBars() {
        const progressBars = document.querySelectorAll('.progress-fill');
        
        setTimeout(() => {
            progressBars.forEach((bar, index) => {
                let targetWidth;
                switch(index) {
                    case 0: // Infestation level
                        targetWidth = '23%';
                        break;
                    case 1: // Pesticide coverage
                        targetWidth = '78%';
                        break;
                    default:
                        targetWidth = '65%';
                }
                bar.style.width = targetWidth;
            });
        }, 500);
    }
    
    // Load and display farmer data
    function loadFarmerData() {
        const farmerData = {
            name: "Rajesh Kumar",
            id: "FRM-2024-001",
            location: "Pune, Maharashtra",
            farmSize: "12.5 acres",
            cropType: "Rice & Wheat",
            lastInspection: "2024-01-15",
            contactNumber: "+91 98765 43210",
            infestationLevel: 23,
            pesticideCoverage: 78,
            totalArea: 12.5,
            treatedArea: 9.75,
            healthyArea: 9.6,
            infectedArea: 2.9
        };
        
        // Update percentage displays
        updatePercentageDisplays(farmerData);
        
        // Update statistics
        updateStatistics(farmerData);
        
        // Load recent activities
        loadRecentActivities();
    }
    
    // Update percentage displays with animation
    function updatePercentageDisplays(data) {
        const infestationValue = document.querySelector('.infestation-card .percentage-value');
        const pesticideValue = document.querySelector('.pesticide-card .percentage-value');
        
        if (infestationValue) {
            animateNumber(infestationValue, 0, data.infestationLevel, 1500);
        }
        
        if (pesticideValue) {
            animateNumber(pesticideValue, 0, data.pesticideCoverage, 1500);
        }
    }
    
    // Update farm statistics
    function updateStatistics(data) {
        const statValues = document.querySelectorAll('.stat-value');
        
        if (statValues.length >= 4) {
            animateNumber(statValues[0], 0, data.totalArea, 1200, 1);
            animateNumber(statValues[1], 0, data.treatedArea, 1200, 1);
            animateNumber(statValues[2], 0, data.healthyArea, 1200, 1);
            animateNumber(statValues[3], 0, data.infectedArea, 1200, 1);
        }
    }
    
    // Animate numbers with easing
    function animateNumber(element, start, end, duration, decimals = 0) {
        const startTime = performance.now();
        
        function update(currentTime) {
            const elapsed = currentTime - startTime;
            const progress = Math.min(elapsed / duration, 1);
            
            // Easing function (ease-out)
            const easeOut = 1 - Math.pow(1 - progress, 3);
            const current = start + (end - start) * easeOut;
            
            element.textContent = current.toFixed(decimals);
            
            if (progress < 1) {
                requestAnimationFrame(update);
            }
        }
        
        requestAnimationFrame(update);
    }
    
    // Load recent activities
    function loadRecentActivities() {
        const activities = [
            {
                icon: '🚁',
                title: 'Drone Survey Completed',
                description: 'Orthomosaic mapping completed for sector A-3. High-resolution images captured.',
                time: '2 hours ago'
            },
            {
                icon: '💧',
                title: 'Pesticide Application',
                description: 'Targeted pesticide spraying completed in infected areas (2.9 acres).',
                time: '1 day ago'
            },
            {
                icon: '📊',
                title: 'Infestation Analysis',
                description: 'AI analysis detected 23% infestation level in the northern section.',
                time: '2 days ago'
            },
            {
                icon: '🌱',
                title: 'Crop Health Assessment',
                description: 'Overall crop health improved by 15% compared to last month.',
                time: '3 days ago'
            },
            {
                icon: '📱',
                title: 'Mobile Alert Sent',
                description: 'Weather advisory and irrigation recommendations sent to farmer.',
                time: '1 week ago'
            }
        ];
        
        const activitiesList = document.querySelector('.activities-list');
        if (activitiesList) {
            activitiesList.innerHTML = activities.map(activity => `
                <div class="activity-item">
                    <div class="activity-icon">${activity.icon}</div>
                    <div class="activity-content">
                        <h4>${activity.title}</h4>
                        <p>${activity.description}</p>
                        <span class="activity-time">${activity.time}</span>
                    </div>
                </div>
            `).join('');
        }
    }
    
    // Initialize map controls
    function initializeMapControls() {
        const mapButtons = document.querySelectorAll('.map-btn');
        
        mapButtons.forEach(button => {
            button.addEventListener('click', function() {
                // Remove active class from all buttons
                mapButtons.forEach(btn => btn.classList.remove('active'));
                
                // Add active class to clicked button
                this.classList.add('active');
                
                // Update map view based on button data-layer
                const layerType = this.getAttribute('data-layer');
                updateMapView(layerType);
            });
        });
        
        // Initialize with satellite view using Sentinel Hub
        setTimeout(() => {
            updateMapView('satellite');
        }, 1000);
    }
    
    // Update map view based on selected layer
    function updateMapView(layerType) {
        if (!map) return;
        
        // Hide all overlays first
        hideAllOverlays();
        
        // Remove existing base layers
        map.eachLayer(function (layer) {
            if (layer._url) {
                console.log('Removing layer:', layer._url);
                map.removeLayer(layer);
            }
        });
        
        console.log('Switching to layer type:', layerType);
        
        switch(layerType) {
            case 'satellite':
                // Add satellite imagery base layer
                const satLayer = L.tileLayer('https://mt1.google.com/vt/lyrs=s&x={x}&y={y}&z={z}', {
                    attribution: 'Imagery © Google',
                    maxZoom: 20
                });
                satLayer.addTo(map);
                satLayer.on('tileerror', function(error) {
                    console.error('Google satellite tile error:', error);
                    // Fallback to Bing
                    const bingLayer = L.tileLayer('https://ecn.t3.tiles.virtualearth.net/tiles/a{q}.jpeg?g=1', {
                        attribution: '© Microsoft Bing Maps',
                        maxZoom: 19,
                        subdomains: '0123'
                    });
                    bingLayer.addTo(map);
                });
                console.log('Google satellite layer added');
                loadSentinelData();
                if (farmBoundary) farmBoundary.addTo(map);
                break;
                
            case 'terrain':
                // Switch to OpenStreetMap terrain view
                L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', {
                    attribution: '© OpenTopoMap contributors'
                }).addTo(map);
                if (farmBoundary) farmBoundary.addTo(map);
                break;
                
            case 'pesticide':
                // Add satellite imagery base layer
                const pestLayer = L.tileLayer('https://mt1.google.com/vt/lyrs=s&x={x}&y={y}&z={z}', {
                    attribution: 'Imagery © Google',
                    maxZoom: 20
                });
                pestLayer.addTo(map);
                loadSentinelData();
                if (farmBoundary) farmBoundary.addTo(map);
                // Show pesticide zones
                pesticideZones.forEach(zone => {
                    if (zone.addTo) zone.addTo(map);
                });
                break;
                
            case 'infestation':
                // Add satellite imagery base layer
                const infestLayer = L.tileLayer('https://mt1.google.com/vt/lyrs=s&x={x}&y={y}&z={z}', {
                    attribution: 'Imagery © Google',
                    maxZoom: 20
                });
                infestLayer.addTo(map);
                loadSentinelData();
                if (farmBoundary) farmBoundary.addTo(map);
                // Show infestation zones
                infestationZones.forEach(zone => {
                    if (zone.addTo) zone.addTo(map);
                });
                break;
                
            case 'health':
                // Add satellite imagery base layer
                const healthLayer = L.tileLayer('https://mt1.google.com/vt/lyrs=s&x={x}&y={y}&z={z}', {
                    attribution: 'Imagery © Google',
                    maxZoom: 20
                });
                healthLayer.addTo(map);
                loadSentinelData();
                if (farmBoundary) farmBoundary.addTo(map);
                // Show both zones for health overview
                pesticideZones.forEach(zone => {
                    if (zone.addTo) zone.addTo(map);
                });
                infestationZones.forEach(zone => {
                    if (zone.addTo) zone.addTo(map);
                });
                break;
        }
        
        
        currentMapType = layerType;
    }
    
    // Hide all map overlays
    function hideAllOverlays() {
        if (farmBoundary && map.hasLayer(farmBoundary)) {
            map.removeLayer(farmBoundary);
        }
        infestationZones.forEach(zone => {
            if (zone.addTo && map.hasLayer(zone)) {
                map.removeLayer(zone);
            }
        });
        pesticideZones.forEach(zone => {
            if (zone.addTo && map.hasLayer(zone)) {
                map.removeLayer(zone);
            }
        });
        
        // Clear Sentinel overlays
        if (typeof clearSentinelOverlays === 'function') {
            clearSentinelOverlays();
        }
    }
    
    // Initialize animations
    function initializeAnimations() {
        // Intersection Observer for scroll animations
        const observerOptions = {
            threshold: 0.1,
            rootMargin: '0px 0px -50px 0px'
        };
        
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.style.opacity = '1';
                    entry.target.style.transform = 'translateY(0)';
                }
            });
        }, observerOptions);
        
        // Observe all cards and sections
        const animatedElements = document.querySelectorAll('.analytics-card, .profile-card, .map-container, .activities-list');
        animatedElements.forEach(el => {
            el.style.opacity = '0';
            el.style.transform = 'translateY(30px)';
            el.style.transition = 'all 0.6s cubic-bezier(0.25, 0.46, 0.45, 0.94)';
            observer.observe(el);
        });
    }
    
    // Initialize tooltips
    function initializeTooltips() {
        const tooltipElements = document.querySelectorAll('[data-tooltip]');
        
        tooltipElements.forEach(element => {
            element.addEventListener('mouseenter', showTooltip);
            element.addEventListener('mouseleave', hideTooltip);
        });
    }
    
    // Show tooltip
    function showTooltip(event) {
        const tooltip = document.createElement('div');
        tooltip.className = 'tooltip';
        tooltip.textContent = event.target.getAttribute('data-tooltip');
        
        tooltip.style.cssText = `
            position: absolute;
            background: rgba(0, 0, 0, 0.8);
            color: white;
            padding: 8px 12px;
            border-radius: 6px;
            font-size: 0.85rem;
            z-index: 1000;
            pointer-events: none;
            opacity: 0;
            transition: opacity 0.3s ease;
        `;
        
        document.body.appendChild(tooltip);
        
        const rect = event.target.getBoundingClientRect();
        tooltip.style.left = rect.left + (rect.width / 2) - (tooltip.offsetWidth / 2) + 'px';
        tooltip.style.top = rect.top - tooltip.offsetHeight - 10 + 'px';
        
        setTimeout(() => tooltip.style.opacity = '1', 10);
        
        event.target._tooltip = tooltip;
    }
    
    // Hide tooltip
    function hideTooltip(event) {
        if (event.target._tooltip) {
            event.target._tooltip.remove();
            delete event.target._tooltip;
        }
    }
    
    // Initialize real-time updates
    function initializeRealTimeUpdates() {
        // Simulate real-time data updates every 30 seconds
        setInterval(() => {
            updateRealTimeData();
        }, 30000);
        
        // Add last updated timestamp
        updateLastUpdatedTime();
        setInterval(updateLastUpdatedTime, 60000);
    }
    
    // Update real-time data
    function updateRealTimeData() {
        // Simulate small changes in data
        const infestationElement = document.querySelector('.infestation-card .percentage-value');
        const pesticideElement = document.querySelector('.pesticide-card .percentage-value');
        
        if (infestationElement) {
            const currentValue = parseInt(infestationElement.textContent);
            const newValue = Math.max(0, Math.min(100, currentValue + (Math.random() - 0.5) * 2));
            animateNumber(infestationElement, currentValue, Math.round(newValue), 1000);
            
            // Update progress bar
            const progressBar = document.querySelector('.infestation-card .progress-fill');
            if (progressBar) {
                progressBar.style.width = Math.round(newValue) + '%';
            }
        }
        
        if (pesticideElement) {
            const currentValue = parseInt(pesticideElement.textContent);
            const newValue = Math.max(0, Math.min(100, currentValue + Math.random() * 1));
            animateNumber(pesticideElement, currentValue, Math.round(newValue), 1000);
            
            // Update progress bar
            const progressBar = document.querySelector('.pesticide-card .progress-fill');
            if (progressBar) {
                progressBar.style.width = Math.round(newValue) + '%';
            }
        }
    }
    
    // Update last updated timestamp
    function updateLastUpdatedTime() {
        const now = new Date();
        const timeString = now.toLocaleTimeString('en-US', { 
            hour12: true, 
            hour: 'numeric', 
            minute: '2-digit' 
        });
        
        // Add or update timestamp in welcome section
        let timestampElement = document.querySelector('.last-updated');
        if (!timestampElement) {
            timestampElement = document.createElement('p');
            timestampElement.className = 'last-updated';
            timestampElement.style.cssText = `
                color: var(--text-light);
                font-size: 0.9rem;
                margin-top: 10px;
                opacity: 0.8;
            `;
            
            const welcomeMessage = document.querySelector('.welcome-message');
            if (welcomeMessage) {
                welcomeMessage.parentNode.insertBefore(timestampElement, welcomeMessage.nextSibling);
            }
        }
        
        timestampElement.innerHTML = `<i class="fas fa-clock"></i> Last updated: ${timeString}`;
    }
    
    // Add smooth scrolling for any anchor links
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                target.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });

    // Initialize Sentinel Hub integration
    initializeSentinelHub();
});

// Initialize field image segmentation
async function initializeFieldSegmentation() {
    try {
        console.log('Initializing field image segmentation...');
        fieldSegmentation = new FieldImageSegmentation();
        
        // Calculate bounds for the field image based on farm coordinates
        const bounds = [
            [farmBoundaryCoords[0][0], farmBoundaryCoords[0][1]], // Southwest
            [farmBoundaryCoords[2][0], farmBoundaryCoords[2][1]]  // Northeast
        ];
        
        await fieldSegmentation.initialize('./field_1.jpg', bounds);
        
        // Make it globally available for Sentinel API
        window.fieldSegmentation = fieldSegmentation;
        
        console.log('Field image segmentation initialized successfully');
        
        // Update farm statistics with segmented data
        updateFarmStatisticsFromSegmentation();
        
    } catch (error) {
        console.error('Error initializing field segmentation:', error);
        console.log('Continuing without field segmentation...');
    }
}

// Update farm statistics based on image segmentation
function updateFarmStatisticsFromSegmentation() {
    if (!fieldSegmentation) return;
    
    try {
        const stats = fieldSegmentation.generateCropStatistics();
        
        // Update the statistics display
        document.getElementById('healthy-percentage').textContent = `${stats.healthy}%`;
        document.getElementById('medium-percentage').textContent = `${stats.moderate}%`;
        document.getElementById('high-percentage').textContent = `${stats.stressed}%`;
        
        console.log('Farm statistics updated from segmentation:', stats);
    } catch (error) {
        console.error('Error updating statistics from segmentation:', error);
    }
}
// Initialize Sentinel Hub API
async function initializeSentinelHub() {
    try {
        console.log('Initializing Sentinel Hub API...');
        
        // Initialize field segmentation first
        await initializeFieldSegmentation();
        
        // Use demo credentials for testing (replace with real credentials later)
        const clientId = 'your-client-id-here';
        const clientSecret = 'your-client-secret-here';
        
        // For demo purposes, we'll simulate the API with realistic agricultural imagery
        sentinelAPI = {
            async getSatelliteImagery(bbox, width = 512, height = 512) {
                console.log('Simulating satellite imagery for bbox:', bbox);
                // Return a realistic agricultural field image
                return 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNTEyIiBoZWlnaHQ9IjUxMiIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZGVmcz48cGF0dGVybiBpZD0iZmllbGQiIHBhdHRlcm5Vbml0cz0idXNlclNwYWNlT25Vc2UiIHdpZHRoPSI2NCIgaGVpZ2h0PSI2NCI+PHJlY3Qgd2lkdGg9IjY0IiBoZWlnaHQ9IjY0IiBmaWxsPSIjNmE4YTNhIi8+PHJlY3QgeD0iMCIgeT0iMCIgd2lkdGg9IjMyIiBoZWlnaHQ9IjMyIiBmaWxsPSIjNzI5MjQyIi8+PHJlY3QgeD0iMzIiIHk9IjMyIiB3aWR0aD0iMzIiIGhlaWdodD0iMzIiIGZpbGw9IiM3MjkyNDIiLz48L3BhdHRlcm4+PC9kZWZzPjxyZWN0IHdpZHRoPSI1MTIiIGhlaWdodD0iNTEyIiBmaWxsPSJ1cmwoI2ZpZWxkKSIvPjwvc3ZnPg==';
            },
            
            async getNDVIData(bbox, width = 512, height = 512) {
                console.log('Simulating NDVI data for bbox:', bbox);
                // Return a realistic NDVI visualization with proper color gradients
                return 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNTEyIiBoZWlnaHQ9IjUxMiIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZGVmcz48cmFkaWFsR3JhZGllbnQgaWQ9Im5kdmkiIGN4PSI1MCUiIGN5PSI1MCUiIHI9IjUwJSI+PHN0b3Agb2Zmc2V0PSIwJSIgc3RvcC1jb2xvcj0iIzAwODAwMCIgc3RvcC1vcGFjaXR5PSIwLjgiLz48c3RvcCBvZmZzZXQ9IjMwJSIgc3RvcC1jb2xvcj0iIzQwYTA0MCIgc3RvcC1vcGFjaXR5PSIwLjciLz48c3RvcCBvZmZzZXQ9IjYwJSIgc3RvcC1jb2xvcj0iI2ZmZmYwMCIgc3RvcC1vcGFjaXR5PSIwLjYiLz48c3RvcCBvZmZzZXQ9IjEwMCUiIHN0b3AtY29sb3I9IiNmZjAwMDAiIHN0b3Atb3BhY2l0eT0iMC41Ii8+PC9yYWRpYWxHcmFkaWVudD48L2RlZnM+PHJlY3Qgd2lkdGg9IjUxMiIgaGVpZ2h0PSI1MTIiIGZpbGw9InVybCgjbmR2aSkiLz48L3N2Zz4=';
            },
            
            async getEVIData(bbox, width = 512, height = 512) {
                console.log('Simulating EVI data for bbox:', bbox);
                // Return a realistic EVI visualization
                return 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNTEyIiBoZWlnaHQ9IjUxMiIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZGVmcz48bGluZWFyR3JhZGllbnQgaWQ9ImV2aSIgeDE9IjAlIiB5MT0iMCUiIHgyPSIxMDAlIiB5Mj0iMTAwJSI+PHN0b3Agb2Zmc2V0PSIwJSIgc3RvcC1jb2xvcj0iIzAwNDAwMCIgc3RvcC1vcGFjaXR5PSIwLjciLz48c3RvcCBvZmZzZXQ9IjUwJSIgc3RvcC1jb2xvcj0iIzAwODAwMCIgc3RvcC1vcGFjaXR5PSIwLjgiLz48c3RvcCBvZmZzZXQ9IjEwMCUiIHN0b3AtY29sb3I9IiMwMGEwMDAiIHN0b3Atb3BhY2l0eT0iMC42Ii8+PC9saW5lYXJHcmFkaWVudD48L2RlZnM+PHJlY3Qgd2lkdGg9IjUxMiIgaGVpZ2h0PSI1MTIiIGZpbGw9InVybCgjZXZpKSIvPjwvc3ZnPg==';
            },
            
            coordinatesToBbox: function(coords) {
                const lats = coords.map(c => c.lat);
                const lngs = coords.map(c => c.lng);
                return [Math.min(...lngs), Math.min(...lats), Math.max(...lngs), Math.max(...lats)];
            },
            
            coordinatesToGeometry: function(coords) {
                return {
                    type: 'Polygon',
                    coordinates: [coords.map(c => [c.lng, c.lat])]
                };
            },
            
            async getFarmStatistics(geometry, date) {
                console.log('Simulating farm statistics');
                return {
                    data: [{
                        outputs: {
                            statistics: {
                                mean: 0.65,
                                min: 0.2,
                                max: 0.9
                            }
                        }
                    }]
                };
            },
            
            async getBatchStatistics(geometries, startDate, endDate) {
                console.log('Simulating batch statistics');
                return {
                    data: geometries.map((_, index) => ({
                        outputs: {
                            ndvi: {
                                statistics: {
                                    default: {
                                        mean: 0.6 + (index * 0.1),
                                        min: 0.3,
                                        max: 0.85
                                    }
                                }
                            },
                            evi: {
                                statistics: {
                                    default: {
                                        mean: 0.55 + (index * 0.08),
                                        min: 0.25,
                                        max: 0.8
                                    }
                                }
                            }
                        }
                    }))
                };
            }
        };
        
        console.log('Sentinel Hub API initialized (demo mode)');
        return true;
    } catch (error) {
        console.error('Error initializing Sentinel Hub:', error);
        return false;
    }
}

// Sentinel Hub API Integration
let currentOverlays = [];

async function initializeSentinelAPI() {
    // This function is called from the main initialization
    // The actual initialization is now handled in initializeSentinelHub()
    console.log('Sentinel API integration ready');
    
    // Add button to load real satellite data
    addSatelliteDataButton();
    addOverlayControls();
}

function addSatelliteDataButton() {
    const mapControls = document.querySelector('.map-controls');
    if (mapControls) {
        const satelliteBtn = document.createElement('button');
        satelliteBtn.className = 'map-btn';
        satelliteBtn.innerHTML = '<i class="fas fa-satellite"></i> Real Satellite Data';
        satelliteBtn.onclick = loadRealSatelliteData;
        mapControls.appendChild(satelliteBtn);
    }
}

function addOverlayControls() {
    const mapControls = document.querySelector('.map-controls');
    if (mapControls) {
        // Create overlay control panel
        const overlayPanel = document.createElement('div');
        overlayPanel.className = 'overlay-controls';
        overlayPanel.innerHTML = `
            <div class="overlay-panel">
                <h4><i class="fas fa-layer-group"></i> Satellite Layers</h4>
                <div class="overlay-options">
                    <label class="overlay-option">
                        <input type="checkbox" id="satellite-imagery" checked>
                        <span>Satellite Imagery</span>
                    </label>
                    <label class="overlay-option">
                        <input type="checkbox" id="ndvi-overlay">
                        <span>NDVI (Crop Health)</span>
                    </label>
                    <label class="overlay-option">
                        <input type="checkbox" id="evi-overlay">
                        <span>EVI (Enhanced Vegetation)</span>
                    </label>
                </div>
                <div class="overlay-actions">
                    <button class="overlay-btn" onclick="clearAllOverlays()">
                        <i class="fas fa-trash"></i> Clear All
                    </button>
                    <button class="overlay-btn" onclick="refreshOverlays()">
                        <i class="fas fa-sync"></i> Refresh
                    </button>
                </div>
            </div>
        `;
        
        // Add CSS for overlay controls
        const style = document.createElement('style');
        style.textContent = `
            .overlay-controls {
                position: absolute;
                top: 120px;
                right: 10px;
                background: white;
                border-radius: 8px;
                box-shadow: 0 2px 10px rgba(0,0,0,0.1);
                padding: 15px;
                min-width: 200px;
                z-index: 1000;
            }
            
            .overlay-panel h4 {
                margin: 0 0 10px 0;
                color: #2c5530;
                font-size: 14px;
            }
            
            .overlay-options {
                margin-bottom: 15px;
            }
            
            .overlay-option {
                display: flex;
                align-items: center;
                margin-bottom: 8px;
                cursor: pointer;
                font-size: 13px;
            }
            
            .overlay-option input {
                margin-right: 8px;
            }
            
            .overlay-actions {
                display: flex;
                gap: 8px;
            }
            
            .overlay-btn {
                flex: 1;
                padding: 6px 10px;
                border: 1px solid #ddd;
                background: #f8f9fa;
                border-radius: 4px;
                cursor: pointer;
                font-size: 12px;
                transition: all 0.2s;
            }
            
            .overlay-btn:hover {
                background: #e9ecef;
                border-color: #adb5bd;
            }
        `;
        document.head.appendChild(style);
        
        mapControls.appendChild(overlayPanel);
        
        // Add event listeners for overlay toggles
        document.getElementById('satellite-imagery').addEventListener('change', toggleSatelliteImagery);
        document.getElementById('ndvi-overlay').addEventListener('change', toggleNDVIOverlay);
        document.getElementById('evi-overlay').addEventListener('change', toggleEVIOverlay);
    }
}

function toggleSatelliteImagery(event) {
    const overlay = currentOverlays.find(o => o.type === 'satellite');
    if (overlay) {
        overlay.overlay.setOpacity(event.target.checked ? 1.0 : 0.0);
    }
}

function toggleNDVIOverlay(event) {
    const overlay = currentOverlays.find(o => o.type === 'ndvi');
    if (overlay) {
        overlay.overlay.setOpacity(event.target.checked ? 0.7 : 0.0);
    }
}

function toggleEVIOverlay(event) {
    const overlay = currentOverlays.find(o => o.type === 'evi');
    if (overlay) {
        overlay.overlay.setOpacity(event.target.checked ? 0.6 : 0.0);
    }
}

// Toggle NDVI overlay visibility
function toggleNDVIOverlay() {
    console.log('Toggling NDVI overlay');
    
    // First check if we have overlays loaded
    if (currentOverlays.length === 0) {
        console.log('No overlays loaded, loading satellite data first');
        loadRealSatelliteData();
        return;
    }
    
    const ndviOverlay = currentOverlays.find(o => o.type === 'ndvi');
    if (ndviOverlay) {
        const currentOpacity = ndviOverlay.overlay.getOpacity();
        const newOpacity = currentOpacity > 0 ? 0 : 0.8;
        ndviOverlay.overlay.setOpacity(newOpacity);
        console.log('NDVI overlay opacity set to:', newOpacity);
        
        // Update button text
        const ndviBtn = document.querySelector('[onclick="toggleNDVIOverlay()"]');
        if (ndviBtn) {
            ndviBtn.textContent = newOpacity > 0 ? 'Hide NDVI' : 'Show NDVI';
            if (newOpacity > 0) {
                ndviBtn.classList.add('active');
            } else {
                ndviBtn.classList.remove('active');
            }
        }
    } else {
        console.log('NDVI overlay not found, loading satellite data');
        loadRealSatelliteData();
    }
}

// Toggle EVI overlay visibility
function toggleEVIOverlay() {
    console.log('Toggling EVI overlay');
    
    // First check if we have overlays loaded
    if (currentOverlays.length === 0) {
        console.log('No overlays loaded, loading satellite data first');
        loadRealSatelliteData();
        return;
    }
    
    const eviOverlay = currentOverlays.find(o => o.type === 'evi');
    if (eviOverlay) {
        const currentOpacity = eviOverlay.overlay.getOpacity();
        const newOpacity = currentOpacity > 0 ? 0 : 0.8;
        eviOverlay.overlay.setOpacity(newOpacity);
        console.log('EVI overlay opacity set to:', newOpacity);
        
        // Update button text
        const eviBtn = document.querySelector('[onclick="toggleEVIOverlay()"]');
        if (eviBtn) {
            eviBtn.textContent = newOpacity > 0 ? 'Hide EVI' : 'Show EVI';
            if (newOpacity > 0) {
                eviBtn.classList.add('active');
            } else {
                eviBtn.classList.remove('active');
            }
        }
    } else {
        console.log('EVI overlay not found, loading satellite data');
        loadRealSatelliteData();
    }
}

// Toggle between satellite and NDVI view
function toggleSatelliteView() {
    console.log('Toggling satellite view');
    
    // First check if we have overlays loaded
    if (currentOverlays.length === 0) {
        console.log('No overlays loaded, loading satellite data first');
        loadRealSatelliteData();
        return;
    }
    
    const satelliteOverlay = currentOverlays.find(o => o.type === 'satellite');
    if (satelliteOverlay) {
        const currentOpacity = satelliteOverlay.overlay.getOpacity();
        const newOpacity = currentOpacity > 0 ? 0 : 1.0;
        satelliteOverlay.overlay.setOpacity(newOpacity);
        console.log('Satellite overlay opacity set to:', newOpacity);
        
        // Update button text
        const satBtn = document.querySelector('[onclick="toggleSatelliteView()"]');
        if (satBtn) {
            satBtn.textContent = newOpacity > 0 ? 'Hide Satellite' : 'Show Satellite';
            if (newOpacity > 0) {
                satBtn.classList.add('active');
            } else {
                satBtn.classList.remove('active');
            }
        }
    } else {
        console.log('Satellite overlay not found, loading satellite data');
        loadRealSatelliteData();
   }
}

function clearAllOverlays() {
    currentOverlays.forEach(overlayData => {
        overlayData.overlay.setMap(null);
    });
    currentOverlays = [];
    
    // Reset checkboxes
    document.getElementById('satellite-imagery').checked = true;
    document.getElementById('ndvi-overlay').checked = false;
    document.getElementById('evi-overlay').checked = false;
}

function refreshOverlays() {
    clearAllOverlays();
    loadSentinelData();
}

// Global overlay variables
let pesticideOverlay = null;
let infestationOverlay = null;

// Toggle pesticide areas overlay
function togglePesticideAreas() {
    if (pesticideOverlay) {
        // Remove existing overlay
        map.removeLayer(pesticideOverlay);
        pesticideOverlay = null;
        console.log('Pesticide overlay removed');
    } else {
        // Add pesticide overlay
        if (fieldSegmentation) {
            const pesticideUrl = fieldSegmentation.generatePesticideOverlay();
            const bounds = [
                [farmBoundaryCoords[0][0], farmBoundaryCoords[0][1]], // Southwest
                [farmBoundaryCoords[2][0], farmBoundaryCoords[2][1]]  // Northeast
            ];
            
            pesticideOverlay = L.imageOverlay(pesticideUrl, bounds, {
                opacity: 0.6,
                attribution: 'Pesticide Treatment Areas'
            });
            
            pesticideOverlay.addTo(map);
            console.log('Pesticide overlay added');
        } else {
            alert('Field segmentation not available. Please wait for initialization.');
        }
    }
}

// Toggle infestation zones overlay
function toggleInfestationZones() {
    if (infestationOverlay) {
        // Remove existing overlay
        map.removeLayer(infestationOverlay);
        infestationOverlay = null;
        console.log('Infestation overlay removed');
    } else {
        // Add infestation overlay
        if (fieldSegmentation) {
            const infestationUrl = fieldSegmentation.generatePestOverlay();
            const bounds = [
                [farmBoundaryCoords[0][0], farmBoundaryCoords[0][1]], // Southwest
                [farmBoundaryCoords[2][0], farmBoundaryCoords[2][1]]  // Northeast
            ];
            
            infestationOverlay = L.imageOverlay(infestationUrl, bounds, {
                opacity: 0.5,
                attribution: 'Pest Infestation Zones'
            });
            
            infestationOverlay.addTo(map);
            console.log('Infestation overlay added');
        } else {
            alert('Field segmentation not available. Please wait for initialization.');
        }
    }
}

// Update farm statistics based on current data
function updateFarmStatistics() {
    console.log('Updating farm statistics...');
    
    // Get farm details elements
    const locationElement = document.querySelector('.farm-details p:nth-child(2)');
    const coordinatesElement = document.querySelector('.farm-details p:nth-child(3)');
    const elevationElement = document.querySelector('.farm-details p:nth-child(4)');
    const soilTypeElement = document.querySelector('.farm-details p:nth-child(5)');
    
    // Update with current farm data
    if (locationElement) {
        locationElement.innerHTML = '<strong>Location:</strong> Amritsar, Punjab';
    }
    if (coordinatesElement) {
        coordinatesElement.innerHTML = '<strong>Coordinates:</strong> 31.6340° N, 74.8723° E';
    }
    if (elevationElement) {
        elevationElement.innerHTML = '<strong>Elevation:</strong> 234m above sea level';
    }
    if (soilTypeElement) {
        soilTypeElement.innerHTML = '<strong>Soil Type:</strong> Sandy Loam Soil';
    }
    
    console.log('Farm statistics updated successfully');
}

// Load real satellite data for the current view
function loadRealSatelliteData() {
    console.log('Loading real satellite data...');
    
    // Check if we have satellite overlays available
    const satelliteOverlay = currentOverlays.find(overlay => overlay.type === 'satellite');
    
    if (satelliteOverlay) {
        console.log('Satellite data already loaded, toggling visibility');
        satelliteOverlay.overlay.setOpacity(satelliteOverlay.overlay.options.opacity > 0 ? 0 : 0.8);
    } else {
        console.log('Loading new satellite data from Sentinel Hub');
        
        // Use the existing loadSentinelData function to load satellite imagery
        if (typeof loadSentinelData === 'function') {
            loadSentinelData();
        } else {
            console.warn('loadSentinelData function not available, using fallback');
            // Fallback: ensure satellite base layer is visible
            updateMapView('satellite');
        }
    }
}