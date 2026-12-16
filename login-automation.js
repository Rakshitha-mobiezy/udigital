// const { chromium } = require('playwright');
// const fs = require('fs');
// const path = require('path');
// const HybridCaptchaSolver = require('./hybrid-captcha-solver');
// const config = require('./config');

// class LoginAutomation {
//     constructor() {
//         this.browser = null;
//         this.page = null;
//         this.baseUrl = 'https://partners.hathway-connect.com/login.aspx';
//         this.captchaSolver = new HybridCaptchaSolver();
//     }

//     async initialize() {
//         // Launch browser with necessary options
//         this.browser = await chromium.launch({
//             headless: false, // Set to true for headless mode
//             slowMo: 1000,    // Slow down actions for better visibility
//         });
        
//         this.page = await this.browser.newPage();
        
//         // Set viewport and user agent
//         await this.page.setViewportSize({ width: 1280, height: 720 });
//         await this.page.setExtraHTTPHeaders({
//             'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
//         });
//     }

//     async navigateToLogin() {
//         console.log('Navigating to login page...');
//         await this.page.goto(this.baseUrl, { waitUntil: 'networkidle' });
//         await this.page.waitForTimeout(2000);
//     }

//     async fillCredentials(username, password) {
//         console.log('Filling login credentials...');
        
//         // Fill username
//         await this.page.fill('#txtUsername', username);
//         console.log(`Filled username: ${username}`);
        
//         // Fill password
//         await this.page.fill('#txtPassword', password);
//         console.log('Filled password');
//     }

//     async clearSession() {
//         console.log('🧹 Clearing browser session...');
        
//         // Clear all cookies
//         const context = this.page.context();
//         await context.clearCookies();
        
//         // Clear localStorage and sessionStorage
//         await this.page.evaluate(() => {
//             localStorage.clear();
//             sessionStorage.clear();
//         });
        
//         console.log('✅ Session cleared');
//     }

//     async solveCaptcha() {
//         console.log('Starting 6-digit CAPTCHA solving with Python OCR...');
        
//         try {
//             // Wait for CAPTCHA image to load
//             await this.page.waitForSelector('#imgCaptcha', { timeout: 10000 });
            
//             // Take screenshot of the CAPTCHA image
//             const captchaElement = await this.page.$('#imgCaptcha');
//             if (!captchaElement) {
//                 throw new Error('CAPTCHA image not found');
//             }
            
//             // Get the bounding box of the CAPTCHA image
//             const boundingBox = await captchaElement.boundingBox();
            
//             // Take screenshot of just the CAPTCHA area
//             const captchaBuffer = await this.page.screenshot({
//                 clip: {
//                     x: boundingBox.x,
//                     y: boundingBox.y,
//                     width: boundingBox.width,
//                     height: boundingBox.height
//                 }
//             });
            
//             // Save CAPTCHA image for debugging
//             const captchaPath = path.join(__dirname, 'captcha.png');
//             fs.writeFileSync(captchaPath, captchaBuffer);
//             console.log('📸 CAPTCHA image saved for processing...');
            
//             // Use Python OCR bridge
//             console.log('🐍 Using Python OCR (proven working method)...');
//             const result = await this.captchaSolver.solveCaptcha(captchaBuffer, captchaPath);
            
//             if (!result.success) {
//                 throw new Error(`CAPTCHA solving failed: ${result.error}`);
//             }
            
//             const captchaText = result.captcha;
//             console.log(`✅ 6-digit CAPTCHA solved: "${captchaText}" (${result.confidence}% confidence)`);
            
//             // Fill the CAPTCHA input
//             await this.page.fill('#txtcaptcha', captchaText);
//             console.log('📝 CAPTCHA filled in input field');
            
//             return captchaText;
            
//         } catch (error) {
//             console.error('💥 CAPTCHA solving failed:', error.message);
//             throw error;
//         }
//     }

//     async refreshCaptcha() {
//         console.log('Refreshing CAPTCHA...');
//         await this.page.click('#imgcatcharefresh');
//         await this.page.waitForTimeout(2000); // Wait for new CAPTCHA to load
//     }

//     async submitForm() {
//         console.log('Submitting login form...');
//         await this.page.click('#ibtLogIn');
        
//         // Wait for navigation after login submission
//         try {
//             console.log('⏳ Waiting for login response and redirect...');
            
//             // Wait for any navigation to occur
//             await this.page.waitForLoadState('networkidle', { timeout: 15000 });
            
