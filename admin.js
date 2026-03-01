import { auth, db } from './firebase-config.js';
import { 
    collection, 
    addDoc, 
    updateDoc, 
    deleteDoc, 
    doc, 
    getDocs, 
    query,
    where 
} from "https://www.gstatic.com/firebasejs/9.6.1/firebase-firestore.js";
import Auth from './auth.js';
import Logger from '../lib/logger.js';

const logger = new Logger('Admin');

class AdminPanel {
    constructor() {
        this.currentUser = null;
        this.isAdmin = false;
        this.init();
    }

    async init() {
        logger.info('Initializing Admin Panel');
        
        // Check if user is admin
        await this.checkAdminStatus();
        
        if (this.isAdmin) {
            this.setupEventListeners();
            await this.loadDashboardData();
        } else {
            this.showAccessDenied();
        }
    }

    async checkAdminStatus() {
        this.currentUser = await Auth.getCurrentUser();
        
        if (this.currentUser) {
            const userRole = await Auth.getUserRole(this.currentUser.uid);
            this.isAdmin = userRole === 'admin';
            
            if (this.isAdmin) {
                logger.info(`Admin logged in: ${this.currentUser.email}`);
            }
        }
    }

    setupEventListeners() {
        // Sports Category Management
        const addSportForm = document.getElementById('addSportForm');
        if (addSportForm) {
            addSportForm.addEventListener('submit', this.handleAddSport.bind(this));
        }

        // City Management
        const addCityForm = document.getElementById('addCityForm');
        if (addCityForm) {
            addCityForm.addEventListener('submit', this.handleAddCity.bind(this));
        }

        // Area Management
        const addAreaForm = document.getElementById('addAreaForm');
        if (addAreaForm) {
            addAreaForm.addEventListener('submit', this.handleAddArea.bind(this));
        }

        // Logout button
        const logoutBtn = document.getElementById('logoutBtn');
        if (logoutBtn) {
            logoutBtn.addEventListener('click', this.handleLogout.bind(this));
        }
    }

    async loadDashboardData() {
        try {
            logger.debug('Loading admin dashboard data');
            
            await Promise.all([
                this.loadSportsCategories(),
                this.loadCities(),
                this.loadAreas(),
                this.loadUsers(),
                this.loadEvents()
            ]);
            
            logger.info('Admin dashboard data loaded successfully');
        } catch (error) {
            logger.error('Error loading admin dashboard data', error);
        }
    }

    async loadSportsCategories() {
        try {
            const querySnapshot = await getDocs(collection(db, 'sportsCategories'));
            const sports = [];
            querySnapshot.forEach((doc) => {
                sports.push({
                    id: doc.id,
                    ...doc.data()
                });
            });
            
            this.displaySportsCategories(sports);
            logger.debug(`Loaded ${sports.length} sports categories for admin`);
        } catch (error) {
            logger.error('Error loading sports categories for admin', error);
        }
    }

    async loadCities() {
        try {
            const querySnapshot = await getDocs(collection(db, 'cities'));
            const cities = [];
            querySnapshot.forEach((doc) => {
                cities.push({
                    id: doc.id,
                    ...doc.data()
                });
            });
            
            this.displayCities(cities);
            this.populateCitySelect(cities);
            logger.debug(`Loaded ${cities.length} cities for admin`);
        } catch (error) {
            logger.error('Error loading cities for admin', error);
        }
    }

    async loadAreas() {
        try {
            const querySnapshot = await getDocs(collection(db, 'areas'));
            const areas = [];
            querySnapshot.forEach((doc) => {
                areas.push({
                    id: doc.id,
                    ...doc.data()
                });
            });
            
            this.displayAreas(areas);
            logger.debug(`Loaded ${areas.length} areas for admin`);
        } catch (error) {
            logger.error('Error loading areas for admin', error);
        }
    }

    async loadUsers() {
        try {
            const querySnapshot = await getDocs(collection(db, 'users'));
            const users = [];
            querySnapshot.forEach((doc) => {
                users.push({
                    id: doc.id,
                    ...doc.data()
                });
            });
            
            this.displayUsers(users);
            logger.debug(`Loaded ${users.length} users for admin`);
        } catch (error) {
            logger.error('Error loading users for admin', error);
        }
    }

    async loadEvents() {
        try {
            const querySnapshot = await getDocs(collection(db, 'events'));
            const events = [];
            querySnapshot.forEach((doc) => {
                events.push({
                    id: doc.id,
                    ...doc.data()
                });
            });
            
            this.displayEvents(events);
            logger.debug(`Loaded ${events.length} events for admin`);
        } catch (error) {
            logger.error('Error loading events for admin', error);
        }
    }

    async handleAddSport(event) {
        event.preventDefault();
        
        const sportName = document.getElementById('sportName').value;
        const sportDescription = document.getElementById('sportDescription').value;
        const sportIcon = document.getElementById('sportIcon').value;
        
        try {
            logger.debug('Adding new sport category');
            
            const sportData = {
                name: sportName,
                description: sportDescription,
                icon: sportIcon,
                createdAt: new Date().toISOString(),
                createdBy: this.currentUser.uid
            };
            
            const docRef = await addDoc(collection(db, 'sportsCategories'), sportData);
            
            logger.logUserAction(this.currentUser.uid, 'ADD_SPORT', { sportId: docRef.id });
            
            this.showAlert('success', 'Sport category added successfully!');
            document.getElementById('addSportForm').reset();
            
            // Reload sports categories
            this.loadSportsCategories();
        } catch (error) {
            logger.error('Error adding sport category', error);
            this.showAlert('error', 'Failed to add sport category. Please try again.');
        }
    }

    async handleAddCity(event) {
        event.preventDefault();
        
        const cityName = document.getElementById('cityName').value;
        const cityState = document.getElementById('cityState').value;
        const cityCountry = document.getElementById('cityCountry').value;
        
        try {
            logger.debug('Adding new city');
            
            const cityData = {
                name: cityName,
                state: cityState,
                country: cityCountry,
                createdAt: new Date().toISOString(),
                createdBy: this.currentUser.uid
            };
            
            const docRef = await addDoc(collection(db, 'cities'), cityData);
            
            logger.logUserAction(this.currentUser.uid, 'ADD_CITY', { cityId: docRef.id });
            
            this.showAlert('success', 'City added successfully!');
            document.getElementById('addCityForm').reset();
            
            // Reload cities
            this.loadCities();
        } catch (error) {
            logger.error('Error adding city', error);
            this.showAlert('error', 'Failed to add city. Please try