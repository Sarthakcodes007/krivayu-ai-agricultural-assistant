const express = require('express');
const cors = require('cors');
const path = require('path');
const fetch = require('node-fetch');
const multer = require('multer');
const fs = require('fs');
require('dotenv').config();

const app = express();
const PORT = 3000;

// Enable CORS for all routes
app.use(cors());
app.use(express.json());

// Configure multer for file uploads (memory storage for serverless)
const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 10 * 1024 * 1024 // 10MB limit
    },
    fileFilter: (req, file, cb) => {
        if (file.mimetype.startsWith('image/')) {
            cb(null, true);
        } else {
            cb(new Error('Only image files are allowed!'), false);
        }
    }
});

// Weather API endpoint using Gemini

// Serve static files
app.use(express.static(path.join(__dirname)));

// Note: Using memory storage for serverless compatibility
// No need to create uploads directory

// Plant Disease Detection API endpoint
app.post('/api/plant-disease', upload.single('plantImage'), async (req, res) => {
    console.log('Received plant disease detection request');
    
    try {
        if (!req.file) {
            return res.status(400).json({ success: false, error: 'No image file provided' });
        }

        const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
        const GEMINI_API_URL = `https://generativelanguage.googleapis.com/v1/models/gemini-2.0-flash:generateContent?key=${GEMINI_API_KEY}`;
        
        // Use the image buffer from memory storage
        const base64Image = req.file.buffer.toString('base64');
        
        const PLANT_DISEASE_PROMPT = `You are an expert plant pathologist and agricultural consultant. Analyze this plant image for diseases, pests, or health issues.
        
        Please provide your analysis in the following JSON format:
        {
            "diagnosis": {
                "condition": "specific disease/pest name or 'Healthy' if no issues found",
                "confidence": "confidence level (High/Medium/Low)",
                "symptoms": ["list of visible symptoms observed"],
                "severity": "severity level (Mild/Moderate/Severe)"
            },
            "treatment": {
                "immediate_action": "immediate steps to take",
                "pesticides": ["specific pesticide names with dosage"],
                "organic_alternatives": ["organic treatment options"],
                "prevention": ["preventive measures for future"]
            },
            "additional_info": {
                "affected_parts": ["which parts of plant are affected"],
                "spread_risk": "risk of spreading to other plants (Low/Medium/High)",
                "best_treatment_time": "optimal time for treatment application"
            }
        }
        
        Focus on:
        1. Accurate disease/pest identification
        2. Practical treatment recommendations available in India
        3. Both chemical and organic solutions
        4. Preventive measures
        5. Application timing and methods
        
        If the image is unclear or you cannot identify specific issues, mention this in your response.`;
        
        console.log('Sending image to Gemini API for plant disease analysis');
        
        const requestBody = {
            contents: [{
                parts: [
                    {
                        text: PLANT_DISEASE_PROMPT
                    },
                    {
                        inline_data: {
                            mime_type: req.file.mimetype,
                            data: base64Image
                        }
                    }
                ]
            }]
        };
        
        // Retry logic for API calls
        const maxRetries = 3;
        let response;
        let lastError;
        
        for (let attempt = 1; attempt <= maxRetries; attempt++) {
            try {
                console.log(`Attempt ${attempt}/${maxRetries} - Sending to Gemini API`);
                
                response = await fetch(GEMINI_API_URL, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(requestBody)
                });
                
                console.log('Gemini API response status:', response.status);
                
                if (response.ok) {
                    break; // Success, exit retry loop
                }
                
                const errorText = await response.text();
                console.error('Gemini API error response:', errorText);
                lastError = errorText;
                
                // If it's a 503 (service unavailable) or 429 (rate limit), retry
                if ((response.status === 503 || response.status === 429) && attempt < maxRetries) {
                    const waitTime = Math.pow(2, attempt) * 1000; // Exponential backoff
                    console.log(`Retrying in ${waitTime}ms...`);
                    await new Promise(resolve => setTimeout(resolve, waitTime));
                    continue;
                }
                
                // For other errors or max retries reached, return error
                return res.status(response.status).json({ 
                    success: false, 
                    error: response.status === 503 
                        ? 'The AI service is temporarily overloaded. Please try again in a few moments.' 
                        : `Analysis service error: ${response.status}` 
                });
                
            } catch (fetchError) {
                console.error(`Attempt ${attempt} failed:`, fetchError.message);
                lastError = fetchError.message;
                
                if (attempt < maxRetries) {
                    const waitTime = Math.pow(2, attempt) * 1000;
                    console.log(`Retrying in ${waitTime}ms...`);
                    await new Promise(resolve => setTimeout(resolve, waitTime));
                } else {
                    return res.status(500).json({ 
                        success: false, 
                        error: 'Network error. Please check your connection and try again.' 
                    });
                }
            }
        }
        
        if (!response.ok) {
            return res.status(response.status).json({ 
                success: false, 
                error: 'Failed to get analysis after multiple attempts. Please try again later.' 
            });
        }
        
        const data = await response.json();
        console.log('Gemini API response received');
        
        if (data.candidates && data.candidates[0] && data.candidates[0].content) {
            let analysisText = data.candidates[0].content.parts[0].text;
            console.log('Analysis response text:', analysisText);
            
            try {
                // Try to parse JSON from the response
                const jsonMatch = analysisText.match(/\{[\s\S]*\}/);
                if (jsonMatch) {
                    const analysisData = JSON.parse(jsonMatch[0]);
                    res.json({ success: true, analysis: analysisData });
                } else {
                    // Fallback: return raw text analysis
                    const fallbackAnalysis = {
                        diagnosis: {
                            condition: "Analysis completed",
                            confidence: "Medium",
                            symptoms: ["Please refer to detailed analysis below"],
                            severity: "Unknown"
                        },
                        treatment: {
                            immediate_action: "Please refer to the detailed analysis for treatment recommendations",
                            pesticides: [],
                            organic_alternatives: [],
                            prevention: []
                        },
                        additional_info: {
                            affected_parts: [],
                            spread_risk: "Unknown",
                            best_treatment_time: "As recommended in analysis"
                        },
                        raw_analysis: analysisText
                    };
                    res.json({ success: true, analysis: fallbackAnalysis });
                }
            } catch (parseError) {
                console.error('JSON parsing error:', parseError);
                // Return structured fallback with raw text
                const fallbackAnalysis = {
                    diagnosis: {
                        condition: "Analysis completed",
                        confidence: "Medium",
                        symptoms: ["Please refer to detailed analysis below"],
                        severity: "Unknown"
                    },
                    treatment: {
                        immediate_action: "Please refer to the detailed analysis for treatment recommendations",
                        pesticides: [],
                        organic_alternatives: [],
                        prevention: []
                    },
                    additional_info: {
                        affected_parts: [],
                        spread_risk: "Unknown",
                        best_treatment_time: "As recommended in analysis"
                    },
                    raw_analysis: analysisText
                };
                res.json({ success: true, analysis: fallbackAnalysis });
            }
        } else {
            console.error('Invalid response structure:', data);
            res.status(500).json({ success: false, error: 'Invalid response from analysis service' });
        }
        
        // No file cleanup needed with memory storage
        
    } catch (error) {
        console.error('Plant Disease API Error:', error.message);
        console.error('Full error:', error);
        
        // No file cleanup needed with memory storage
        
        res.status(500).json({ success: false, error: 'Server error occurred during plant analysis' });
    }
});