//             // Give it a moment for any additional redirects
//             await this.page.waitForTimeout(3000);
            
//             const currentUrl = this.page.url();
//             console.log(`Final URL after login: ${currentUrl}`);
            
//             // Check if we successfully logged in (not on login page anymore)
//             if (!currentUrl.includes('login')) {
//                 console.log('✅ Login successful - redirected away from login page');
//                 return true;
//             } else {
//                 console.log('❌ Still on login page - login might have failed');
//                 return false;
//             }
            
//         } catch (error) {
//             console.log('Navigation timeout or error:', error.message);
            
//             // Check current URL even if navigation timed out
//             const currentUrl = this.page.url();
//             console.log(`Current URL after timeout: ${currentUrl}`);
            
//             if (!currentUrl.includes('login')) {
//                 console.log('✅ Login appears successful despite navigation timeout');
//                 return true;
//             } else {
//                 console.log('❌ Still on login page - might need to retry CAPTCHA');
//                 return false;
//             }
//         }
//     }

//     async handlePostLogin() {
//         console.log('🔍 Checking final landing page...');
        
//         try {
//             // Give a moment for any final redirects to complete
//             await this.page.waitForTimeout(2000);
            
//             const currentUrl = this.page.url();
//             console.log(`Final URL: ${currentUrl}`);
            
//             // Check what page we landed on
//             if (currentUrl.includes('frmAssignPlan.aspx')) {
//                 console.log('✅ Successfully landed on Assign Plan page');
//                 return { success: true, method: 'direct_redirect', url: currentUrl };
//             } else if (currentUrl.includes('Home.aspx')) {
//                 console.log('📍 Landed on Home page - navigating to Assign Plan...');
                
//                 // Try to navigate directly to Assign Plan page
//                 try {
//                     const assignPlanUrl = currentUrl.replace('/Home.aspx', '/frmAssignPlan.aspx');
//                     console.log(`🎯 Navigating to: ${assignPlanUrl}`);
                    
//                     await this.page.goto(assignPlanUrl, { waitUntil: 'networkidle' });
//                     await this.page.waitForTimeout(2000);
                    
//                     const newUrl = this.page.url();
//                     console.log(`Successfully navigated to: ${newUrl}`);
                    
//                     if (newUrl.includes('frmAssignPlan.aspx')) {
//                         console.log('✅ Successfully reached Assign Plan page');
//                         return { success: true, method: 'manual_navigation', url: newUrl };
//                     } else {
//                         console.log('⚠️  Navigation attempted but ended up elsewhere');
//                         return { success: false, method: 'navigation_failed', url: newUrl };
//                     }
                    
//                 } catch (navError) {
//                     console.error('❌ Failed to navigate to Assign Plan:', navError.message);
//                     return { success: false, method: 'navigation_error', error: navError.message };
//                 }
//             } else if (currentUrl.includes('Transaction')) {
//                 console.log('📍 Landed on Transaction area');
//                 return { success: true, method: 'transaction_area', url: currentUrl };
//             } else {
//                 console.log('📍 Landed on unknown page');
//                 return { success: true, method: 'unknown_page', url: currentUrl };
//             }
            
//         } catch (error) {
//             console.error('❌ Error checking post-login page:', error.message);
//             return { success: false, error: error.message };
//         }
//     }

//     async clickPackManagement() {
//         console.log('Looking for Pack Management button...');
        
//         try {
//             // Wait for the Pack Management image to be available
//             await this.page.waitForSelector('#MasterBody_imgPackManagement', { timeout: 5000 });
//             console.log('Pack Management button found!');
            
//             // Click the Pack Management image
//             await this.page.click('#MasterBody_imgPackManagement');
//             console.log('✅ Pack Management button clicked successfully');
            
//             // Wait for page to load after clicking
//             await this.page.waitForTimeout(3000);
            
//             // Check if navigation occurred
//             const currentUrl = this.page.url();
//             console.log(`Current URL after Pack Management click: ${currentUrl}`);
            
//             return { success: true, method: 'manual_click', url: currentUrl };
            
//         } catch (error) {
//             console.error('❌ Pack Management button not found or click failed:', error.message);
            
//             // Take a screenshot for debugging
//             try {
//                 await this.page.screenshot({ path: 'pack_management_error.png', fullPage: true });
//                 console.log('Screenshot saved as pack_management_error.png for debugging');
//             } catch (screenshotError) {
//                 console.error('Could not save screenshot:', screenshotError.message);
//             }
            
//             return { success: false, error: error.message };
//         }
//     }

