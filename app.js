import { auth, db } from './firebase-config.js';
import { 
    collection, 
    addDoc, 
    updateDoc, 
    deleteDoc, 
    doc, 
    getDocs, 
    query, 
    where,
    orderBy 
} from "https://www.gstatic.com/firebasejs/9.6.1/firebase-firestore.js";
import Auth from './auth.js';
import Logger from '../lib/logger.js';

const logger = new Logger('SportsBuddy');

class SportsBuddyApp {
    constructor() {
        this.currentUser = null;
        this.events = [];
        this.cities = [];
        this.areas = [];
        this.sportsCategories = [];
        // default lists for India (used when Firestore has no data or for quick local testing)
        // include an associated FontAwesome icon class for each sport
        this.defaultSports = [
            { name: 'Cricket', icon: 'fas fa-cricket' },
            { name: 'Football', icon: 'fas fa-futbol' },
            { name: 'Hockey', icon: 'fas fa-hockey-puck' },
            { name: 'Badminton', icon: 'fas fa-badminton' },
            { name: 'Kabaddi', icon: 'fas fa-ticket-alt' },
            { name: 'Tennis', icon: 'fas fa-table-tennis' },
            { name: 'Basketball', icon: 'fas fa-basketball-ball' },
            { name: 'Volleyball', icon: 'fas fa-volleyball-ball' },
            { name: 'Table Tennis', icon: 'fas fa-table-tennis' },
            { name: 'Swimming', icon: 'fas fa-swimmer' }
        ];
        this.defaultCities = [
            'Mumbai', 'Delhi', 'Bengaluru', 'Chennai', 'Kolkata',
            'Hyderabad', 'Pune', 'Ahmedabad', 'Surat', 'Jaipur',
            'Lucknow', 'Kanpur', 'Nagpur', 'Indore', 'Thane',
            'Bhopal', 'Visakhapatnam', 'Agra', 'Nashik', 'Patna'
        ];
        this.init();
    }

    async init() {
        logger.info('Initializing Sports Buddy Application');
        
        // Check authentication state
        this.currentUser = await Auth.getCurrentUser();
        
        // Initialize components
        this.setupEventListeners();
        await this.loadInitialData();
        
        logger.info('Application initialized successfully');
    }

    setupEventListeners() {
        // Login form
        const loginForm = document.getElementById('loginForm');
        if (loginForm) {
            loginForm.addEventListener('submit', this.handleLogin.bind(this));
        }

        // Register form
        const registerForm = document.getElementById('registerForm');
        if (registerForm) {
            registerForm.addEventListener('submit', this.handleRegister.bind(this));
        }

        // Logout button
        const logoutBtn = document.getElementById('logoutBtn');
        if (logoutBtn) {
            logoutBtn.addEventListener('click', this.handleLogout.bind(this));
        }

        // Add event form
        const addEventForm = document.getElementById('addEventForm');
        if (addEventForm) {
            addEventForm.addEventListener('submit', this.handleAddEvent.bind(this));
        }

        // Search form
        const searchForm = document.getElementById('searchForm');
        if (searchForm) {
            searchForm.addEventListener('submit', this.handleSearch.bind(this));
        }
    }

    async loadInitialData() {
        try {
            logger.debug('Loading initial data');
            
            // Load sports categories
            await this.loadSportsCategories();
            
            // Load cities
            await this.loadCities();
            
            // Load events
            await this.loadEvents();
            
            logger.info('Initial data loaded successfully');
        } catch (error) {
            logger.error('Error loading initial data', error);
        }
    }

    async loadSportsCategories() {
        try {
            const querySnapshot = await getDocs(collection(db, 'sportsCategories'));
            this.sportsCategories = [];
            querySnapshot.forEach((doc) => {
                this.sportsCategories.push({
                    id: doc.id,
                    ...doc.data()
                });
            });
            
            this.populateSportsCategories();
            logger.debug(`Loaded ${this.sportsCategories.length} sports categories`);
        } catch (error) {
            logger.error('Error loading sports categories', error);
        }
    }