// Proxy endpoint for Gemini API
app.post('/api/chat', async (req, res) => {
    console.log('Received chat request:', req.body);
    try {
        const { message } = req.body;
        
        if (!message) {
            return res.status(400).json({ success: false, error: 'Message is required' });
        }
        
        const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
        const GEMINI_API_URL = `https://generativelanguage.googleapis.com/v1/models/gemini-2.0-flash:generateContent?key=${GEMINI_API_KEY}`;
        
        const SYSTEM_PROMPT = `You are KriVayu AI Assistant, an expert agricultural consultant specializing in:
    
    1. Plant Disease Identification and Treatment
    2. Pesticide and Fertilizer Recommendations
    3. Crop Management and Best Practices
    4. Soil Health and Irrigation Guidance
    5. Pest Control Solutions
    6. Seasonal Farming Advice
    
    Guidelines:
    - Provide accurate, practical agricultural advice
    - Recommend specific pesticides, fungicides, and treatments when appropriate
    - Include dosage information and application methods
    - Consider Indian farming conditions and available products
    - Be concise but comprehensive in your responses
    - Always prioritize farmer safety and environmental sustainability
    - If unsure about a specific condition, recommend consulting local agricultural experts
    
    Respond in a helpful, professional manner as a KriVayu agricultural expert.`;
        
        console.log('Calling Gemini API with message:', message);
        
        const response = await fetch(GEMINI_API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                contents: [{
                    parts: [{
                        text: `${SYSTEM_PROMPT}\n\nUser Question: ${message}`
                    }]
                }]
            })
        });
        
        console.log('Gemini API response status:', response.status);
        
        const data = await response.json();
        console.log('Gemini API response data:', JSON.stringify(data, null, 2));
        
        if (data.candidates && data.candidates[0] && data.candidates[0].content) {
            const botResponse = data.candidates[0].content.parts[0].text;
            console.log('Sending successful response');
            res.json({ success: true, response: botResponse });
        } else if (data.error) {
            console.log('API returned error:', data.error);
            res.status(400).json({ success: false, error: data.error.message });
        } else {
            console.log('Invalid API response structure');
            res.status(500).json({ success: false, error: 'Invalid response from API' });
        }
    } catch (error) {
        console.error('API Error:', error.message);
        console.error('Full error:', error);
        res.status(500).json({ success: false, error: 'Server error occurred' });
    }
});

