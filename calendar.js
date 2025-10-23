// calendar.js - Complete Calendar with Google API Integration

class CalendarApp {
    constructor() {
        this.currentDate = new Date();
        this.events = [];
        this.currentView = 'month';
        this.selectedDate = null;
        this.visibleCalendars = new Set(['primary']);
        this.googleCalendars = [];
        this.isGoogleSynced = false;
        
        console.log('🔄 CalendarApp constructor called');
        this.init();
    }

    init() {
        console.log('📅 Calendar App initializing...');
        this.loadEvents();
        this.setupEventListeners();
        this.renderCalendar();
        this.renderUpcomingEvents();
        this.updateAuthIndicator();
        console.log('✅ Calendar App initialized successfully');
    }

    setGoogleCalendars(calendars) {
        this.googleCalendars = calendars;
        this.isGoogleSynced = true;
        this.updateCalendarList();
        this.showNotification('✅ Google календари загружены', 'success');
    }

    // 📊 Data Management
    loadEvents() {
        console.log('🔄 Loading events...');
        const savedEvents = localStorage.getItem('calendarEvents');
        
        if (savedEvents) {
            try {
                this.events = JSON.parse(savedEvents).map(event => ({
                    ...event,
                    start: new Date(event.start),
                    end: new Date(event.end)
                }));
                console.log('✅ Loaded events from storage:', this.events.length);
            } catch (e) {
                console.error('❌ Error loading events:', e);
                this.createDemoEvents();
            }
        } else {
            console.log('📝 No saved events, creating demo data');
            this.createDemoEvents();
        }
    }

    createDemoEvents() {
        const today = new Date();
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);
        const nextWeek = new Date(today);
        nextWeek.setDate(nextWeek.getDate() + 7);
        
        this.events = [
            {
                id: 'demo_1',
                title: 'Встреча с командой',
                description: 'Еженедельный стендап команды разработки',
                start: new Date(today.getFullYear(), today.getMonth(), today.getDate(), 10, 0),
                end: new Date(today.getFullYear(), today.getMonth(), today.getDate(), 11, 0),
                calendar: 'primary',
                color: '#4285f4',
                location: 'Конференц-зал A',
                source: 'local'
            },
            {
                id: 'demo_2',
                title: 'Обед с клиентом',
                description: 'Обсуждение нового проекта',
                start: new Date(today.getFullYear(), today.getMonth(), today.getDate(), 13, 0),
                end: new Date(today.getFullYear(), today.getMonth(), today.getDate(), 14, 30),
                calendar: 'primary',
                color: '#34a853',
                location: 'Ресторан "Панорама"',
                source: 'local'
            },
            {
                id: 'demo_3',
                title: 'Тренировка в спортзале',
                description: 'Силовая тренировка',
                start: new Date(today.getFullYear(), today.getMonth(), today.getDate(), 19, 0),
                end: new Date(today.getFullYear(), today.getMonth(), today.getDate(), 20, 30),
                calendar: 'primary',
                color: '#ea4335',
                location: 'Фитнес-центр "Энергия"',
                source: 'local'
            }
        ];
        