//     async handleLoginProcess(username, password, maxRetries = 3) {
//         let attempts = 0;
        
        
//         while (attempts < maxRetries) {
//             try {
//                 console.log(`\n--- Attempt ${attempts + 1} of ${maxRetries} ---`);
                
//                 // Navigate to the page
//                 await this.navigateToLogin();
                
//                 // Fill credentials
//                 await this.fillCredentials(username, password);
                
//                 // Solve CAPTCHA
//                 const captchaText = await this.solveCaptcha();
                
//                 // Submit form
//                 const success = await this.submitForm();
                
//                 if (success) {
//                     console.log('✅ Login process completed successfully!');
                    
//                     // Handle post-login navigation (automatic redirects or Pack Management click)
//                     console.log('\n🎯 Handling post-login navigation...');
//                     const postLoginResult = await this.handlePostLogin();
                    
//                     if (postLoginResult.success) {
//                         let message = '';
//                         switch (postLoginResult.method) {
//                             case 'direct_redirect':
//                                 message = '🎯 Successfully redirected directly to Assign Plan page';
//                                 break;
//                             case 'manual_navigation':
//                                 message = '🎯 Successfully navigated to Assign Plan page from Home page';
//                                 break;
//                             case 'home_page':
//                                 message = '📍 Landed on Home page after login';
//                                 break;
//                             case 'transaction_area':
//                                 message = '📍 Landed in Transaction area';
//                                 break;
//                             case 'unknown_page':
//                                 message = `📍 Logged in successfully (URL: ${postLoginResult.url})`;
//                                 break;
//                         }
//                         console.log(message);
                        
//                         // Save session after successful navigation
//                         console.log('\n💾 Saving login session...');
//                         const sessionSaved = await this.saveSession();
                        
//                         return { 
//                             success: true, 
//                             attempts: attempts + 1, 
//                             captcha: captchaText,
//                             navigation: postLoginResult,
//                             sessionSaved: sessionSaved
//                         };
//                     } else {
//                         console.log('⚠️  Login successful but post-login navigation failed');
//                         return { 
//                             success: true, 
//                             attempts: attempts + 1, 
//                             captcha: captchaText,
//                             navigation: postLoginResult,
//                             sessionSaved: false
//                         };
//                     }
//                 } else {
//                     console.log('❌ Login submission failed, retrying...');
//                 }
                
//             } catch (error) {
//                 console.error(`Attempt ${attempts + 1} failed:`, error.message);
                
//                 // Try refreshing CAPTCHA if we're still on the page
//                 try {
//                     const currentUrl = this.page.url();
//                     if (currentUrl.includes('login')) {
//                         await this.refreshCaptcha();
//                         await this.page.waitForTimeout(1000);
//                     }
//                 } catch (refreshError) {
//                     console.error('Could not refresh CAPTCHA:', refreshError.message);
//                 }
//             }
            
//             attempts++;
            
//             if (attempts < maxRetries) {
//                 console.log(`Waiting before next attempt...`);
//                 await this.page.waitForTimeout(3000);
//             }
//         }
        
//         console.log(`❌ Failed to complete login after ${maxRetries} attempts`);
//         return { success: false, attempts: attempts };
//     }

//     async close() {
//         if (this.browser) {
//             await this.browser.close();
//             console.log('Browser closed');
//         }
//     }

//     async saveSession() {
//         try {
//             // Get cookies and storage state
//             const cookies = await this.page.context().cookies();
//             const storageState = await this.page.context().storageState();
            
//             const sessionData = {
//                 cookies: cookies,
//                 storageState: storageState,
//                 timestamp: new Date().toISOString(),
//                 baseUrl: 'https://cg.hathway-connect.com'
//             };
            
//             const sessionPath = path.join(__dirname, 'session.json');
//             fs.writeFileSync(sessionPath, JSON.stringify(sessionData, null, 2));
//             console.log('💾 Session saved to session.json');
            
//             return true;
//         } catch (error) {
//             console.error('❌ Failed to save session:', error.message);
//             return false;
//         }
//     }
// }

// // Usage example
// async function runLoginAutomation() {
//     const automation = new LoginAutomation();
    
//     try {
//         await automation.initialize();
        
//         // Replace with your actual credentials
//         const username = 'your_username'; // Your login username
//         const password = 'your_password'; // Your login password
        
//         const result = await automation.handleLoginProcess(username, password, 3);
        
//         if (result.success) {
//             console.log(`🎉 Success! Completed in ${result.attempts} attempt(s)`);
//             console.log(`Final CAPTCHA used: ${result.captcha}`);
            