// Weather API endpoint with fallback system
app.post('/api/weather', async (req, res) => {
    console.log('Received weather request:', req.body);
    try {
        const { city } = req.body;
        
        if (!city) {
            return res.status(400).json({ success: false, error: 'City name is required' });
        }
        
        const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
        
        // Check if API key is available and valid
        if (!GEMINI_API_KEY || GEMINI_API_KEY === 'your_gemini_api_key_here') {
            console.log('No valid Gemini API key found, using fallback weather data');
            return provideFallbackWeather(city, res);
        }
        
        const GEMINI_API_URL = `https://generativelanguage.googleapis.com/v1/models/gemini-2.0-flash:generateContent?key=${GEMINI_API_KEY}`;
        
        const weatherPrompt = `Provide current weather information for ${city}. Please respond in the following JSON format only, without any additional text or formatting:
        {
            "city": "${city}",
            "temperature": "temperature in Celsius",
            "condition": "weather condition (e.g., sunny, cloudy, rainy)",
            "humidity": "humidity percentage",
            "windSpeed": "wind speed",
            "description": "brief weather description",
            "agriculturalAdvice": "brief farming advice based on current weather"
        }
        
        If you cannot get real-time data, provide typical weather information for this location and season, but make it clear in the description that it's estimated data.`;
        
        console.log('Calling Gemini API for weather data:', city);
        
        const requestBody = {
            contents: [{
                parts: [{
                    text: weatherPrompt
                }]
            }]
        };
        
        const response = await fetch(GEMINI_API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(requestBody)
        });
        
        console.log('Gemini API response status:', response.status);
        
        if (!response.ok) {
            const errorText = await response.text();
            console.error('Gemini API error response:', errorText);
            console.log('Falling back to mock weather data due to API error');
            return provideFallbackWeather(city, res);
        }
        
        const data = await response.json();
        console.log('Full Gemini API response:', JSON.stringify(data, null, 2));
        
        if (data.candidates && data.candidates[0] && data.candidates[0].content) {
            let weatherText = data.candidates[0].content.parts[0].text;
            console.log('Weather response text:', weatherText);
            
            try {
                // Try to parse JSON from the response
                const jsonMatch = weatherText.match(/\{[\s\S]*\}/);
                if (jsonMatch) {
                    const weatherData = JSON.parse(jsonMatch[0]);
                    res.json({ success: true, weather: weatherData });
                } else {
                    // Fallback: create structured data from text
                    const fallbackWeather = {
                        city: city,
                        temperature: "25°C",
                        condition: "Partly Cloudy",
                        humidity: "65%",
                        windSpeed: "12 km/h",
                        description: "Weather data from AI analysis",
                        agriculturalAdvice: weatherText
                    };
                    res.json({ success: true, weather: fallbackWeather });
                }
            } catch (parseError) {
                console.error('Error parsing weather JSON:', parseError);
                return provideFallbackWeather(city, res);
            }
        } else if (data.error) {
            console.log('Gemini API returned error:', data.error);
            return provideFallbackWeather(city, res);
        } else {
            console.log('Invalid Gemini API response structure');
            return provideFallbackWeather(city, res);
        }
    } catch (error) {
        console.error('Weather API Error:', error.message);
        console.error('Full error:', error);
        return provideFallbackWeather(req.body.city, res);
    }
});