    async loadCities() {
        try {
            const querySnapshot = await getDocs(collection(db, 'cities'));
            this.cities = [];
            querySnapshot.forEach((doc) => {
                this.cities.push({
                    id: doc.id,
                    ...doc.data()
                });
            });
            
            this.populateCities();
            logger.debug(`Loaded ${this.cities.length} cities`);
        } catch (error) {
            logger.error('Error loading cities', error);
        }
    }

    async loadEvents(filters = {}) {
        try {
            let eventsQuery = collection(db, 'events');
            let constraints = [];
            
            if (filters.sport) {
                constraints.push(where('sportId', '==', filters.sport));
            }
            
            if (filters.city) {
                constraints.push(where('cityId', '==', filters.city));
            }
            
            if (filters.date) {
                constraints.push(where('date', '>=', filters.date));
            }
            
            constraints.push(orderBy('date', 'asc'));
            
            const q = query(eventsQuery, ...constraints);
            const querySnapshot = await getDocs(q);
            
            this.events = [];
            querySnapshot.forEach((doc) => {
                this.events.push({
                    id: doc.id,
                    ...doc.data()
                });
            });
            
            this.displayEvents();
            logger.debug(`Loaded ${this.events.length} events`);
        } catch (error) {
            logger.error('Error loading events', error);
        }
    }

    async handleLogin(event) {
        event.preventDefault();
        
        const email = document.getElementById('loginEmail').value;
        const password = document.getElementById('loginPassword').value;
        
        logger.debug('Login form submitted');
        
        const result = await Auth.login(email, password);
        
        if (result.success) {
            this.showAlert('success', result.message);
            document.getElementById('loginModal').style.display = 'none';
            this.loadEvents();
        } else {
            this.showAlert('error', result.message);
        }
    }

    async handleRegister(event) {
        event.preventDefault();
        
        const email = document.getElementById('registerEmail').value;
        const password = document.getElementById('registerPassword').value;
        const name = document.getElementById('registerName').value;
        const skillLevel = document.getElementById('registerSkillLevel').value;
        const preferredSports = document.getElementById('registerSports').value;
        
        logger.debug('Register form submitted');
        
        const userData = {
            name,
            skillLevel,
            preferredSports: preferredSports.split(',').map(s => s.trim()),
            createdAt: new Date().toISOString()
        };
        
        const result = await Auth.register(email, password, userData);
        
        if (result.success) {
            this.showAlert('success', result.message);
            document.getElementById('registerModal').style.display = 'none';
        } else {
            this.showAlert('error', result.message);
        }
    }

    async handleLogout() {
        logger.debug('Logout requested');
        
        const result = await Auth.logout();
        
        if (result.success) {
            this.showAlert('success', result.message);
            this.events = [];
            this.displayEvents();
        } else {
            this.showAlert('error', result.message);
        }
    }

    async handleAddEvent(event) {
        event.preventDefault();
        
        if (!this.currentUser) {
            this.showAlert('error', 'Please login to add an event');
            return;
        }
        
        const eventData = {
            title: document.getElementById('eventTitle').value,
            sportId: document.getElementById('eventSport').value,
            cityId: document.getElementById('eventCity').value,
            areaId: document.getElementById('eventArea').value,
            location: document.getElementById('eventLocation').value,
            date: document.getElementById('eventDate').value,
            time: document.getElementById('eventTime').value,
            skillLevel: document.getElementById('eventSkillLevel').value,
            maxParticipants: parseInt(document.getElementById('eventMaxParticipants').value),
            description: document.getElementById('eventDescription').value,
            createdBy: this.currentUser.uid,
            createdAt: new Date().toISOString(),
            participants: [this.currentUser.uid]
        };
        
        try {
            logger.debug('Adding new event');
            
            const docRef = await addDoc(collection(db, 'events'), eventData);
            logger.logUserAction(this.currentUser.uid, 'ADD_EVENT', { eventId: docRef.id });
            
            this.showAlert('success', 'Event added successfully!');
            document.getElementById('addEventModal').style.display = 'none';
            document.getElementById('addEventForm').reset();
            
            // Reload events
            this.loadEvents();
        } catch (error) {
            logger.error('Error adding event', error);
            this.showAlert('error', 'Failed to add event. Please try again.');
        }
    }