//             if (result.sessionSaved) {
//                 console.log('💾 Session saved for future use');
//             }
            
//             if (result.navigation) {
//                 if (result.navigation.success) {
//                     switch (result.navigation.method) {
//                         case 'direct_redirect':
//                             console.log('🎯 Directly redirected to Assign Plan page');
//                             break;
//                         case 'manual_navigation':
//                             console.log('🎯 Successfully navigated to Assign Plan page');
//                             break;
//                         case 'home_page':
//                             console.log('📍 Landed on Home page');
//                             break;
//                         case 'transaction_area':
//                             console.log('📍 Landed in Transaction area');
//                             break;
//                         case 'unknown_page':
//                             console.log(`📍 Logged in to: ${result.navigation.url}`);
//                             break;
//                     }
//                 } else {
//                     console.log('⚠️  Login successful but navigation issue occurred');
//                 }
//             }
//         } else {
//             console.log('😞 All attempts failed');
//         }
        
//     } catch (error) {
//         console.error('Fatal error:', error);
//     } finally {
//         await automation.close();
//     }
// }

// // Export for use as module
// module.exports = LoginAutomation;

// // Run directly if this file is executed
// if (require.main === module) {
//     runLoginAutomation();
// }

const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const config = require('./config');

class LoginAutomation {
    constructor(options = {}) {
        this.browser = null;
        this.page = null;
        this.baseUrl = config.baseUrl;

        this.operatorId = options.operatorId || '';
        this.username = options.username || '';
        this.password = options.password || '';
        this.stbNumber = options.stbNumber || options.stb || '';
        this.smartcard = String(options.smartcard || options.stbNumber || options.stb || '');   // <-- add
        this.id = options.id ?? null;
        this.headless = options.headless === true || options.headless === 'true';
        this.label = options.label || this.username || 'unknown';
    }

    async initialize() {
        this.browser = await chromium.launch({
            headless: this.headless,
            slowMo: this.headless ? 0 : 100,
        });
        this.page = await this.browser.newPage();
        await this.page.setViewportSize({ width: 1280, height: 720 });
    }