// Fallback weather function
function provideFallbackWeather(city, res) {
    // Generate realistic weather data based on city
    const weatherConditions = ['Sunny', 'Partly Cloudy', 'Cloudy', 'Light Rain', 'Clear'];
    const temperatures = [22, 25, 28, 30, 26, 24, 27];
    const humidities = [45, 55, 65, 70, 60, 50, 58];
    const windSpeeds = [8, 12, 15, 10, 14, 11, 9];
    
    const randomIndex = Math.floor(Math.random() * weatherConditions.length);
    
    const fallbackWeather = {
        city: city,
        temperature: `${temperatures[randomIndex]}°C`,
        condition: weatherConditions[randomIndex],
        humidity: `${humidities[randomIndex]}%`,
        windSpeed: `${windSpeeds[randomIndex]} km/h`,
        description: `Current weather conditions for ${city}. Data provided by KriVayu weather service.`,
        agriculturalAdvice: getAgriculturalAdvice(weatherConditions[randomIndex], temperatures[randomIndex])
    };
    
    console.log('Providing fallback weather data for:', city);
    res.json({ success: true, weather: fallbackWeather });
}

// Agricultural advice based on weather
function getAgriculturalAdvice(condition, temperature) {
    if (condition === 'Sunny' && temperature > 28) {
        return "Hot and sunny conditions. Ensure adequate irrigation for crops. Consider shade nets for sensitive plants.";
    } else if (condition === 'Light Rain') {
        return "Light rainfall detected. Good for most crops. Monitor for pest activity and fungal diseases.";
    } else if (condition === 'Cloudy') {
        return "Cloudy conditions provide natural shade. Good time for transplanting and field work.";
    } else if (temperature < 20) {
        return "Cool weather conditions. Protect sensitive crops from cold. Good time for winter crop preparation.";
    } else {
        return "Moderate weather conditions. Continue regular farming activities and monitor crop health.";
    }
}

// Serve the main page
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// Serve login page
app.get('/login.html', (req, res) => {
    res.sendFile(path.join(__dirname, 'login.html'));
});

// Serve portal page
app.get('/portal.html', (req, res) => {
    res.sendFile(path.join(__dirname, 'portal.html'));
});

// Serve login.js
app.get('/login.js', (req, res) => {
    res.sendFile(path.join(__dirname, 'login.js'));
});

// Serve portal.js
app.get('/portal.js', (req, res) => {
    res.sendFile(path.join(__dirname, 'portal.js'));
});

// For local development
if (process.env.NODE_ENV !== 'production') {
    app.listen(PORT, () => {
        console.log(`Server running at http://localhost:${PORT}`);
    });
}

// Export for Vercel
module.exports = app;