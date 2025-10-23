// auth.js - Complete Google Calendar API Integration

class GoogleCalendarAuth {
    constructor() {
        this.CLIENT_ID = '582741559383-h4otjhnc1l4anjq11ci9aad7oaohcj5t.apps.googleusercontent.com';
        this.API_KEY = 'AIzaSyDihdT13gygb0kLEn7r85_DAYQK1IQezcY';
        this.SCOPES = 'https://www.googleapis.com/auth/calendar';
        this.discoveryDocs = ["https://www.googleapis.com/discovery/v1/apis/calendar/v3/rest"];
        this.isAuthenticated = false;
        this.currentUser = null;
        this.gapiLoaded = false;
        this.googleCalendars = [];
        
        this.init();
    }
redirectToAccount() {
    if (this.isAuthenticated) {
        window.location.href = 'account.html';
    } else {
        this.showAuthModal();
    }
}
    async init() {
        console.log('🔐 Auth system initializing...');
        await this.loadGAPI();
        this.loadAuthState();
        this.setupGlobalHandlers();
        this.updateUI();
    }

    async loadGAPI() {
        return new Promise((resolve, reject) => {
            if (window.gapi) {
                this.gapiLoaded = true;
                resolve();
                return;
            }

            const script = document.createElement('script');
            script.src = 'https://apis.google.com/js/api.js';
            script.onload = () => {
                gapi.load('client:auth2', () => {
                    this.gapiLoaded = true;
                    this.initializeGAPI();
                    resolve();
                });
            };
            script.onerror = () => {
                console.warn('Google API не загружена, используем демо-режим');
                resolve();
            };
            document.head.appendChild(script);
        });
    }

    async initializeGAPI() {
        try {
            await gapi.client.init({
                apiKey: this.API_KEY,
                clientId: this.CLIENT_ID,
                discoveryDocs: this.discoveryDocs,
                scope: this.SCOPES
            });

            gapi.auth2.getAuthInstance().isSignedIn.listen((isSignedIn) => {
                this.handleAuthChange(isSignedIn);
            });

            this.handleAuthChange(gapi.auth2.getAuthInstance().isSignedIn.get());
            
        } catch (error) {
            console.error('Error initializing GAPI:', error);
        }
    }

    handleAuthChange(isSignedIn) {
        if (isSignedIn) {
            const googleUser = gapi.auth2.getAuthInstance().currentUser.get();
            const profile = googleUser.getBasicProfile();
            
            this.isAuthenticated = true;
            this.currentUser = {
                id: profile.getId(),
                name: profile.getName(),
                email: profile.getEmail(),
                avatar: profile.getImageUrl(),
                googleUser: googleUser
            };

            this.saveAuthState();
            this.loadGoogleCalendars();
            this.showNotification(`✅ Добро пожаловать, ${this.currentUser.name}!`, 'success');
            this.updateUI();
            
        } else {
            this.isAuthenticated = false;
            this.currentUser = null;
            this.googleCalendars = [];
            this.clearAuth();
            this.updateUI();
        }
    }

    async authenticate() {
        if (!this.gapiLoaded) {
            this.showAuthModal();
            return;
        }

        try {
            this.showLoading('Подключение к Google...');
            const auth2 = gapi.auth2.getAuthInstance();
            await auth2.signIn();
        } catch (error) {
            console.error('Auth error:', error);
            this.hideLoading();
            this.showErrorMessage('Ошибка авторизации: ' + error.error);
        }
    }

    async signOut() {
        if (this.gapiLoaded) {
            try {
                const auth2 = gapi.auth2.getAuthInstance();
                await auth2.signOut();
            } catch (error) {
                console.error('Sign out error:', error);
            }
        }
        
        this.isAuthenticated = false;
        this.currentUser = null;
        this.googleCalendars = [];
        this.clearAuth();
        this.showNotification('👋 Вы вышли из системы', 'info');
        this.updateUI();
    }

    async loadGoogleCalendars() {
        if (!this.isAuthenticated || !this.gapiLoaded) return;

        try {
            const response = await gapi.client.calendar.calendarList.list();
            this.googleCalendars = response.result.items;
            console.log('✅ Loaded Google calendars:', this.googleCalendars.length);
            
            // Update calendar list in UI
            this.updateCalendarList();
            
        } catch (error) {
            console.error('Error loading Google calendars:', error);
        }
    }

    updateCalendarList() {
        // This will be used by calendar app to show Google calendars
        if (window.calendarApp && this.googleCalendars.length > 0) {
            window.calendarApp.setGoogleCalendars(this.googleCalendars);
        }
    }