    async login() {
        const page = this.page;
        console.log('Navigating to login page...');
        await page.goto(this.baseUrl, { waitUntil: 'domcontentloaded' });

                const operatorBox = page.locator('input[placeholder="Operator ID"]:visible').first();
        const userBox     = page.locator('input[placeholder="User Name"]:visible').first();
        const passBox     = page.locator('input[type="password"]:visible').first();

        await operatorBox.waitFor({ state: 'visible', timeout: 20000 });

        console.log('Filling credentials...');
        await operatorBox.fill(this.operatorId);
        await userBox.fill(this.username);
        await passBox.fill(this.password);

        // Verify the boxes hold what we passed (password is checked by length only)
        const op = await operatorBox.inputValue();
        const un = await userBox.inputValue();
        const pwLen = (await passBox.inputValue()).length;
        console.log(`⌨️ Operator ID: "${op}", User Name: "${un}", Password length: ${pwLen}`);
        if (op !== this.operatorId || un !== this.username || pwLen !== this.password.length) {
            throw new Error('Login fields do not contain the values that were passed');
        }

        // Remember Me checkbox (may be a styled label, so try the checkbox first, then the text)
        try {
            const checkbox = page.locator('input[type="checkbox"]').first();
            await checkbox.check({ force: true, timeout: 3000 });
        } catch (e) {
            await page.getByText('Remember Me', { exact: false }).first().click();
        }
        const checked = await page.locator('input[type="checkbox"]').first().isChecked().catch(() => null);
        console.log(`☑️ Remember Me checked: ${checked}`);

        await page.screenshot({ path: `debug_before_login_${this.label}.png`, fullPage: true });

                console.log('Clicking LOG IN...');
        const loginBtn = page.getByRole('button', { name: /log\s*in/i }).first();
        await loginBtn.click();

                // "You are already Logged In. Do you want to continue with new Session?" -> click OK
        for (let i = 0; i < 3; i++) {
            const dialogText = page
                .getByText(/already logged in|do you want to continue/i)
                .filter({ visible: true })
                .first();
            try {
                await dialogText.waitFor({ state: 'visible', timeout: i === 0 ? 8000 : 3000 });
            } catch (e) {
                break;   // no popup
            }
            console.log('🪟 Popup after LOG IN:', (await dialogText.innerText()).replace(/\s+/g, ' ').slice(0, 150));
            await page.screenshot({ path: `debug_login_popup_${this.label}.png`, fullPage: true });

                    // Find the OK button by its text (any case), then click it by position
            const okInfo = await page.evaluate(() => {
                const visible = el => {
                    const r = el.getBoundingClientRect();
                    const s = getComputedStyle(el);
                    return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none';
                };
                const all = [...document.querySelectorAll('body *')]
                    .filter(el => visible(el) && /^\s*ok\s*$/i.test(el.innerText || ''));
                const list = all.map(el => `${el.tagName}.${String(el.className || '').slice(0, 40)}`);
                if (!all.length) return { list, box: null };
                const el = all[all.length - 1];          // deepest match
                el.setAttribute('data-auto-ok', '1');
                const r = el.getBoundingClientRect();
                return { list, box: { x: r.x + r.width / 2, y: r.y + r.height / 2 } };
            });
            console.log('🔎 OK candidates:', okInfo.list);
            if (!okInfo.box) throw new Error('OK button not found inside the popup');

            // 1) real mouse click at the button's position (ignores selector/actionability issues)
            await page.mouse.click(okInfo.box.x, okInfo.box.y);
            console.log('✅ OK clicked (mouse).');
            await page.waitForTimeout(1500);

            // 2) if the popup is still showing, click the element through JavaScript
            if (await dialogText.isVisible().catch(() => false)) {
                await page.evaluate(() => {
                    const el = document.querySelector('[data-auto-ok="1"]');
                    if (el) el.click();
                });
                console.log('✅ OK clicked (JavaScript).');
                await page.waitForTimeout(1500);
            }

            // Let the login finish
            await page.waitForLoadState('domcontentloaded', { timeout: 15000 }).catch(() => {});
            await page.waitForTimeout(3000);

            // If we are still on the login form after OK, click LOG IN again
            const stillOnLogin = await page.locator('input[type="password"]:visible').count().catch(() => 0);
            if (stillOnLogin > 0) {
                console.log('Clicking LOG IN again...');
                await loginBtn.click({ noWaitAfter: true });
            } else {
                break;
            }
        }

        // Success = we left /login and the password box is gone
        await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
        await page.waitForTimeout(2000);

        const stillOnLogin =
            page.url().includes('/login') &&
            (await page.locator('input[type="password"]:visible').count()) > 0;

        if (stillOnLogin) {
            const errText = await page
                .locator('.alert, .error, .invalid-feedback, .toast, .swal2-popup, [role="alert"]')
                .first()
                .innerText()
                .catch(() => '');
            await page.screenshot({ path: `debug_login_failed_${this.label}.png`, fullPage: true });
            throw new Error(`Login failed${errText ? ': ' + errText.replace(/\s+/g, ' ').slice(0, 150) : ' (still on login page)'}`);
        }
        console.log(`✅ Logged in. URL: ${page.url()}`);
    }

    // Post-login steps go here later
        // Finds the frame (or main page) that contains the GET DATA button
    async findWorkFrame(timeout = 30000) {
        const end = Date.now() + timeout;
        while (Date.now() < end) {
            for (const f of this.page.frames()) {
                const n = await f.locator('text=/get data/i').filter({ visible: true }).count().catch(() => 0);
                if (n > 0) return f;
            }
            await this.page.waitForTimeout(500);
        }
        throw new Error('Manage Connection Activities page did not load (GET DATA not found)');
    }

