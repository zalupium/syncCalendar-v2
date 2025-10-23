// account.js - Account Settings Functionality

class AccountSettings {
    constructor() {
        this.currentTab = 'profile';
        this.init();
    }

    init() {
        console.log('⚙️ Account Settings initializing...');
        this.loadUserData();
        this.setupEventListeners();
        this.setupTabNavigation();
        this.updateUI();
        console.log('✅ Account Settings initialized');
    }

    loadUserData() {
        // Load user data from auth system
        if (typeof googleAuth !== 'undefined' && googleAuth.isAuthenticated) {
            this.updateUserInfo();
        }
    }

    updateUserInfo() {
        const user = googleAuth.currentUser;
        if (!user) return;

        // Update header avatar
        const headerAvatar = document.getElementById('headerUserAvatar');
        if (headerAvatar) {
            headerAvatar.textContent = user.avatar || '👤';
        }

        // Update account page user info
        const accountAvatar = document.getElementById('accountUserAvatar');
        const accountName = document.getElementById('accountUserName');
        const accountEmail = document.getElementById('accountUserEmail');
        const accountBadge = document.getElementById('accountBadge');

        if (accountAvatar) {
            accountAvatar.textContent = user.avatar || '👤';
        }
        if (accountName) {
            accountName.textContent = user.name || 'Демо-режим';
        }
        if (accountEmail) {
            accountEmail.textContent = user.email || 'demo@example.com';
        }
        if (accountBadge) {
            if (googleAuth.isAuthenticated && window.calendarApp && window.calendarApp.isGoogleSynced) {
                accountBadge.innerHTML = '<span class="badge-connected">🔐 Google Синхронизирован</span>';
            } else if (googleAuth.isAuthenticated) {
                accountBadge.innerHTML = '<span class="badge-authenticated">🔐 Авторизован</span>';
            } else {
                accountBadge.innerHTML = '<span class="badge-demo">🚀 Демо-режим</span>';
            }
        }
    }

