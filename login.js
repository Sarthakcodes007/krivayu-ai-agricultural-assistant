// Login functionality with mockup credentials
document.addEventListener('DOMContentLoaded', function() {
    const loginForm = document.getElementById('loginForm');
    const usernameInput = document.getElementById('username');
    const passwordInput = document.getElementById('password');
    
    // Mockup credentials
    const validCredentials = {
        username: 'farmer123',
        password: 'krivayu2024'
    };
    
    loginForm.addEventListener('submit', function(e) {
        e.preventDefault();
        
        const username = usernameInput.value.trim();
        const password = passwordInput.value.trim();
        
        // Validate credentials
        if (username === validCredentials.username && password === validCredentials.password) {
            // Store login status in sessionStorage
            sessionStorage.setItem('isLoggedIn', 'true');
            sessionStorage.setItem('username', username);
            
            // Show success message
            showMessage('Login successful! Redirecting to portal...', 'success');
            
            // Redirect to portal after a short delay
            setTimeout(() => {
                window.location.href = 'portal.html';
            }, 1500);
        } else {
            // Show error message
            showMessage('Invalid username or password. Please try again.', 'error');
            
            // Clear password field
            passwordInput.value = '';
            passwordInput.focus();
        }
    });
    
    // Function to show messages
    function showMessage(message, type) {
        // Remove existing message if any
        const existingMessage = document.querySelector('.login-message');
        if (existingMessage) {
            existingMessage.remove();
        }
        
        // Create message element
        const messageDiv = document.createElement('div');
        messageDiv.className = `login-message ${type}`;
        messageDiv.innerHTML = `
            <i class="fas ${type === 'success' ? 'fa-check-circle' : 'fa-exclamation-circle'}"></i>
            ${message}
        `;
        
        // Insert message before the form
        const loginCard = document.querySelector('.login-card');
        const loginForm = document.querySelector('.login-form');
        loginCard.insertBefore(messageDiv, loginForm);
        
        // Auto-remove error messages after 5 seconds
        if (type === 'error') {
            setTimeout(() => {
                if (messageDiv.parentNode) {
                    messageDiv.remove();
                }
            }, 5000);
        }
    }
    
    // Auto-fill demo credentials on demo button click (if added)
    const demoCredentials = document.querySelector('.demo-credentials');
    if (demoCredentials) {
        demoCredentials.addEventListener('click', function() {
            usernameInput.value = validCredentials.username;
            passwordInput.value = validCredentials.password;
        });
    }
});