    async handlePostLogin() {
        const page = this.page;
        let step = 'starting';
        try {
            if (!this.smartcard) throw new Error('Smart card number is empty');
            console.log(`🔢 Smart card number: "${this.smartcard}"`);

                        // 1. Wait until the dashboard is really there
            step = 'waiting for the dashboard';
            await page.getByText(/Total Connection|Today's Activities/i).first()
                .waitFor({ state: 'visible', timeout: 30000 });
            await page.waitForTimeout(1500);
            console.log(`📍 Dashboard loaded: ${page.url()}`);
            await page.screenshot({ path: `debug_dashboard_${this.label}.png`, fullPage: true });

            // 2. Find the download icon in the left sidebar (5th icon: home, globe, user, arrows, DOWNLOAD)
            step = 'finding the sidebar download icon';
            const found = await page.evaluate(() => {
                const icons = [...document.querySelectorAll('i, svg, img')].filter(el => {
                    const r = el.getBoundingClientRect();
                    const s = getComputedStyle(el);
                    return r.width >= 8 && r.width <= 60 && r.height >= 8 && r.height <= 60 &&
                           r.left < 90 && r.top > 60 && s.visibility !== 'hidden' && s.display !== 'none';
                }).sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top);

                // remove duplicates sitting at the same height
                const rows = [];
                for (const el of icons) {
                    const t = el.getBoundingClientRect().top;
                    if (!rows.length || Math.abs(rows[rows.length - 1].top - t) > 15) rows.push({ top: t, el });
                }
                const list = rows.map(r => `${r.el.tagName} class="${(r.el.getAttribute('class') || '').slice(0, 40)}" top=${Math.round(r.top)}`);

                // prefer an icon whose class says "download", otherwise use the 5th one
                let target = rows.find(r => /download/i.test(r.el.getAttribute('class') || ''));
                if (!target) target = rows[4];
                if (target) target.el.setAttribute('data-auto-menu', '1');
                return { list, picked: !!target };
            });
            console.log('🔎 Sidebar icons:', found.list);
            if (!found.picked) throw new Error('Sidebar download icon not found');
            const menuIcon = page.locator('[data-auto-menu="1"]');

            // 3. Open the small menu and click "Manage Connection Activities"
            step = 'opening Manage Connection Activities';
            const manage = page.getByText('Manage Connection Activities', { exact: true })
                .filter({ visible: true }).first();

            await menuIcon.hover();
            let menuOpen = await manage.waitFor({ state: 'visible', timeout: 3000 }).then(() => true).catch(() => false);
            if (!menuOpen) {
                await menuIcon.click();               // menu opens on click instead of hover
                menuOpen = await manage.waitFor({ state: 'visible', timeout: 5000 }).then(() => true).catch(() => false);
            }
            await page.screenshot({ path: `debug_sidebar_menu_${this.label}.png`, fullPage: true });
            if (!menuOpen) throw new Error('Sidebar menu did not open after clicking the download icon');
            await manage.click();
            console.log('✅ Manage Connection Activities clicked.');

            // 3. Enter the smart card number
            step = 'entering the smart card number';
            const ctx = await this.findWorkFrame();
            // Skip the custom dropdown's own search box (class "searchtext"); we want the Smartcard No. box
            const input = ctx.locator(
                'input[type="text"]:visible:not([readonly]):not(.searchtext), ' +
                'input:not([type]):visible:not([readonly]):not(.searchtext)'
            ).first();
            console.log(await ctx.locator('input').evaluateAll(els => els.map(e => `${e.type} | class="${e.className}" | ph="${e.placeholder}" | id=${e.id} | visible=${!!e.offsetParent}`)));
            await input.waitFor({ state: 'visible', timeout: 10000 });
            await input.click();
            await input.fill('');
            await input.pressSequentially(this.smartcard, { delay: 20 });
            const typed = await input.inputValue();
            console.log(`⌨️ Smart card box contains: "${typed}"`);
            if (typed !== this.smartcard) {
                throw new Error(`Box has "${typed}" but expected "${this.smartcard}"`);
            }
            await page.screenshot({ path: `debug_before_getdata_${this.label}.png`, fullPage: true });

            // 4. Click GET DATA
            step = 'clicking GET DATA';
            await ctx.locator('button:has-text("GET DATA"), a:has-text("GET DATA"), input[value="GET DATA" i]')
                .filter({ visible: true }).first().click();
            console.log('✅ GET DATA clicked.');

            // 5. Wait for the details to load
            step = 'waiting for the connection details';
            try {
                await ctx.getByText('Connection Details').first().waitFor({ state: 'visible', timeout: 30000 });
            } catch (e) {
                const popup = await page.locator('.swal2-popup, .modal.show, .alert').first()
                    .innerText().catch(() => '');
                throw new Error(popup ? `Site says: ${popup.replace(/\s+/g, ' ').slice(0, 150)}` : 'Connection details did not load');
            }
            console.log('✅ Connection details loaded.');
            await page.screenshot({ path: `debug_after_getdata_${this.label}.png`, fullPage: true });

            // 6. Scroll to the bottom and click "Renew Subscription"
            step = 'clicking Renew Subscription';
            const renew = ctx.getByText('Renew Subscription', { exact: true }).first();
            await renew.waitFor({ state: 'attached', timeout: 15000 });
            await renew.scrollIntoViewIfNeeded();
            await renew.waitFor({ state: 'visible', timeout: 5000 });
            await renew.click();
            console.log('✅ Renew Subscription clicked.');

                        // 7. Wait for the "Renew Subscription" grid (the page may load in a different frame)
            step = 'waiting for the Renew Subscription grid';
            let grid = null;
            const gridEnd = Date.now() + 30000;
            while (!grid && Date.now() < gridEnd) {
                for (const f of page.frames()) {
                    const n = await f.getByText('Product Name', { exact: true }).filter({ visible: true }).count().catch(() => 0);
                    if (n > 0) { grid = f; break; }
                }
                if (!grid) await page.waitForTimeout(500);
            }
            if (!grid) throw new Error('Renew Subscription grid did not load');
            const headerLabel = grid.getByText('Product Name', { exact: true }).filter({ visible: true }).first();
            await headerLabel.waitFor({ state: 'visible', timeout: 10000 });
            // the grid sits inside the page's own scroll area, so scroll it into the centre of the view
            await headerLabel.evaluate(el => el.scrollIntoView({ block: 'center' }));
            await page.waitForTimeout(1500);
            await page.screenshot({ path: `debug_renew_grid_${this.label}.png`, fullPage: true });

                        // 8. Tick the header checkbox (marked 1), drawn just left of "Product Name"
            step = 'ticking the checkbox in the Renew Subscription box';
            const chkInfo = await headerLabel.evaluate(label => {
                const lr = label.getBoundingClientRect();
                const list = [];
                let best = null, bestDist = 1e9;
                for (const el of label.ownerDocument.querySelectorAll('input[type="checkbox"]')) {
                    const own = el.getBoundingClientRect();
                    const wrap = (el.parentElement || el).getBoundingClientRect();
                    const r = own.width > 0 ? own : wrap;
                    if (r.width === 0) continue;
                    const dy = Math.abs((r.top + r.height / 2) - (lr.top + lr.height / 2));
                    const dx = lr.left - (r.left + r.width);
                    list.push(`id=${el.id} class="${el.className}" dx=${Math.round(dx)} dy=${Math.round(dy)}`);
                    if (dy < 40 && dx > -10 && dx < 120 && Math.abs(dx) + dy < bestDist) {
                        best = el;
                        bestDist = Math.abs(dx) + dy;
                    }
                }
                if (best) best.setAttribute('data-auto-chk', '1');
                return { list, found: !!best };
            });
            console.log('🔎 Checkbox candidates near "Product Name":', chkInfo.list);

            const box = grid.locator('[data-auto-chk="1"]');
            const isTicked = async () => (chkInfo.found ? await box.isChecked().catch(() => false) : false);

            if (chkInfo.found) {
                // 1) normal check, 2) click the wrapper (custom-styled checkbox)
                await box.check({ force: true, timeout: 3000 }).catch(() => {});
                if (!(await isTicked())) {
                    await box.locator('xpath=..').click({ force: true, timeout: 3000 }).catch(() => {});
                }
            }
            if (!(await isTicked())) {
                // 3) click just left of the "Product Name" text, where the box is drawn
                const lb = await headerLabel.boundingBox();
                await headerLabel.click({
                    position: { x: -24, y: lb ? lb.height / 2 : 10 },
                    force: true,
                    timeout: 3000,
                }).catch(() => {});
            }

            const ticked = await isTicked();
            console.log(`☑️ Header checkbox ticked: ${chkInfo.found ? ticked : '(no input found, verify in screenshot)'}`);
            if (chkInfo.found && !ticked) {
                throw new Error('Could not tick the checkbox in the Renew Subscription box');
            }
            await page.waitForTimeout(1000);
            await page.screenshot({ path: `debug_after_tick_${this.label}.png`, fullPage: true });

            // 8b. Click "Calculate" (marked 1) in the Subscription Charges box
            step = 'clicking Calculate';
            const calcBtn = grid.getByText('Calculate', { exact: true }).filter({ visible: true }).first();
            await calcBtn.waitFor({ state: 'visible', timeout: 10000 });
            await calcBtn.evaluate(el => el.scrollIntoView({ block: 'center' }));
            await calcBtn.click({ timeout: 5000, noWaitAfter: true }).catch(async () => {
                await calcBtn.click({ force: true, timeout: 5000, noWaitAfter: true });
            });
            console.log('✅ Calculate clicked.');
            await page.waitForTimeout(3000);   // let the charges load
            await page.screenshot({ path: `debug_after_calculate_${this.label}.png`, fullPage: true });
            
            // 9. Click SAVE (marked 2), in the page header
            step = 'clicking SAVE';
            const saveSel =
                'button:text-matches("^\\\\s*save\\\\s*$", "i"), a:text-matches("^\\\\s*save\\\\s*$", "i"), ' +
                'input[value="SAVE" i], span:text-matches("^\\\\s*save\\\\s*$", "i")';
            let saveBtn = null;
            for (const f of [grid, page.mainFrame(), ...page.frames()]) {
                const cand = f.locator(saveSel).filter({ visible: true }).first();
                if (await cand.count().catch(() => 0)) { saveBtn = cand; break; }
            }
            if (!saveBtn) throw new Error('SAVE button not found');
            await saveBtn.click({ timeout: 10000, noWaitAfter: true });
            console.log('✅ SAVE clicked.');

            // 10. A popup appears after SAVE: read its text and click OK
            step = 'clicking OK on the popup after SAVE';
            let popupMsg = '';
            let okDone = false;
            const popupEnd = Date.now() + 20000;
            while (!okDone && Date.now() < popupEnd) {
                for (const f of page.frames()) {
                    const info = await f.evaluate(() => {
                        const visible = el => {
                            const r = el.getBoundingClientRect();
                            const s = getComputedStyle(el);
                            return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none';
                        };
                        const all = [...document.querySelectorAll('body *')]
                            .filter(el => visible(el) && /^\s*ok\s*$/i.test(el.innerText || ''));
                        if (!all.length) return null;
                        const el = all[all.length - 1];
                        el.setAttribute('data-auto-ok2', '1');
                        // walk up to the popup container to read its message
                        let box = el.parentElement;
                        for (let i = 0; i < 6 && box && (box.innerText || '').trim().length < 15; i++) box = box.parentElement;
                        return { text: ((box && box.innerText) || '').replace(/\s+/g, ' ').trim().slice(0, 250) };
                    }).catch(() => null);

                    if (info) {
                        popupMsg = info.text.replace(/\s*OK\s*$/i, '').trim();
                        console.log('🪟 Popup after SAVE:', popupMsg || '(no text)');
                        await page.screenshot({ path: `debug_save_popup_${this.label}.png`, fullPage: true });
                        const okEl = f.locator('[data-auto-ok2="1"]');
                        await okEl.click({ force: true, timeout: 5000, noWaitAfter: true }).catch(async () => {
                            await okEl.evaluate(el => el.click()).catch(() => {});
                        });
                        console.log('✅ OK clicked on the popup.');
                        okDone = true;
                        break;
                    }
                }
                if (!okDone) await page.waitForTimeout(500);
            }
            if (!okDone) throw new Error('No popup with an OK button appeared after SAVE');

            await page.waitForTimeout(3000);
            await page.screenshot({ path: `debug_after_save_ok_${this.label}.png`, fullPage: true });

            return {
                success: true,
                message: popupMsg ? popupMsg.slice(0, 150) : 'Renew Subscription saved',
                dueDate: null,
            };
        } catch (error) {
            console.error('❌ Error during post-login steps:', error.message);
            await page.screenshot({ path: `debug_postlogin_error_${this.label}.png`, fullPage: true }).catch(() => {});
            return { success: false, error: `Failed while ${step}: ${String(error.message).split('\n')[0]}` };
        }
    }