    async handleSearch(event) {
        event.preventDefault();
        
        const filters = {
            sport: document.getElementById('searchSport').value,
            city: document.getElementById('searchCity').value,
            date: document.getElementById('searchDate').value
        };
        
        logger.debug('Searching events with filters', filters);
        await this.loadEvents(filters);
    }

    displayEvents() {
        const eventsContainer = document.getElementById('eventsContainer');
        if (!eventsContainer) return;
        
        if (this.events.length === 0) {
            eventsContainer.innerHTML = '<p class="no-events">No events found. Be the first to create one!</p>';
            return;
        }
        
        let html = '';
        this.events.forEach(event => {
            const sport = this.sportsCategories.find(s => s.id === event.sportId);
            const city = this.cities.find(c => c.id === event.cityId);
            const iconClass = this.getSportIconClass(sport ? sport.name : '');
            
            html += `
                <div class="event-card">
                    <div class="event-details">
                        <h3 class="event-title">${event.title}</h3>
                        <div class="event-info">
                            <i class="${iconClass}"></i>
                            <span>${sport ? sport.name : 'Unknown Sport'}</span>
                        </div>
                        <div class="event-info">
                            <i class="fas fa-map-marker-alt"></i>
                            <span>${event.location}, ${city ? city.name : 'Unknown City'}</span>
                        </div>
                        <div class="event-info">
                            <i class="fas fa-calendar"></i>
                            <span>${new Date(event.date).toLocaleDateString()} at ${event.time}</span>
                        </div>
                        <div class="event-info">
                            <i class="fas fa-users"></i>
                            <span>${event.participants.length}/${event.maxParticipants} participants</span>
                        </div>
                        <div class="event-info">
                            <i class="fas fa-signal"></i>
                            <span>Skill Level: ${event.skillLevel}</span>
                        </div>
                        <p class="event-description">${event.description}</p>
                        
                        <div class="event-actions">
                            ${this.currentUser && event.createdBy === this.currentUser.uid ? `
                                <button class="btn btn-secondary" onclick="app.editEvent('${event.id}')">
                                    <i class="fas fa-edit"></i> Edit
                                </button>
                                <button class="btn btn-danger" onclick="app.deleteEvent('${event.id}')">
                                    <i class="fas fa-trash"></i> Delete
                                </button>
                            ` : ''}
                            ${this.currentUser && !event.participants.includes(this.currentUser.uid) && event.participants.length < event.maxParticipants ? `
                                <button class="btn btn-primary" onclick="app.joinEvent('${event.id}')">
                                    <i class="fas fa-plus"></i> Join
                                </button>
                            ` : ''}
                        </div>
                    </div>
                </div>
            `;
        });
        
        eventsContainer.innerHTML = html;
        logger.debug('Events displayed on page');
    }

    populateSportsCategories() {
        // if no categories loaded from Firestore, fall back to default list
        if (this.sportsCategories.length === 0 && this.defaultSports.length) {
            this.sportsCategories = this.defaultSports.map((s, idx) => ({
                id: `sport-${idx}`,
                name: s.name,
                icon: s.icon
            }));
        }

        const sportSelects = document.querySelectorAll('.sport-select');
        sportSelects.forEach(select => {
            let options = '<option value="">Select Sport</option>';
            this.sportsCategories.forEach(sport => {
                options += `<option value="${sport.id}">${sport.name}</option>`;
            });
            select.innerHTML = options;
        });
    }

    populateCities() {
        // fallback to defaults if Firestore returned no cities
        if (this.cities.length === 0 && this.defaultCities.length) {
            this.cities = this.defaultCities.map((name, idx) => ({
                id: `city-${idx}`,
                name
            }));
        }

        const citySelects = document.querySelectorAll('.city-select');
        citySelects.forEach(select => {
            let options = '<option value="">Select City</option>';
            this.cities.forEach(city => {
                options += `<option value="${city.id}">${city.name}</option>`;
            });
            select.innerHTML = options;
        });
    }

