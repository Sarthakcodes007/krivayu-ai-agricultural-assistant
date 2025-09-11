document.addEventListener('DOMContentLoaded', function() {
    // Mobile menu toggle
    const menuToggle = document.querySelector('.menu-toggle');
    const nav = document.querySelector('nav');
    const body = document.body;
    
    menuToggle.addEventListener('click', function() {
        nav.classList.toggle('active');
        // Prevent body scrolling when menu is open
        if (nav.classList.contains('active')) {
            body.style.overflow = 'hidden';
        } else {
            body.style.overflow = '';
        }
    });
    
    // Close menu when clicking outside
    document.addEventListener('click', function(event) {
        const isClickInsideNav = nav.contains(event.target);
        const isClickOnToggle = menuToggle.contains(event.target);
        
        if (!isClickInsideNav && !isClickOnToggle && nav.classList.contains('active')) {
            nav.classList.remove('active');
            body.style.overflow = '';
        }
    });
    
    // Smooth scrolling for anchor links
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function(e) {
            e.preventDefault();
            
            // Close mobile menu if open
            if (nav.classList.contains('active')) {
                nav.classList.remove('active');
            }
            
            const targetId = this.getAttribute('href');
            const targetElement = document.querySelector(targetId);
            
            if (targetElement) {
                const headerHeight = document.querySelector('header').offsetHeight;
                window.scrollTo({
                    top: targetElement.offsetTop - headerHeight, // Adjust for header height
                    behavior: 'smooth'
                });
            }
        });
    });
    
    // Active menu item based on scroll position
    const sections = document.querySelectorAll('section');
    const navLinks = document.querySelectorAll('nav ul li a');
    
    window.addEventListener('scroll', function() {
        let current = '';
        
        sections.forEach(section => {
            const sectionTop = section.offsetTop - 100;
            const sectionHeight = section.clientHeight;
            
            if (pageYOffset >= sectionTop) {
                current = section.getAttribute('id');
            }
        });
        
        navLinks.forEach(link => {
            link.classList.remove('active');
            if (link.getAttribute('href').substring(1) === current) {
                link.classList.add('active');
            }
        });
    });
    
    // Language switching functionality
    const languageBtn = document.querySelector('.language-btn');
    const languages = ['english', 'hindi', 'punjabi'];
    let currentLanguageIndex = 0;
    let currentLanguage = document.documentElement.getAttribute('data-language') || 'english';
    
    // Set initial language index
    currentLanguageIndex = languages.indexOf(currentLanguage);
    if (currentLanguageIndex === -1) currentLanguageIndex = 0;

    // Initialize the page with the correct language
    applyTranslations(currentLanguage);

    // Cycle through languages when the language button is clicked
    if (languageBtn) {
        languageBtn.addEventListener('click', function() {
            currentLanguageIndex = (currentLanguageIndex + 1) % languages.length;
            currentLanguage = languages[currentLanguageIndex];
            document.documentElement.setAttribute('data-language', currentLanguage);
            applyTranslations(currentLanguage);
            updateLanguageButton();
        });
    }

    // Apply translations based on the selected language
    function applyTranslations(language) {
        // Update all elements with data-i18n attribute
        document.querySelectorAll('[data-i18n]').forEach(element => {
            const key = element.getAttribute('data-i18n');
            if (translations[language] && translations[language][key]) {
                element.textContent = translations[language][key];
            }
        });

        // Update placeholder attributes for inputs
        document.querySelectorAll('[data-i18n-placeholder]').forEach(element => {
            const key = element.getAttribute('data-i18n-placeholder');
            if (translations[language] && translations[language][key]) {
                element.setAttribute('placeholder', translations[language][key]);
            }
        });
    }

    // Update the language button text to show next language
    function updateLanguageButton() {
        if (languageBtn) {
            const nextLanguageIndex = (currentLanguageIndex + 1) % languages.length;
            const nextLanguage = languages[nextLanguageIndex];
            
            // Display the name of the next language
            const languageNames = {
                'english': 'English',
                'hindi': 'हिंदी', 
                'punjabi': 'ਪੰਜਾਬੀ'
            };
            
            languageBtn.textContent = languageNames[nextLanguage];
        }
    }

    // Initial update of language button
    updateLanguageButton();
    
    // Weather widget functionality
    const weatherButton = document.getElementById('get-weather-btn');
    const weatherCityInput = document.getElementById('weather-city');
    const weatherDisplay = document.getElementById('weather-display');
    

    if (weatherButton && weatherCityInput && weatherDisplay) {
        weatherButton.addEventListener('click', async function() {
            const city = weatherCityInput.value.trim();
            
            if (!city) {
                weatherDisplay.innerHTML = '<p style="color: #ff6b6b;">Please enter a city name</p>';
                return;
            }
            
            // Show loading state
            weatherButton.disabled = true;
            weatherButton.textContent = 'Loading...';
            weatherDisplay.innerHTML = '<p>Fetching weather data...</p>';

            try {
                const response = await fetch('/api/weather', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({ city: city })
                });
                
                const data = await response.json();
                
                if (data.success && data.weather) {
                    const weather = data.weather;
                    weatherDisplay.innerHTML = `
                        <div class="weather-info">
                            <h4>${weather.city}</h4>
                            <div class="weather-details">
                                <p><strong>Temperature:</strong> ${weather.temperature}</p>
                                <p><strong>Condition:</strong> ${weather.condition}</p>
                                <p><strong>Humidity:</strong> ${weather.humidity}</p>
                                <p><strong>Wind Speed:</strong> ${weather.windSpeed}</p>
                            </div>
                            <div class="weather-description">
                                <p><strong>Description:</strong> ${weather.description}</p>
                            </div>
                            ${weather.agriculturalAdvice ? `
                                <div class="agricultural-advice">
                                    <p><strong>Agricultural Advice:</strong> ${weather.agriculturalAdvice}</p>
                                </div>
                            ` : ''}
                        </div>
                    `;
                } else {
                    weatherDisplay.innerHTML = `<p style="color: #ff6b6b;">Error: ${data.error || 'Failed to fetch weather data'}</p>`;
                }
            } catch (error) {
                console.error('Weather fetch error:', error);
                weatherDisplay.innerHTML = '<p style="color: #ff6b6b;">Error connecting to weather service</p>';
            } finally {
                // Reset button state
                weatherButton.disabled = false;
                weatherButton.textContent = 'Get Weather';
            }
        });
        
        // Allow Enter key to trigger weather search
        weatherCityInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                weatherButton.click();
            }
        });
    }
    
    // Plant Disease Detection functionality
    const diseaseUploadBtn = document.querySelector('.upload-btn');
    const diseaseFileInput = document.getElementById('plant-image-input');
    const diseasePreview = document.getElementById('image-preview');
    const diseaseResults = document.getElementById('analysis-results');
    const diseaseAnalyzeBtn = document.getElementById('analyze-btn');
    const uploadArea = document.getElementById('plant-upload-area');
    const previewImage = document.getElementById('preview-image');
    const removeImageBtn = document.getElementById('remove-image-btn');
    const analysisLoading = document.getElementById('analysis-loading');
    const diagnosisContent = document.getElementById('diagnosis-content');
    
    if (diseaseUploadBtn && diseaseFileInput && diseasePreview && diseaseResults && diseaseAnalyzeBtn) {
        // Handle file upload button click
        diseaseUploadBtn.addEventListener('click', function() {
            diseaseFileInput.click();
        });
        
        // Handle drag and drop on upload area
        if (uploadArea) {
            uploadArea.addEventListener('dragover', function(e) {
                e.preventDefault();
                uploadArea.classList.add('dragover');
            });

            uploadArea.addEventListener('dragleave', function(e) {
                e.preventDefault();
                uploadArea.classList.remove('dragover');
            });

            uploadArea.addEventListener('drop', function(e) {
                e.preventDefault();
                uploadArea.classList.remove('dragover');
                const files = e.dataTransfer.files;
                if (files.length > 0) {
                    handleFileSelection(files[0]);
                }
            });

            // Also make upload area clickable
            uploadArea.addEventListener('click', function() {
                diseaseFileInput.click();
            });
        }
        
        // Handle file selection function
        function handleFileSelection(file) {
            if (!file) return;

            // Validate file type
            const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
            if (!allowedTypes.includes(file.type)) {
                const lang = getCurrentLanguage();
                const message = translations[lang]?.invalid_file_type || 'Please select a valid image file (JPG, PNG, WebP)';
                alert(message);
                return;
            }

            // Validate file size (5MB limit)
            const maxSize = 5 * 1024 * 1024; // 5MB in bytes
            if (file.size > maxSize) {
                const lang = getCurrentLanguage();
                const message = translations[lang]?.file_too_large || 'File size must be less than 5MB';
                alert(message);
                return;
            }

            // Show preview
            const reader = new FileReader();
            reader.onload = function(e) {
                previewImage.src = e.target.result;
                uploadArea.style.display = 'none';
                diseasePreview.style.display = 'block';
            };
            reader.readAsDataURL(file);
        }

        // Handle file selection
         diseaseFileInput.addEventListener('change', function(e) {
             const file = e.target.files[0];
             if (file) {
                 handleFileSelection(file);
             }
         });

         // Handle remove image
         if (removeImageBtn) {
             removeImageBtn.addEventListener('click', function() {
                 diseaseFileInput.value = '';
                 previewImage.src = '';
                 diseasePreview.style.display = 'none';
                 uploadArea.style.display = 'block';
                 diseaseResults.style.display = 'none';
                 if (analysisLoading) {
                     analysisLoading.style.display = 'none';
                 }
             });
         }
        
        // Handle analyze button click
        diseaseAnalyzeBtn.addEventListener('click', async function() {
            const file = diseaseFileInput.files[0];
             if (!file) {
                 const currentLang = getCurrentLanguage();
                 const message = translations[currentLang] && translations[currentLang]['select_image_first'] 
                     ? translations[currentLang]['select_image_first'] 
                     : 'Please select an image first';
                 alert(message);
                 return;
             }
            
            // Show loading state
            diseaseAnalyzeBtn.disabled = true;
            const originalText = diseaseAnalyzeBtn.textContent;
            diseaseAnalyzeBtn.textContent = 'Analyzing...';
            if (analysisLoading) {
                analysisLoading.style.display = 'block';
            }
            diseaseResults.style.display = 'none';
            
            try {
                const formData = new FormData();
                formData.append('plantImage', file);
                
                const response = await fetch('/api/plant-disease', {
                    method: 'POST',
                    body: formData
                });
                
                const data = await response.json();
                
                if (data.success && data.analysis) {
                    const analysis = data.analysis;
                    if (diagnosisContent) {
                        diagnosisContent.innerHTML = `
                            <div class="disease-analysis">
                                <h4>Analysis Results</h4>
                                <div class="analysis-section">
                                    <h5>Disease Identification:</h5>
                                    <p><strong>${analysis.diagnosis?.condition || 'No disease detected'}</strong></p>
                                </div>
                                <div class="analysis-section">
                                    <h5>Confidence Level:</h5>
                                    <p>${analysis.diagnosis?.confidence || 'N/A'}</p>
                                </div>
                                <div class="analysis-section">
                                    <h5>Severity:</h5>
                                    <p>${analysis.diagnosis?.severity || 'Unknown'}</p>
                                </div>
                                <div class="analysis-section">
                                    <h5>Symptoms:</h5>
                                    <p>${analysis.diagnosis?.symptoms?.join(', ') || 'No specific symptoms identified'}</p>
                                </div>
                                <div class="analysis-section">
                                    <h5>Immediate Action:</h5>
                                    <p>${analysis.treatment?.immediate_action || 'No immediate action needed'}</p>
                                </div>
                                <div class="analysis-section">
                                    <h5>Recommended Pesticides:</h5>
                                    <p>${analysis.treatment?.pesticides?.join(', ') || 'No pesticides required'}</p>
                                </div>
                                <div class="analysis-section">
                                    <h5>Organic Alternatives:</h5>
                                    <p>${analysis.treatment?.organic_alternatives?.join(', ') || 'No organic alternatives specified'}</p>
                                </div>
                                <div class="analysis-section">
                                    <h5>Prevention Tips:</h5>
                                    <p>${analysis.treatment?.prevention?.join(', ') || 'Maintain good plant hygiene and proper watering'}</p>
                                </div>
                                ${analysis.raw_analysis ? `<div class="analysis-section"><h5>Detailed Analysis:</h5><p>${analysis.raw_analysis}</p></div>` : ''}
                            </div>
                        `;
                    }
                    
                    // Show download report button and store analysis data
                    const downloadBtn = document.getElementById('download-report-btn');
                    if (downloadBtn) {
                        downloadBtn.style.display = 'inline-flex';
                        // Store analysis data for report generation
                        window.currentAnalysis = {
                            diagnosis: analysis.diagnosis,
                            treatment: analysis.treatment,
                            timestamp: new Date().toLocaleString(),
                            imageData: document.getElementById('preview-image')?.src
                        };
                    }
                    
                    diseaseResults.style.display = 'block';
                } else {
                    if (diagnosisContent) {
                        diagnosisContent.innerHTML = `<p style="color: #ff6b6b;">Error: ${data.error || 'Failed to analyze image'}</p>`;
                    }
                    diseaseResults.style.display = 'block';
                }
            } catch (error) {
                console.error('Disease detection error:', error);
                if (diagnosisContent) {
                    diagnosisContent.innerHTML = '<p style="color: #ff6b6b;">Error connecting to analysis service</p>';
                }
                diseaseResults.style.display = 'block';
            } finally {
                // Reset button state
                diseaseAnalyzeBtn.disabled = false;
                diseaseAnalyzeBtn.textContent = originalText;
                if (analysisLoading) {
                    analysisLoading.style.display = 'none';
                }
            }
        });
    }
    
    // Initialize chatbot
    initializeChatbot();
    
    // Initialize PDF download functionality
    initializePDFDownload();
});