    async saveSession() {
        try {
            const state = await this.page.context().storageState();
            fs.writeFileSync(
                path.join(__dirname, `session_${this.label}.json`),
                JSON.stringify(state, null, 2)
            );
            return true;
        } catch (e) {
            console.error('Failed to save session:', e.message);
            return false;
        }
    }

    async run(maxRetries = 3) {
        let lastError = 'Login failed';
        for (let attempt = 1; attempt <= maxRetries; attempt++) {
            try {
                console.log(`\n--- Attempt ${attempt} of ${maxRetries} ---`);
                await this.login();
                const post = await this.handlePostLogin();
                const sessionSaved = await this.saveSession();
                return {
                    success: !!post.success,
                    message: post.success ? (post.message || 'Login successful') : (post.error || 'Post-login steps failed'),
                    dueDate: post.dueDate || null,
                    attempts: attempt,
                    sessionSaved,
                };
            } catch (err) {
                lastError = String(err.message).split('\n')[0];
                console.error(`Attempt ${attempt} failed: ${lastError}`);
                if (this.page.isClosed()) break;
                await new Promise(r => setTimeout(r, 3000));
            }
        }
        return { success: false, message: lastError, dueDate: null, attempts: maxRetries };
    }

    async close() {
        if (this.browser) {
            await this.browser.close();
            console.log('Browser closed');
        }
    }
}

module.exports = LoginAutomation;