    setupEventListeners() {
        // Tab navigation
        document.querySelectorAll('.nav-item').forEach(item => {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                const tab = item.getAttribute('data-tab');
                this.switchTab(tab);
            });
        });

        // Form submissions
        this.setupFormHandlers();

        // Password strength indicator
        const newPasswordInput = document.getElementById('newPassword');
        if (newPasswordInput) {
            newPasswordInput.addEventListener('input', this.updatePasswordStrength.bind(this));
        }
    }

    setupTabNavigation() {
        // Show first tab by default
        this.switchTab('profile');
    }

    switchTab(tabName) {
        console.log('🔄 Switching to tab:', tabName);

        // Update active nav item
        document.querySelectorAll('.nav-item').forEach(item => {
            item.classList.remove('active');
        });
        document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');

        // Update active content tab
        document.querySelectorAll('.content-tab').forEach(tab => {
            tab.classList.remove('active');
        });
        document.getElementById(`${tabName}-tab`).classList.add('active');

        this.currentTab = tabName;

        // Tab-specific initialization
        switch(tabName) {
            case 'calendar-sync':
                this.initCalendarSyncTab();
                break;
            case 'security':
                this.initSecurityTab();
                break;
        }
    }

    initCalendarSyncTab() {
        this.updateGoogleSyncStatus();
        this.loadGoogleCalendars();
    }

    initSecurityTab() {
        this.updateSecurityStatus();
    }

    updateGoogleSyncStatus() {
        const syncStatus = document.getElementById('googleSyncStatus');
        if (!syncStatus) return;

        if (googleAuth.isAuthenticated && window.calendarApp && window.calendarApp.isGoogleSynced) {
            syncStatus.innerHTML = `
                <div class="status-indicator connected">
                    <div class="status-dot"></div>
                    <span>Подключен и синхронизирован</span>
                </div>
                <p class="status-description">
                    Google Calendar успешно подключен. События синхронизируются автоматически.
                </p>
            `;
        } else if (googleAuth.isAuthenticated) {
            syncStatus.innerHTML = `
                <div class="status-indicator connecting">
                    <div class="status-dot"></div>
                    <span>Авторизован, но не синхронизирован</span>
                </div>
                <p class="status-description">
                    Вы авторизованы, но синхронизация с Google Calendar не настроена.
                </p>
            `;
        } else {
            syncStatus.innerHTML = `
                <div class="status-indicator disconnected">
                    <div class="status-dot"></div>
                    <span>Не подключен</span>
                </div>
                <p class="status-description">
                    Подключите ваш Google Calendar для автоматической синхронизации событий
                </p>
            `;
        }
    }

    loadGoogleCalendars() {
        const calendarSelection = document.getElementById('calendarSelection');
        if (!calendarSelection) return;

        if (window.calendarApp && window.calendarApp.googleCalendars.length > 0) {
            let calendarsHtml = '';
            
            window.calendarApp.googleCalendars.forEach(calendar => {
                const isVisible = window.calendarApp.visibleCalendars.has(calendar.id);
                
                calendarsHtml += `
                    <div class="calendar-option">
                        <label class="checkbox-label">
                            <input type="checkbox" ${isVisible ? 'checked' : ''} 
                                   onchange="accountSettings.toggleGoogleCalendar('${calendar.id}', this.checked)">
                            <span class="checkmark"></span>
                            <span class="calendar-color" style="background: ${calendar.backgroundColor || '#4285f4'}"></span>
                            <span class="calendar-name">${calendar.summary}</span>
                            <span class="calendar-source">Google</span>
                        </label>
                    </div>
                `;
            });

            calendarSelection.innerHTML = calendarsHtml;
            
            // Hide "no calendars" message
            const noCalendars = document.getElementById('noGoogleCalendars');
            if (noCalendars) noCalendars.style.display = 'none';
        }
    }

    toggleGoogleCalendar(calendarId, isVisible) {
        if (window.calendarApp) {
            window.calendarApp.toggleCalendar(calendarId, isVisible);
        }
    }

    updateSecurityStatus() {
        // Update 2FA status
        const securityStatus = document.querySelector('.security-status');
        if (securityStatus) {
            // For demo purposes, always show as disabled
            securityStatus.innerHTML = `
                <div class="status-indicator disabled">
                    <div class="status-dot"></div>
                    <span>Отключена</span>
                </div>
                <p class="status-description">
                    Добавьте дополнительный уровень безопасности к вашему аккаунту
                </p>
            `;
        }
    }

    setupFormHandlers() {
        // Profile form
        const profileForm = document.querySelector('#profile-tab .setting-actions .btn-primary');
        if (profileForm) {
            profileForm.addEventListener('click', this.saveProfileSettings.bind(this));
        }

        // Password form
        const passwordForm = document.querySelector('#security-tab .setting-actions .btn-primary');
        if (passwordForm) {
            passwordForm.addEventListener('click', this.changePassword.bind(this));
        }
    }

    saveProfileSettings() {
        const userName = document.getElementById('userName').value;
        const userPhone = document.getElementById('userPhone').value;
        const timezone = document.getElementById('timezone').value;

        // Simulate saving
        this.showNotification('✅ Настройки профиля сохранены', 'success');
        
        // Update user info if changed
        if (userName && googleAuth.currentUser) {
            googleAuth.currentUser.name = userName;
            this.updateUserInfo();
        }
    }

    changePassword() {
        const currentPassword = document.getElementById('currentPassword').value;
        const newPassword = document.getElementById('newPassword').value;
        const confirmPassword = document.getElementById('confirmPassword').value;

        if (!currentPassword || !newPassword || !confirmPassword) {
            this.showNotification('❌ Заполните все поля', 'error');
            return;
        }

        if (newPassword !== confirmPassword) {
            this.showNotification('❌ Пароли не совпадают', 'error');
            return;
        }

        if (newPassword.length < 8) {
            this.showNotification('❌ Пароль должен содержать минимум 8 символов', 'error');
            return;
        }

        // Simulate password change
        this.showNotification('✅ Пароль успешно изменен', 'success');
        
        // Clear form
        document.getElementById('currentPassword').value = '';
        document.getElementById('newPassword').value = '';
        document.getElementById('confirmPassword').value = '';
        this.updatePasswordStrength();
    }

    updatePasswordStrength() {
        const password = document.getElementById('newPassword').value;
        const strengthBar = document.querySelector('.strength-fill');
        const strengthText = document.querySelector('.strength-text');
        const saveButton = document.querySelector('#security-tab .setting-actions .btn-primary');

        if (!password) {
            strengthBar.style.width = '0%';
            strengthBar.style.background = '#e5e7eb';
            strengthText.textContent = 'Введите пароль';
            saveButton.disabled = true;
            return;
        }

        let strength = 0;
        let feedback = '';

        // Length check
        if (password.length >= 8) strength += 25;
        if (password.length >= 12) strength += 25;

        // Complexity checks
        if (/[A-Z]/.test(password)) strength += 25;
        if (/[0-9]/.test(password)) strength += 15;
        if (/[^A-Za-z0-9]/.test(password)) strength += 10;

        // Update UI
        strengthBar.style.width = strength + '%';

        if (strength < 50) {
            strengthBar.style.background = '#ef4444';
            feedback = 'Слабый пароль';
        } else if (strength < 75) {
            strengthBar.style.background = '#f59e0b';
            feedback = 'Средний пароль';
        } else {
            strengthBar.style.background = '#10b981';
            feedback = 'Сильный пароль';
        }

        strengthText.textContent = feedback;
        saveButton.disabled = strength < 50;
    }

    updateUI() {
        this.updateUserInfo();
        this.updateGoogleSyncStatus();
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
}

// Initialize when page loads
document.addEventListener('DOMContentLoaded', function() {
    console.log('⚙️ Starting account settings...');
    window.accountSettings = new AccountSettings();
});