// PDF Download functionality
function initializePDFDownload() {
    const downloadBtn = document.getElementById('download-report-btn');
    
    if (downloadBtn) {
        downloadBtn.addEventListener('click', function() {
            if (window.currentAnalysis) {
                generatePDFReport(window.currentAnalysis);
            } else {
                alert('No analysis data available. Please analyze an image first.');
            }
        });
    }
}

// Check if jsPDF is loaded
function checkJsPDFLoaded() {
    return typeof window.jsPDF !== 'undefined' || typeof jsPDF !== 'undefined' || (window.jspdf && window.jspdf.jsPDF);
}

function generatePDFReport(analysisData) {
    try {
        // Check if jsPDF is available
        if (!checkJsPDFLoaded()) {
            alert('PDF library not loaded. Please refresh the page and try again.');
            return;
        }
        
        // Try different ways to access jsPDF
        let jsPDFConstructor;
        if (window.jspdf && window.jspdf.jsPDF) {
            jsPDFConstructor = window.jspdf.jsPDF;
        } else if (window.jsPDF) {
            jsPDFConstructor = window.jsPDF;
        } else if (typeof jsPDF !== 'undefined') {
            jsPDFConstructor = jsPDF;
        } else {
            throw new Error('jsPDF not found');
        }
        
        const doc = new jsPDFConstructor();
        
        // Set up document properties
        doc.setProperties({
            title: 'KriVayu Plant Disease Analysis Report',
            subject: 'Plant Disease Detection Report',
            author: 'KriVayu AI Assistant',
            creator: 'KriVayu Platform'
        });
        
        let yPosition = 20;
        const pageWidth = doc.internal.pageSize.width;
        const margin = 20;
        const contentWidth = pageWidth - (margin * 2);
        
        // Header
        doc.setFontSize(20);
        doc.setFont('helvetica', 'bold');
        doc.text('KriVayu Plant Disease Analysis Report', pageWidth / 2, yPosition, { align: 'center' });
        yPosition += 15;
        
        // Timestamp
        doc.setFontSize(10);
        doc.setFont('helvetica', 'normal');
        doc.text(`Generated on: ${analysisData.timestamp}`, pageWidth / 2, yPosition, { align: 'center' });
        yPosition += 20;
        
        // Add plant image if available
        if (analysisData.imageData) {
            try {
                const imgWidth = 80;
                const imgHeight = 60;
                const imgX = (pageWidth - imgWidth) / 2;
                doc.addImage(analysisData.imageData, 'JPEG', imgX, yPosition, imgWidth, imgHeight);
                yPosition += imgHeight + 15;
            } catch (imgError) {
                console.warn('Could not add image to PDF:', imgError);
            }
        }
        
        // Diagnosis Section
        doc.setFontSize(16);
        doc.setFont('helvetica', 'bold');
        doc.text('Diagnosis', margin, yPosition);
        yPosition += 10;
        
        doc.setFontSize(12);
        doc.setFont('helvetica', 'normal');
        
        // Disease Identification
        if (analysisData.diagnosis?.condition) {
            doc.setFont('helvetica', 'bold');
            doc.text('Disease Identified:', margin, yPosition);
            doc.setFont('helvetica', 'normal');
            doc.text(analysisData.diagnosis.condition, margin + 40, yPosition);
            yPosition += 8;
        }
        
        // Confidence Level
        if (analysisData.diagnosis?.confidence) {
            doc.setFont('helvetica', 'bold');
            doc.text('Confidence Level:', margin, yPosition);
            doc.setFont('helvetica', 'normal');
            doc.text(analysisData.diagnosis.confidence, margin + 40, yPosition);
            yPosition += 8;
        }
        
        // Severity
        if (analysisData.diagnosis?.severity) {
            doc.setFont('helvetica', 'bold');
            doc.text('Severity:', margin, yPosition);
            doc.setFont('helvetica', 'normal');
            doc.text(analysisData.diagnosis.severity, margin + 25, yPosition);
            yPosition += 8;
        }
        
        // Symptoms
        if (analysisData.diagnosis?.symptoms && analysisData.diagnosis.symptoms.length > 0) {
            doc.setFont('helvetica', 'bold');
            doc.text('Symptoms:', margin, yPosition);
            yPosition += 6;
            doc.setFont('helvetica', 'normal');
            const symptomsText = analysisData.diagnosis.symptoms.join(', ');
            const symptomsLines = doc.splitTextToSize(symptomsText, contentWidth - 10);
            doc.text(symptomsLines, margin + 5, yPosition);
            yPosition += symptomsLines.length * 5 + 5;
        }
        
        yPosition += 10;
        
        // Treatment Section
        doc.setFontSize(16);
        doc.setFont('helvetica', 'bold');
        doc.text('Treatment Recommendations', margin, yPosition);
        yPosition += 10;
        
        doc.setFontSize(12);
        
        // Immediate Action
        if (analysisData.treatment?.immediate_action) {
            doc.setFont('helvetica', 'bold');
            doc.text('Immediate Action:', margin, yPosition);
            yPosition += 6;
            doc.setFont('helvetica', 'normal');
            const actionLines = doc.splitTextToSize(analysisData.treatment.immediate_action, contentWidth - 10);
            doc.text(actionLines, margin + 5, yPosition);
            yPosition += actionLines.length * 5 + 8;
        }
        
        // Recommended Pesticides
        if (analysisData.treatment?.pesticides && analysisData.treatment.pesticides.length > 0) {
            doc.setFont('helvetica', 'bold');
            doc.text('Recommended Pesticides:', margin, yPosition);
            yPosition += 6;
            doc.setFont('helvetica', 'normal');
            analysisData.treatment.pesticides.forEach(pesticide => {
                doc.text(`• ${pesticide}`, margin + 5, yPosition);
                yPosition += 5;
            });
            yPosition += 5;
        }
        
        // Organic Alternatives
        if (analysisData.treatment?.organic_alternatives && analysisData.treatment.organic_alternatives.length > 0) {
            doc.setFont('helvetica', 'bold');
            doc.text('Organic Alternatives:', margin, yPosition);
            yPosition += 6;
            doc.setFont('helvetica', 'normal');
            analysisData.treatment.organic_alternatives.forEach(alternative => {
                doc.text(`• ${alternative}`, margin + 5, yPosition);
                yPosition += 5;
            });
            yPosition += 5;
        }
        
        // Prevention Tips
        if (analysisData.treatment?.prevention && analysisData.treatment.prevention.length > 0) {
            doc.setFont('helvetica', 'bold');
            doc.text('Prevention Tips:', margin, yPosition);
            yPosition += 6;
            doc.setFont('helvetica', 'normal');
            analysisData.treatment.prevention.forEach(tip => {
                const tipLines = doc.splitTextToSize(`• ${tip}`, contentWidth - 10);
                doc.text(tipLines, margin + 5, yPosition);
                yPosition += tipLines.length * 5;
            });
        }
        
        // Footer
        const pageHeight = doc.internal.pageSize.height;
        doc.setFontSize(8);
        doc.setFont('helvetica', 'italic');
        doc.text('Generated by KriVayu AI Assistant - Your Agricultural Expert', pageWidth / 2, pageHeight - 10, { align: 'center' });
        
        // Generate filename with timestamp
        const now = new Date();
        const filename = `KriVayu_Plant_Analysis_${now.getFullYear()}${(now.getMonth()+1).toString().padStart(2,'0')}${now.getDate().toString().padStart(2,'0')}_${now.getHours().toString().padStart(2,'0')}${now.getMinutes().toString().padStart(2,'0')}.pdf`;
        
        // Save the PDF
        doc.save(filename);
        
    } catch (error) {
        console.error('Error generating PDF:', error);
        alert('Error generating PDF report: ' + error.message + '. Please refresh the page and try again.');
    }
}

