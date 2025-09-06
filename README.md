# AgroDrone Solutions Website

## Overview
This is the website for AgroDrone Solutions, showcasing agricultural drone technology and services.

## Deployment Instructions

### Deploying to Vercel

1. **Create a Vercel Account**
   - Sign up at [vercel.com](https://vercel.com) if you don't have an account

2. **Install Vercel CLI** (Optional)
   ```
   npm install -g vercel
   ```

3. **Deploy via GitHub**
   - Push this project to a GitHub repository
   - Log in to Vercel and select "Import Project"
   - Select the GitHub repository
   - Configure your project settings (the defaults should work fine)
   - Click "Deploy"

4. **Deploy via Vercel CLI** (Alternative)
   - Navigate to the project directory in your terminal
   - Run `vercel login` and follow the prompts
   - Run `vercel` to deploy
   - Follow the prompts to configure your project

5. **Configure Custom Domain** (Optional)
   - In the Vercel dashboard, go to your project settings
   - Navigate to the "Domains" section
   - Add your custom domain and follow the instructions

## Project Structure
- `index.html` - Main HTML file
- `styles.css` - CSS styles
- `script.js` - JavaScript functionality
- `vercel.json` - Vercel configuration file

## Local Development
To run the site locally:
```
python -m http.server 8000
```
Then visit http://localhost:8000 in your browser.