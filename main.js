// main.js - Функциональность для главной страницы

class MainPageApp {
    constructor() {
        this.init();
    }

    init() {
        console.log('🚀 Главная страница инициализирована');
        this.updatePreviewCalendar();
        this.setupEventListeners();
        this.animateStats();
    }

    updatePreviewCalendar() {
        const now = new Date();
        const monthNames = [
            'Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
            'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'
        ];
        
        // Обновляем месяц в превью
        const monthElement = document.getElementById('currentPreviewMonth');
        if (monthElement) {
            monthElement.textContent = `${monthNames[now.getMonth()]} ${now.getFullYear()}`;
        }

        // Обновляем сетку календаря
        this.renderPreviewCalendar(now);
    }

    renderPreviewCalendar(date) {
        const grid = document.querySelector('.calendar-grid-preview');
        if (!grid) return;

        const year = date.getFullYear();
        const month = date.getMonth();
        const firstDay = new Date(year, month, 1);
        const lastDay = new Date(year, month + 1, 0);
        
        let currentDate = new Date(firstDay);
        currentDate.setDate(currentDate.getDate() - firstDay.getDay() + 1);
        
        let html = '';
        const today = new Date();
        
        for (let i = 0; i < 42; i++) { // 6 недель
            const isCurrentMonth = currentDate.getMonth() === month;
            const isToday = currentDate.toDateString() === today.toDateString();
            
            html += `
                <div class="day ${!isCurrentMonth ? 'empty' : ''} ${isToday ? 'today' : ''}">
                    ${isCurrentMonth ? currentDate.getDate() : ''}
                </div>
            `;
            
            currentDate.setDate(currentDate.getDate() + 1);
        }
        
        grid.innerHTML = html;
    }

    setupEventListeners() {
        // Обработка формы обратной связи
        const contactForm = document.getElementById('contactForm');
        if (contactForm) {
            contactForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.handleContactForm(e);
            });
        }

        // Анимации при скролле
        this.setupScrollAnimations();
    }

    handleContactForm(e) {
        const formData = new FormData(e.target);
        const name = formData.get('name') || 'Пользователь';
        
        // В реальном приложении здесь был бы AJAX запрос
        this.showNotification(`Спасибо, ${name}! Ваше сообщение отправлено.`, 'success');
        e.target.reset();
    }

    setupScrollAnimations() {
        const observerOptions = {
            threshold: 0.1,
            rootMargin: '0px 0px -50px 0px'
        };

        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('animate-in');
                }
            });
        }, observerOptions);

        // Наблюдаем за карточками features
        document.querySelectorAll('.feature-card').forEach(card => {
            observer.observe(card);
        });
    }

    animateStats() {
        const stats = [
            { element: 'userCount', target: 15000, duration: 2000 },
            { element: 'eventCount', target: 1200000, duration: 2500 }
        ];

        stats.forEach(stat => {
            const element = document.getElementById(stat.element);
            if (!element) return;

            this.animateNumber(element, 0, stat.target, stat.duration);
        });
    }

    animateNumber(element, start, end, duration) {
        let startTimestamp = null;
        const step = (timestamp) => {
            if (!startTimestamp) startTimestamp = timestamp;
            const progress = Math.min((timestamp - startTimestamp) / duration, 1);
            
            const value = Math.floor(progress * (end - start) + start);
            element.textContent = this.formatNumber(value) + '+';
            
            if (progress < 1) {
                window.requestAnimationFrame(step);
            }
        };
        
        window.requestAnimationFrame(step);
    }

    formatNumber(num) {
        if (num >= 1000000) {
            return (num / 1000000).toFixed(1) + 'M';
        }
        if (num >= 1000) {
            return (num / 1000).toFixed(1) + 'K';
        }
        return num.toString();
    }

    showNotification(message, type = 'info') {
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.textContent = message;
        
        document.body.appendChild(notification);
        
        setTimeout(() => {
            if (notification.parentElement) {
                notification.remove();
            }
        }, 4000);
    }
}

// Глобальные функции
function goToCalendar() {
    if (typeof googleAuth !== 'undefined' && googleAuth.isAuthenticated) {
        window.location.href = 'calendar.html';
    } else {
        googleAuth.showAuthModal();
    }
}

// Инициализация при загрузке
document.addEventListener('DOMContentLoaded', function() {
    // Плавная прокрутка для навигации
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

    // Инициализация главного приложения
    window.mainApp = new MainPageApp();
});

// Service Worker для PWA (опционально)
if ('serviceWorker' in navigator) {
    window.addEventListener('load', function() {
        navigator.serviceWorker.register('/sw.js')
            .then(function(registration) {
                console.log('ServiceWorker зарегистрирован: ', registration);
            })
            .catch(function(error) {
                console.log('Ошибка регистрации ServiceWorker: ', error);
            });
    });
}