    // State management
    loadAuthState() {
        const savedAuth = localStorage.getItem('googleAuth');
        const savedDemo = localStorage.getItem('demoAuth');
        
        if (savedAuth) {
            try {
                const authData = JSON.parse(savedAuth);
                this.isAuthenticated = true;
                this.currentUser = authData.user;
                console.log('✅ Loaded authenticated user:', this.currentUser.name);
            } catch (e) {
                console.error('Error loading auth:', e);
                this.clearAuth();
            }
        } else if (savedDemo) {
            try {
                const demoData = JSON.parse(savedDemo);
                this.isAuthenticated = true;
                this.currentUser = demoData.user;
                console.log('✅ Loaded demo user:', this.currentUser.name);
            } catch (e) {
                console.error('Error loading demo:', e);
                this.clearAuth();
            }
        }
    }

    saveAuthState() {
        if (this.isAuthenticated && this.currentUser) {
            const authData = {
                user: this.currentUser,
                timestamp: new Date().toISOString()
            };
            localStorage.setItem('googleAuth', JSON.stringify(authData));
        }
    }

    saveDemoState() {
        if (this.isAuthenticated && this.currentUser) {
            const demoData = {
                user: this.currentUser,
                timestamp: new Date().toISOString()
            };
            localStorage.setItem('demoAuth', JSON.stringify(demoData));
        }
    }

    clearAuth() {
        localStorage.removeItem('googleAuth');
        localStorage.removeItem('demoAuth');
    }

    // Demo authentication
    demoAuth() {
        console.log('🚀 Activating demo mode...');
        
        this.isAuthenticated = true;
        this.currentUser = {
            name: 'Демо Пользователь',
            email: 'demo@synccalendar.com',
            avatar: '👤'
        };
        
        this.saveDemoState();
        this.showNotification('🎮 Демо-режим активирован!', 'success');
        this.updateUI();
        this.closeModal();
        
        // Redirect to calendar if on home page
        if (window.location.pathname.endsWith('index.html') || window.location.pathname === '/') {
            setTimeout(() => {
                this.redirectToCalendar();
            }, 1500);
        }
    }

    // Navigation
    redirectToCalendar() {
        if (this.isAuthenticated) {
            window.location.href = 'calendar.html';
        } else {
            this.showAuthModal();
        }
    }

    redirectToHome() {
        console.log('🏠 Redirecting to home...');
        this.saveAuthState();
        window.location.href = 'index.html';
    }

    // UI Methods
    showAuthModal() {
        const modal = document.getElementById('authModal');
        const modalBody = document.getElementById('modalBody');
        
        modalBody.innerHTML = `
            <div class="auth-modal">
                <div class="auth-header">
                    <h3>🔐 Подключение Google Calendar</h3>
                    <p>Безопасное подключение через официальный Google OAuth 2.0</p>
                </div>
                
                <div class="auth-content">
                    <button class="btn-auth-google" onclick="googleAuth.authenticate()">
                        <span class="auth-icon">G</span>
                        Войти через Google
                    </button>
                    
                    <div class="auth-demo" onclick="googleAuth.demoAuth()">
                        <div class="demo-header">
                            <span>🚀 Демо-режим</span>
                            <small>Попробовать без входа</small>
                        </div>
                        <p>Ознакомьтесь с функциями в демо-режиме. Все данные сохраняются локально.</p>
                    </div>
                </div>

                <div class="auth-features">
                    <div class="auth-feature">
                        <span class="feature-icon">✓</span>
                        <span>Полная синхронизация</span>
                    </div>
                    <div class="auth-feature">
                        <span class="feature-icon">✓</span>
                        <span>Безопасность Google</span>
                    </div>
                    <div class="auth-feature">
                        <span class="feature-icon">✓</span>
                        <span>Бесплатно навсегда</span>
                    </div>
                </div>
            </div>
        `;
        
        modal.style.display = 'block';
    }

    showAccountMenu() {
    // Вместо модального окна перенаправляем на страницу настроек
    this.redirectToAccount();
}

    syncCalendar() {
        if (window.calendarApp) {
            window.calendarApp.syncWithGoogle();
        }
        this.closeModal();
    }