    async joinEvent(eventId) {
        if (!this.currentUser) {
            this.showAlert('error', 'Please login to join events');
            return;
        }
        
        try {
            const event = this.events.find(e => e.id === eventId);
            if (!event) return;
            
            if (event.participants.includes(this.currentUser.uid)) {
                this.showAlert('warning', 'You are already participating in this event');
                return;
            }
            
            if (event.participants.length >= event.maxParticipants) {
                this.showAlert('warning', 'This event is already full');
                return;
            }
            
            const updatedParticipants = [...event.participants, this.currentUser.uid];
            await updateDoc(doc(db, 'events', eventId), {
                participants: updatedParticipants
            });
            
            logger.logUserAction(this.currentUser.uid, 'JOIN_EVENT', { eventId });
            this.showAlert('success', 'You have joined the event!');
            
            // Reload events
            this.loadEvents();
        } catch (error) {
            logger.error('Error joining event', error);
            this.showAlert('error', 'Failed to join event. Please try again.');
        }
    }

    async editEvent(eventId) {
        // Implementation for editing event
        logger.debug(`Editing event: ${eventId}`);
        // Show modal with event data pre-filled
    }

    async deleteEvent(eventId) {
        if (!confirm('Are you sure you want to delete this event?')) return;
        
        try {
            await deleteDoc(doc(db, 'events', eventId));
            
            logger.logUserAction(this.currentUser.uid, 'DELETE_EVENT', { eventId });
            this.showAlert('success', 'Event deleted successfully!');
            
            // Reload events
            this.loadEvents();
        } catch (error) {
            logger.error('Error deleting event', error);
            this.showAlert('error', 'Failed to delete event. Please try again.');
        }
    }

    /* dynamic addition helpers */
    promptAddSport() {
        const name = prompt('Enter new sport name:');
        if (name && name.trim()) {
            this.addSport(name.trim());
        }
    }

    async addSport(name) {
        try {
            // save to Firestore so other users can see it too
            const docRef = await addDoc(collection(db, 'sportsCategories'), { name });
            const newSport = { id: docRef.id, name, icon: 'fas fa-futbol' };
            this.sportsCategories.push(newSport);
            this.populateSportsCategories();
            logger.info(`Added new sport: ${name}`);
        } catch (err) {
            logger.error('Failed to add sport', err);
            // fallback to local only
            const id = `sport-${this.sportsCategories.length}`;
            this.sportsCategories.push({ id, name, icon: 'fas fa-futbol' });
            this.populateSportsCategories();
            this.showAlert('warning', 'Sport added locally (could not save to server)');
        }
    }

    promptAddCity() {
        const name = prompt('Enter new city name:');
        if (name && name.trim()) {
            this.addCity(name.trim());
        }
    }

    async addCity(name) {
        try {
            const docRef = await addDoc(collection(db, 'cities'), { name });
            const newCity = { id: docRef.id, name };
            this.cities.push(newCity);
            this.populateCities();
            logger.info(`Added new city: ${name}`);
        } catch (err) {
            logger.error('Failed to add city', err);
            const id = `city-${this.cities.length}`;
            this.cities.push({ id, name });
            this.populateCities();
            this.showAlert('warning', 'City added locally (could not save to server)');
        }
    }

    showAlert(type, message) {
        const alertContainer = document.getElementById('alertContainer');
        if (!alertContainer) return;
        
        const alert = document.createElement('div');
        alert.className = `alert alert-${type}`;
        alert.textContent = message;
        
        alertContainer.appendChild(alert);
        
        setTimeout(() => {
            alert.remove();
        }, 5000);
        
        logger.debug(`Alert shown: ${type} - ${message}`);
    }

    getSportIconClass(name) {
        if (!name) return 'fas fa-question';
        const lower = name.toLowerCase();
        const mapping = {
            cricket: 'fas fa-cricket',
            football: 'fas fa-futbol',
            hockey: 'fas fa-hockey-puck',
            badminton: 'fas fa-badminton',
            kabaddi: 'fas fa-ticket-alt',
            tennis: 'fas fa-table-tennis',
            basketball: 'fas fa-basketball-ball',
            volleyball: 'fas fa-volleyball-ball',
            'table tennis': 'fas fa-table-tennis',
            swimming: 'fas fa-swimmer'
        };
        return mapping[lower] || 'fas fa-futbol';
    }
}

// Initialize the application
const app = new SportsBuddyApp();
window.app = app; // Make app globally accessible for onclick handlers