// Chatbot functionality
function initializeChatbot() {
    const chatButton = document.getElementById('chat-button');
    const chatWindow = document.getElementById('chat-window');
    const chatClose = document.getElementById('chat-close');
    const chatInput = document.getElementById('chat-input');
    const chatSend = document.getElementById('chat-send');
    const chatMessages = document.getElementById('chat-messages');
    
    // Local proxy API configuration
    const CHAT_API_URL = '/api/chat';
    
    // Agricultural expert system prompt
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
    
    // Toggle chat window
    chatButton.addEventListener('click', () => {
        chatWindow.classList.toggle('hidden');
    });
    
    chatClose.addEventListener('click', () => {
        chatWindow.classList.add('hidden');
    });
    
    // Send message functionality
    chatSend.addEventListener('click', sendMessage);
    chatInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            sendMessage();
        }
    });
    
    async function sendMessage() {
        const message = chatInput.value.trim();
        console.log('sendMessage called with:', message);
        if (!message) return;
        
        // Add user message to chat
        addMessage(message, 'user');
        chatInput.value = '';
        
        // Show typing indicator
        showTypingIndicator();
        
        console.log('Making API request to:', CHAT_API_URL);
        try {
            // Call local proxy API
            const response = await fetch(CHAT_API_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    message: message
                })
            });
            
            console.log('Response received:', response.status, response.statusText);
            
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            
            const data = await response.json();
            console.log('Response data:', data);
            
            if (data.success && data.response) {
                console.log('Success! Bot response:', data.response);
                hideTypingIndicator();
                addMessage(data.response, 'bot');
            } else if (data.error) {
                console.log('API Error:', data.error);
                throw new Error(`API Error: ${data.error}`);
            } else {
                console.log('Invalid response structure:', data);
                throw new Error('Invalid response from server');
            }
        } catch (error) {
            console.error('Chatbot error details:', error);
            console.error('Error message:', error.message);
            console.error('Error stack:', error.stack);
            hideTypingIndicator();
            
            let errorMessage;
            if (error.message.includes('CORS') || error.message.includes('fetch')) {
                errorMessage = getCurrentLanguage() === 'hindi' ? 
                    'कनेक्शन की समस्या है। कृपया बाद में पुनः प्रयास करें।' : 
                    'Connection issue. Please try again later.';
            } else if (error.message.includes('API Error')) {
                errorMessage = getCurrentLanguage() === 'hindi' ? 
                    'API त्रुटि। कृपया अपनी API key जांचें।' : 
                    'API error. Please check your API key.';
            } else {
                errorMessage = getCurrentLanguage() === 'hindi' ? 
                    translations.hindi.chatbot_error : 
                    translations.english.chatbot_error;
            }
            
            addMessage(errorMessage, 'bot');
        }
    }
    
    function addMessage(text, sender) {
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${sender}-message`;
        
        const contentDiv = document.createElement('div');
        contentDiv.className = 'message-content';
        contentDiv.innerHTML = `<p>${text}</p>`;
        
        messageDiv.appendChild(contentDiv);
        chatMessages.appendChild(messageDiv);
        
        // Scroll to bottom
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }
    
    function showTypingIndicator() {
        const typingDiv = document.createElement('div');
        typingDiv.className = 'message bot-message';
        typingDiv.id = 'typing-indicator';
        
        const contentDiv = document.createElement('div');
        contentDiv.className = 'typing-indicator';
        
        const thinkingText = getCurrentLanguage() === 'hindi' ? 
            translations.hindi.chatbot_thinking : 
            translations.english.chatbot_thinking;
            
        contentDiv.innerHTML = `
            <span>${thinkingText}</span>
            <div class="typing-dots">
                <span></span>
                <span></span>
                <span></span>
            </div>
        `;
        
        typingDiv.appendChild(contentDiv);
        chatMessages.appendChild(typingDiv);
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }
    
    function hideTypingIndicator() {
        const typingIndicator = document.getElementById('typing-indicator');
        if (typingIndicator) {
            typingIndicator.remove();
        }
    }
    
    function getCurrentLanguage() {
        return document.documentElement.getAttribute('data-language') || 'english';
    }
}