    showHelp() {
        const modal = document.getElementById('authModal');
        const modalBody = document.getElementById('modalBody');
        
        modalBody.innerHTML = `
            <div class="help-modal">
                <div class="modal-header">
                    <h3>❓ Помощь и поддержка</h3>
                    <button class="btn-back" onclick="googleAuth.showAccountMenu()">← Назад</button>
                </div>
                
                <div class="help-content">
                    <div class="help-item">
                        <h4>📞 Техническая поддержка</h4>
                        <p>support@synccalendar.com</p>
                    </div>
                    
                    <div class="help-item">
                        <h4>💬 Чат поддержки</h4>
                        <p>Telegram: @synccalendar_support</p>
                    </div>
                    
                    <div class="help-item">
                        <h4>🔧 Настройка Google API</h4>
                        <p>Для работы с Google Calendar необходимо настроить OAuth 2.0 в Google Cloud Console</p>
                    </div>
                </div>
            </div>
        `;
        
        modal.style.display = 'block';
    }

    closeModal() {
        const modal = document.getElementById('authModal');
        if (modal) {
            modal.style.display = 'none';
        }
    }

    updateUI() {
        this.updateNavigation();
        this.updateHeroSection();
    }

    updateNavigation() {
        const navAuthBtn = document.getElementById('navAuthBtn');
        const calendarNavItem = document.getElementById('calendarNavItem');
        const calendarBtn = document.getElementById('calendarBtn');
        
        if (navAuthBtn) {
            if (this.isAuthenticated) {
                navAuthBtn.textContent = this.currentUser?.name?.split(' ')[0] || 'Календарь';
                navAuthBtn.onclick = () => this.redirectToCalendar();
            } else {
                navAuthBtn.textContent = 'Подключить календарь';
                navAuthBtn.onclick = () => this.showAuthModal();
            }
        }
        
        if (calendarNavItem) {
            calendarNavItem.style.display = this.isAuthenticated ? 'block' : 'none';
        }
        
        if (calendarBtn) {
            calendarBtn.style.display = this.isAuthenticated ? 'flex' : 'none';
            calendarBtn.onclick = () => this.redirectToCalendar();
        }
    }

    updateHeroSection() {
        if (!this.isAuthenticated) return;

        const heroTitle = document.querySelector('.hero-title');
        const heroDescription = document.querySelector('.hero-description');
        const heroActions = document.querySelector('.hero-actions');
        
        if (heroTitle) {
            heroTitle.innerHTML = `Добро пожаловать, <span class="gradient-text">${this.currentUser.name.split(' ')[0]}!</span>`;
        }
        
        if (heroDescription) {
            heroDescription.textContent = 'Ваш Google Calendar успешно подключен. Все события синхронизированы и готовы к использованию.';
        }
        
        if (heroActions) {
            heroActions.innerHTML = `
                <button class="btn-hero-primary" onclick="googleAuth.redirectToCalendar()">
                    <span class="btn-icon">📅</span>
                    Перейти в календарь
                </button>
                <button class="btn-hero-secondary" onclick="googleAuth.showAccountMenu()">
                    Настройки аккаунта
                </button>
            `;
        }
    }

    // Utility methods
    showLoading(message = 'Загрузка...') {
        let loader = document.getElementById('loadingOverlay');
        if (!loader) {
            loader = document.createElement('div');
            loader.id = 'loadingOverlay';
            loader.className = 'loading-overlay';
            loader.innerHTML = `
                <div class="loading-content">
                    <div class="loading-spinner"></div>
                    <p class="loading-text">${message}</p>
                </div>
            `;
            document.body.appendChild(loader);
        }
        loader.style.display = 'flex';
    }

    hideLoading() {
        const loader = document.getElementById('loadingOverlay');
        if (loader) {
            loader.style.display = 'none';
        }
    }

    showNotification(message, type = 'info') {
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.innerHTML = `
            <span>${message}</span>
            <button onclick="this.parentElement.remove()">×</button>
        `;
        
        document.body.appendChild(notification);
        
        setTimeout(() => {
            if (notification.parentElement) {
                notification.remove();
            }
        }, 4000);
    }

    showSuccessMessage(message) {
        this.showNotification(message, 'success');
    }

    showErrorMessage(message) {
        this.showNotification(message, 'error');
    }

    setupGlobalHandlers() {
        // Close modal when clicking outside
        document.addEventListener('click', (e) => {
            const modal = document.getElementById('authModal');
            if (e.target === modal) {
                this.closeModal();
            }
        });

        // Close modal with ESC key
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.closeModal();
            }
        });
    }
}

// Global functions
function initGoogleAuth() {
    googleAuth.showAuthModal();
}

function handleGoogleAuth() {
    googleAuth.authenticate();
}

function closeModal() {
    googleAuth.closeModal();
}

function goToCalendar() {
    googleAuth.redirectToCalendar();
}

function goToHomePage() {
    googleAuth.redirectToHome();
}

function logout() {
    googleAuth.signOut();
}

// Initialize
const googleAuth = new GoogleCalendarAuth();