        this.saveEvents();
        console.log('✅ Demo events created:', this.events.length);
    }

    saveEvents() {
        try {
            localStorage.setItem('calendarEvents', JSON.stringify(this.events));
            console.log('💾 Events saved to localStorage');
        } catch (e) {
            console.error('❌ Error saving events:', e);
        }
    }

    // 🔄 Google Calendar Integration
    async syncWithGoogle() {
        if (!this.isGoogleSynced || !googleAuth.isAuthenticated) {
            this.showNotification('🔐 Сначала войдите в Google аккаунт', 'error');
            return;
        }

        this.showLoading('Синхронизация с Google Calendar...');

        try {
            // Загрузка событий из Google Calendar
            const googleEvents = await this.loadGoogleEvents();
            
            // Объединение с локальными событиями
            this.mergeEvents(googleEvents);
            
            // Сохранение объединенных событий
            this.saveEvents();
            
            this.showNotification(`✅ Синхронизировано ${googleEvents.length} событий`, 'success');
            
        } catch (error) {
            console.error('❌ Sync error:', error);
            this.showNotification('❌ Ошибка синхронизации', 'error');
        } finally {
            this.hideLoading();
            this.renderCalendar();
            this.renderUpcomingEvents();
        }
    }

    async loadGoogleEvents() {
        if (!googleAuth.googleCalendars.length) return [];

        const events = [];
        const timeMin = new Date(this.currentDate.getFullYear(), this.currentDate.getMonth() - 1, 1).toISOString();
        const timeMax = new Date(this.currentDate.getFullYear(), this.currentDate.getMonth() + 2, 0).toISOString();

        for (const calendar of googleAuth.googleCalendars) {
            try {
                const response = await gapi.client.calendar.events.list({
                    calendarId: calendar.id,
                    timeMin: timeMin,
                    timeMax: timeMax,
                    showDeleted: false,
                    singleEvents: true,
                    maxResults: 250,
                    orderBy: 'startTime'
                });

                const calendarEvents = response.result.items.map(googleEvent => 
                    this.transformGoogleEvent(googleEvent, calendar)
                );
                
                events.push(...calendarEvents);
                
            } catch (error) {
                console.error(`Error loading events from calendar ${calendar.id}:`, error);
            }
        }

        return events;
    }

    transformGoogleEvent(googleEvent, calendar) {
        const startDate = googleEvent.start.dateTime ? 
            new Date(googleEvent.start.dateTime) : 
            new Date(googleEvent.start.date + 'T00:00:00');
        
        const endDate = googleEvent.end.dateTime ? 
            new Date(googleEvent.end.dateTime) : 
            new Date(googleEvent.end.date + 'T23:59:59');

        return {
            id: googleEvent.id,
            title: googleEvent.summary || 'Без названия',
            description: googleEvent.description || '',
            start: startDate,
            end: endDate,
            calendar: calendar.id,
            color: calendar.backgroundColor || '#4285f4',
            location: googleEvent.location || '',
            source: 'google',
            googleEvent: googleEvent,
            isAllDay: !googleEvent.start.dateTime
        };
    }

    mergeEvents(googleEvents) {
        // Сохраняем локальные события
        const localEvents = this.events.filter(event => event.source === 'local');
        
        // Объединяем с Google событиями
        this.events = [...localEvents, ...googleEvents];
        
        console.log(`🔄 Merged ${localEvents.length} local + ${googleEvents.length} Google events`);
    }

    async createGoogleEvent(eventData) {
        if (!this.isGoogleSynced) {
            return this.saveLocalEvent(eventData);
        }

        try {
            const googleEvent = {
                summary: eventData.title,
                description: eventData.description || '',
                start: {
                    dateTime: eventData.start.toISOString(),
                    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone
                },
                end: {
                    dateTime: eventData.end.toISOString(),
                    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone
                }
            };

            if (eventData.location) {
                googleEvent.location = eventData.location;
            }

            const response = await gapi.client.calendar.events.insert({
                calendarId: eventData.calendar || 'primary',
                resource: googleEvent
            });

            const createdEvent = response.result;
            eventData.id = createdEvent.id;
            eventData.source = 'google';
            
            this.showNotification('✅ Событие создано в Google Calendar!', 'success');
            return eventData;
            
        } catch (error) {
            console.error('❌ Error creating Google event:', error);
            this.showNotification('❌ Ошибка создания события в Google Calendar', 'error');
            return this.saveLocalEvent(eventData);
        }
    }

    async updateGoogleEvent(eventData) {
        if (!this.isGoogleSynced || eventData.source !== 'google') {
            return this.saveLocalEvent(eventData);
        }

        try {
            const googleEvent = {
                summary: eventData.title,
                description: eventData.description || '',
                start: {
                    dateTime: eventData.start.toISOString(),
                    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone
                },
                end: {
                    dateTime: eventData.end.toISOString(),
                    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone
                }
            };

            if (eventData.location) {
                googleEvent.location = eventData.location;
            }

            await gapi.client.calendar.events.update({
                calendarId: eventData.calendar || 'primary',
                eventId: eventData.id,
                resource: googleEvent
            });

            this.showNotification('✅ Событие обновлено в Google Calendar!', 'success');
            return eventData;
            
        } catch (error) {
            console.error('❌ Error updating Google event:', error);
            this.showNotification('❌ Ошибка обновления события', 'error');
            return this.saveLocalEvent(eventData);
        }
    }

    async deleteGoogleEvent(eventId) {
        const event = this.events.find(e => e.id === eventId);
        if (!event || event.source !== 'google') return;

        try {
            await gapi.client.calendar.events.delete({
                calendarId: event.calendar || 'primary',
                eventId: eventId
            });

            this.showNotification('✅ Событие удалено из Google Calendar!', 'success');
            
        } catch (error) {
            console.error('❌ Error deleting Google event:', error);
            this.showNotification('❌ Ошибка удаления события', 'error');
        }
    }

    saveLocalEvent(eventData) {
        eventData.source = 'local';
        return eventData;
    }

    // 🎯 Event Management
    handleSaveEvent() {
        console.log('💾 Saving event...');
        
        // Получаем данные формы
        const eventId = document.getElementById('eventId').value;
        const title = document.getElementById('eventTitle').value;
        const description = document.getElementById('eventDescription').value;
        const start = document.getElementById('eventStart').value;
        const end = document.getElementById('eventEnd').value;
        const calendar = document.getElementById('eventCalendar').value;
        const colorElement = document.querySelector('input[name="color"]:checked');
        
        console.log('📝 Form data:', { eventId, title, start, end, calendar });

        // Валидация
        if (!title || !title.trim()) {
            alert('Введите название события');
            return;
        }

        if (!start || !end) {
            alert('Заполните дату начала и окончания');
            return;
        }

        if (new Date(end) <= new Date(start)) {
            alert('Время окончания должно быть позже времени начала');
            return;
        }

        if (!colorElement) {
            alert('Выберите цвет события');
            return;
        }

        const color = colorElement.value;

        // Создаем объект события
        const eventData = {
            id: eventId || 'event_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9),
            title: title.trim(),
            description: description ? description.trim() : '',
            start: new Date(start),
            end: new Date(end),
            calendar: calendar,
            color: color,
            location: '',
            source: 'local'
        };

        console.log('📦 Event data to save:', eventData);

        // Сохраняем событие
        this.saveEvent(eventData);
    }

    async saveEvent(eventData) {
        let savedEvent;

        if (this.isGoogleSynced && googleAuth.isAuthenticated) {
            // Сохраняем в Google Calendar
            if (eventData.id && eventData.id.startsWith('event_')) {
                // Новое событие
                savedEvent = await this.createGoogleEvent(eventData);
            } else {
                // Обновление существующего
                savedEvent = await this.updateGoogleEvent(eventData);
            }
        } else {
            // Локальное сохранение
            savedEvent = this.saveLocalEvent(eventData);
        }

        // Обновляем локальный список
        const existingIndex = this.events.findIndex(e => e.id === savedEvent.id);
        if (existingIndex > -1) {
            this.events[existingIndex] = savedEvent;
            console.log('✅ Event updated');
        } else {
            this.events.push(savedEvent);
            console.log('✅ New event created');
        }

        // Сохраняем и обновляем UI
        this.saveEvents();
        this.renderCalendar();
        this.renderUpcomingEvents();
        this.closeEventModal();
        
        this.showNotification('✅ Событие сохранено!', 'success');
    }

    async deleteEvent() {
        const eventId = document.getElementById('eventId').value;
        if (!eventId) return;

        if (!confirm('Вы уверены, что хотите удалить это событие?')) return;

        const event = this.events.find(e => e.id === eventId);
        
        // Удаляем из Google Calendar если нужно
        if (event && event.source === 'google') {
            await this.deleteGoogleEvent(eventId);
        }

        // Удаляем из локального списка
        this.events = this.events.filter(e => e.id !== eventId);
        this.saveEvents();
        this.renderCalendar();
        this.renderUpcomingEvents();
        this.closeEventModal();
        
        this.showNotification('✅ Событие удалено!', 'success');
    }

    // 📅 Rendering Methods
    renderCalendar() {
        console.log('🎨 Rendering calendar...');
        this.updateHeader();
        
        if (this.currentView === 'month') {
            this.renderMonthView();
        } else if (this.currentView === 'week') {
            this.renderWeekView();
        } else {
            this.renderDayView();
        }
        console.log('✅ Calendar rendered');
    }

    updateHeader() {
        const currentPeriod = document.getElementById('currentPeriod');
        if (currentPeriod) {
            const monthNames = [
                'Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
                'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'
            ];
            currentPeriod.textContent = `${monthNames[this.currentDate.getMonth()]} ${this.currentDate.getFullYear()}`;
        }

        // Update view tabs
        document.querySelectorAll('.view-tab').forEach(tab => {
            tab.classList.remove('active');
        });
        document.querySelectorAll('.calendar-view').forEach(view => {
            view.classList.remove('active');
        });
        
        // Activate current view
        const activeView = document.getElementById(`${this.currentView}View`);
        if (activeView) {
            activeView.classList.add('active');
        }
    }

    renderMonthView() {
        const monthGrid = document.getElementById('monthGrid');
        if (!monthGrid) {
            console.error('❌ monthGrid element not found!');
            return;
        }

        const year = this.currentDate.getFullYear();
        const month = this.currentDate.getMonth();
        const firstDay = new Date(year, month, 1);
        const lastDay = new Date(year, month + 1, 0);
        
        // Start from Monday of the week containing the first day
        const startDate = new Date(firstDay);
        const startDay = firstDay.getDay();
        startDate.setDate(firstDay.getDate() - (startDay === 0 ? 6 : startDay - 1));
        
        // End on Sunday of the week containing the last day
        const endDate = new Date(lastDay);
        const endDay = lastDay.getDay();
        endDate.setDate(lastDay.getDate() + (endDay === 0 ? 0 : 7 - endDay));
        
        let html = '';
        let currentDate = new Date(startDate);
        const today = new Date();

        while (currentDate <= endDate) {
            const dateEvents = this.getEventsForDate(currentDate);
            const isCurrentMonth = currentDate.getMonth() === month;
            const isToday = currentDate.toDateString() === today.toDateString();
            
            const dayClasses = [
                'month-day',
                !isCurrentMonth && 'other-month',
                isToday && 'today'
            ].filter(Boolean).join(' ');

            html += `
                <div class="${dayClasses}" data-date="${currentDate.toISOString()}">
                    <div class="day-number">${currentDate.getDate()}</div>
                    <div class="day-events">
                        ${dateEvents.slice(0, 3).map(event => `
                            <div class="day-event" 
                                 style="background: ${event.color}"
                                 data-event-id="${event.id}"
                                 title="${event.title} (${this.formatTime(event.start)})">
                                ${event.title}
                            </div>
                        `).join('')}
                        ${dateEvents.length > 3 ? `
                            <div class="more-events">+${dateEvents.length - 3}</div>
                        ` : ''}
                    </div>
                </div>
            `;
            
            currentDate.setDate(currentDate.getDate() + 1);
        }
        
        monthGrid.innerHTML = html;
    }

    renderWeekView() {
        const weekContainer = document.getElementById('weekContainer');
        if (!weekContainer) return;

        weekContainer.innerHTML = `
            <div class="week-view-placeholder">
                <h3>Вид "Неделя"</h3>
                <p>Этот вид находится в разработке</p>
                <button class="btn-primary" onclick="calendarApp.switchView('month')">
                    Перейти к месячному виду
                </button>
            </div>
        `;
    }

    renderDayView() {
        const dayContainer = document.getElementById('dayContainer');
        if (!dayContainer) return;

        dayContainer.innerHTML = `
            <div class="day-view-placeholder">
                <h3>Вид "День"</h3>
                <p>Этот вид находится в разработке</p>
                <button class="btn-primary" onclick="calendarApp.switchView('month')">
                    Перейти к месячному виду
                </button>
            </div>
        `;
    }

    renderUpcomingEvents() {
        const upcomingList = document.getElementById('upcomingEvents');
        if (!upcomingList) return;

        const today = new Date();
        const nextWeek = new Date(today);
        nextWeek.setDate(nextWeek.getDate() + 7);
        
        const upcomingEvents = this.events
            .filter(event => event.start >= today && event.start <= nextWeek)
            .sort((a, b) => a.start - b.start)
            .slice(0, 5);

        let html = '';
        if (upcomingEvents.length === 0) {
            html = '<div class="no-events">Нет предстоящих событий</div>';
        } else {
            upcomingEvents.forEach(event => {
                const duration = Math.round((event.end - event.start) / (1000 * 60));
                const durationText = duration < 60 ? `${duration}м` : `${Math.round(duration / 60)}ч`;
                
                html += `
                    <div class="upcoming-item" onclick="calendarApp.showEventDetails('${event.id}')">
                        <div class="upcoming-time">
                            <span class="time">${this.formatTime(event.start)}</span>
                            <span class="duration">${durationText}</span>
                        </div>
                        <div class="upcoming-details">
                            <div class="upcoming-title">${event.title}</div>
                            <div class="upcoming-calendar" style="color: ${event.color}">
                                ${this.getCalendarName(event.calendar)}
                                ${event.source === 'google' ? ' (Google)' : ''}
                            </div>
                        </div>
                    </div>
                `;
            });
        }
        
        upcomingList.innerHTML = html;
    }

    updateCalendarList() {
        const calendarList = document.getElementById('calendarList');
        const eventCalendar = document.getElementById('eventCalendar');
        
        if (!calendarList || !eventCalendar) return;

        let calendarsHtml = '';
        let eventCalendarsHtml = '<option value="primary">Основной</option>';

        // Добавляем Google календари
        this.googleCalendars.forEach(calendar => {
            const isVisible = this.visibleCalendars.has(calendar.id);
            
            calendarsHtml += `
                <label class="calendar-item">
                    <input type="checkbox" ${isVisible ? 'checked' : ''} 
                           onchange="calendarApp.toggleCalendar('${calendar.id}', this.checked)">
                    <span class="checkmark"></span>
                    <span class="calendar-color" style="background: ${calendar.backgroundColor || '#4285f4'}"></span>
                    <span class="calendar-name">${calendar.summary}</span>
                    <span class="event-count">Google</span>
                </label>
            `;
            
            eventCalendarsHtml += `<option value="${calendar.id}">${calendar.summary} (Google)</option>`;
        });

        calendarList.innerHTML = calendarsHtml;
        eventCalendar.innerHTML = eventCalendarsHtml;
    }

    // 🎛️ UI Management
    showEventModal(event = null, date = null) {
        console.log('🔄 Opening event modal...', { event, date });
        
        const modal = document.getElementById('eventModal');
        if (!modal) {
            console.error('❌ Event modal element not found!');
            return;
        }
        
        // Reset form first
        const form = document.getElementById('eventForm');
        if (form) {
            form.reset();
        }
        
        if (event) {
            // Edit mode
            console.log('✏️ Editing event:', event.title);
            document.getElementById('eventId').value = event.id;
            document.getElementById('eventTitle').value = event.title;
            document.getElementById('eventDescription').value = event.description || '';
            document.getElementById('eventStart').value = this.formatDateTimeForInput(event.start);
            document.getElementById('eventEnd').value = this.formatDateTimeForInput(event.end);
            document.getElementById('eventCalendar').value = event.calendar;
            
            // Set color
            const colorInput = document.querySelector(`input[name="color"][value="${event.color}"]`);
            if (colorInput) {
                colorInput.checked = true;
            } else {
                // Fallback to first color
                const firstColor = document.querySelector('input[name="color"]');
                if (firstColor) firstColor.checked = true;
            }
            
            document.getElementById('modalTitle').textContent = 'Редактировать событие';
            document.getElementById('deleteEventBtn').style.display = 'block';
        } else {
            // Create mode
            console.log('➕ Creating new event');
            document.getElementById('eventId').value = '';
            document.getElementById('modalTitle').textContent = 'Новое событие';
            document.getElementById('deleteEventBtn').style.display = 'none';
            
            if (date) {
                const start = new Date(date);
                start.setHours(9, 0, 0, 0);
                const end = new Date(date);
                end.setHours(10, 0, 0, 0);
                
                document.getElementById('eventStart').value = this.formatDateTimeForInput(start);
                document.getElementById('eventEnd').value = this.formatDateTimeForInput(end);
            }
            
            // Set default color
            const defaultColor = document.querySelector('input[name="color"][value="#4285f4"]');
            if (defaultColor) defaultColor.checked = true;
        }
        
        modal.style.display = 'block';
        console.log('✅ Event modal opened');
    }

    showEventDetails(eventId) {
        console.log('🔍 Showing event details:', eventId);
        const event = this.events.find(e => e.id === eventId);
        if (!event) {
            console.error('❌ Event not found:', eventId);
            return;
        }

        const modal = document.getElementById('eventDetailsModal');
        if (!modal) {
            console.error('❌ Event details modal not found!');
            return;
        }

        modal.innerHTML = `
            <div class="modal-content event-modal">
                <div class="modal-header">
                    <h3>${event.title}</h3>
                    <button class="close-btn" onclick="calendarApp.closeEventDetails()">×</button>
                </div>
                <div class="event-details-content">
                    <div class="detail-row">
                        <span class="detail-label">📅 Когда:</span>
                        <span class="detail-value">
                            ${this.formatDateTime(event.start)} - ${this.formatDateTime(event.end)}
                        </span>
                    </div>
                    ${event.description ? `
                    <div class="detail-row">
                        <span class="detail-label">📝 Описание:</span>
                        <span class="detail-value">${event.description}</span>
                    </div>
                    ` : ''}
                    ${event.location ? `
                    <div class="detail-row">
                        <span class="detail-label">📍 Место:</span>
                        <span class="detail-value">${event.location}</span>
                    </div>
                    ` : ''}
                    <div class="detail-row">
                        <span class="detail-label">🎨 Календарь:</span>
                        <span class="detail-value" style="color: ${event.color}">
                            ${this.getCalendarName(event.calendar)}
                            ${event.source === 'google' ? ' (Google)' : ' (Локальный)'}
                        </span>
                    </div>
                </div>
                <div class="event-actions">
                    <button class="btn-primary" onclick="calendarApp.editEvent('${event.id}')">
                        Редактировать
                    </button>
                    <button class="btn-secondary" onclick="calendarApp.closeEventDetails()">
                        Закрыть
                    </button>
                </div>
            </div>
        `;
        modal.style.display = 'block';
        console.log('✅ Event details shown');
    }

    editEvent(eventId) {
        console.log('✏️ Editing event:', eventId);
        const event = this.events.find(e => e.id === eventId);
        if (event) {
            this.closeEventDetails();
            this.showEventModal(event);
        }
    }

    closeEventModal() {
        const modal = document.getElementById('eventModal');
        if (modal) {
            modal.style.display = 'none';
            console.log('✅ Event modal closed');
        }
    }

    closeEventDetails() {
        const modal = document.getElementById('eventDetailsModal');
        if (modal) {
            modal.style.display = 'none';
            console.log('✅ Event details closed');
        }
    }

    // 🔄 Navigation
    switchView(view) {
        console.log('🔄 Switching view to:', view);
        this.currentView = view;
        this.renderCalendar();
    }

    previousPeriod() {
        console.log('⏮️ Previous period');
        this.currentDate.setMonth(this.currentDate.getMonth() - 1);
        this.renderCalendar();
    }

    nextPeriod() {
        console.log('⏭️ Next period');
        this.currentDate.setMonth(this.currentDate.getMonth() + 1);
        this.renderCalendar();
    }

    goToToday() {
        console.log('📅 Going to today');
        this.currentDate = new Date();
        this.renderCalendar();
    }

    // 🔍 Search
    searchToggle() {
        const searchContainer = document.getElementById('searchContainer');
        if (searchContainer.style.display === 'none') {
            searchContainer.style.display = 'block';
        } else {
            searchContainer.style.display = 'none';
        }
    }

    searchEvents(query) {
        if (!query.trim()) {
            this.renderUpcomingEvents();
            return;
        }

        const results = this.events.filter(event =>
            event.title.toLowerCase().includes(query.toLowerCase()) ||
            (event.description && event.description.toLowerCase().includes(query.toLowerCase()))
        );

        this.displaySearchResults(results);
    }

    displaySearchResults(results) {
        const upcomingList = document.getElementById('upcomingEvents');
        if (!upcomingList) return;

        if (results.length === 0) {
            upcomingList.innerHTML = '<div class="no-events">События не найдены</div>';
            return;
        }

        let html = '';
        results.slice(0, 5).forEach(event => {
            html += `
                <div class="upcoming-item" onclick="calendarApp.showEventDetails('${event.id}')">
                    <div class="upcoming-time">
                        <span class="time">${this.formatTime(event.start)}</span>
                    </div>
                    <div class="upcoming-details">
                        <div class="upcoming-title">${event.title}</div>
                        <div class="upcoming-calendar" style="color: ${event.color}">
                            ${this.getCalendarName(event.calendar)}
                        </div>
                    </div>
                </div>
            `;
        });
        
        upcomingList.innerHTML = html;
    }

    // ⚙️ Utilities
    getEventsForDate(date) {
        return this.events.filter(event => {
            if (!this.visibleCalendars.has(event.calendar)) {
                return false;
            }
            
            const eventDate = new Date(event.start);
            return eventDate.toDateString() === date.toDateString();
        });
    }

    toggleCalendar(calendarId, isVisible) {
        console.log('🎨 Toggling calendar:', calendarId, isVisible);
        if (isVisible) {
            this.visibleCalendars.add(calendarId);
        } else {
            this.visibleCalendars.delete(calendarId);
        }
        this.renderCalendar();
        this.renderUpcomingEvents();
    }

    getCalendarName(calendarId) {
        if (calendarId === 'primary') return 'Основной';
        
        const googleCalendar = this.googleCalendars.find(cal => cal.id === calendarId);
        return googleCalendar ? googleCalendar.summary : calendarId;
    }

    setupEventListeners() {
        console.log('🔧 Setting up event listeners...');
        
        // Делегирование событий для month grid
        const monthGrid = document.getElementById('monthGrid');
        if (monthGrid) {
            monthGrid.addEventListener('click', (e) => {
                console.log('📍 Month grid clicked:', e.target);
                
                const dayElement = e.target.closest('.month-day');
                if (dayElement) {
                    console.log('📅 Day clicked:', dayElement.dataset.date);
                    const date = new Date(dayElement.dataset.date);
                    this.showEventModal(null, date);
                }
                
                const eventElement = e.target.closest('.day-event');
                if (eventElement) {
                    const eventId = eventElement.dataset.eventId;
                    console.log('🎯 Event clicked:', eventId);
                    this.showEventDetails(eventId);
                }
            });
        } else {
            console.error('❌ monthGrid element not found!');
        }

        // Закрытие модальных окон при клике на фон
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('modal')) {
                this.closeEventModal();
                this.closeEventDetails();
            }
        });

        // Закрытие по ESC
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.closeEventModal();
                this.closeEventDetails();
            }
        });

        console.log('✅ Event listeners setup complete');
    }

    updateAuthIndicator() {
        const demoIndicator = document.getElementById('demoIndicator');
        if (demoIndicator) {
            if (googleAuth.isAuthenticated) {
                if (this.isGoogleSynced) {
                    demoIndicator.innerHTML = '🔐 Google Синхронизирован';
                    demoIndicator.style.background = '#ecfdf5';
                    demoIndicator.style.color = '#065f46';
                    demoIndicator.style.borderColor = '#a7f3d0';
                } else {
                    demoIndicator.innerHTML = '🔐 Авторизован';
                    demoIndicator.style.background = '#eff6ff';
                    demoIndicator.style.color = '#1e40af';
                    demoIndicator.style.borderColor = '#dbeafe';
                }
            } else {
                demoIndicator.innerHTML = '🚀 Демо-режим';
                demoIndicator.style.background = '#fffbeb';
                demoIndicator.style.color = '#d97706';
                demoIndicator.style.borderColor = '#fed7aa';
            }
        }
    }

    // 📅 Date Formatting
    formatTime(date) {
        return date.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
    }

    formatDateTime(date) {
        return `${date.toLocaleDateString('ru-RU')} в ${this.formatTime(date)}`;
    }

    formatDateTimeForInput(date) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        const hours = String(date.getHours()).padStart(2, '0');
        const minutes = String(date.getMinutes()).padStart(2, '0');
        
        return `${year}-${month}-${day}T${hours}:${minutes}`;
    }

    // 🔔 Notifications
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
}

// Initialize calendar when page loads
console.log('🚀 Starting calendar app...');
const calendarApp = new CalendarApp();