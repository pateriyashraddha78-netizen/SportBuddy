import { auth, db } from './firebase-config.js';
import { 
    createUserWithEmailAndPassword, 
    signInWithEmailAndPassword,
    signOut,
    onAuthStateChanged 
} from "https://www.gstatic.com/firebasejs/9.6.1/firebase-auth.js";
import { doc, setDoc, getDoc } from "https://www.gstatic.com/firebasejs/9.6.1/firebase-firestore.js";
import Logger from '../lib/logger.js';

const logger = new Logger('Auth');

class Authentication {
    constructor() {
        this.currentUser = null;
        this.initAuthListener();
    }

    initAuthListener() {
        onAuthStateChanged(auth, (user) => {
            if (user) {
                this.currentUser = user;
                logger.info(`User logged in: ${user.email}`);
                this.updateUIForLoggedInUser();
            } else {
                this.currentUser = null;
                logger.info('User logged out');
                this.updateUIForLoggedOutUser();
            }
        });
    }

    async register(email, password, userData) {
        try {
            logger.debug(`Attempting to register user: ${email}`);
            
            const userCredential = await createUserWithEmailAndPassword(auth, email, password);
            const user = userCredential.user;

            // Save additional user data to Firestore
            await setDoc(doc(db, 'users', user.uid), {
                email: user.email,
                ...userData,
                createdAt: new Date().toISOString(),
                role: 'user'
            });

            logger.logUserAction(user.uid, 'REGISTER', { email });
            
            return {
                success: true,
                message: 'Registration successful!'
            };
        } catch (error) {
            logger.error('Registration failed', error);
            return {
                success: false,
                message: this.getErrorMessage(error.code)
            };
        }
    }

    async login(email, password) {
        try {
            logger.debug(`Attempting to login user: ${email}`);
            
            const userCredential = await signInWithEmailAndPassword(auth, email, password);
            const user = userCredential.user;

            logger.logUserAction(user.uid, 'LOGIN', { email });
            
            return {
                success: true,
                message: 'Login successful!'
            };
        } catch (error) {
            logger.error('Login failed', error);
            return {
                success: false,
                message: this.getErrorMessage(error.code)
            };
        }
    }

    async logout() {
        try {
            if (this.currentUser) {
                logger.logUserAction(this.currentUser.uid, 'LOGOUT', {});
            }
            
            await signOut(auth);
            
            return {
                success: true,
                message: 'Logout successful!'
            };
        } catch (error) {
            logger.error('Logout failed', error);
            return {
                success: false,
                message: this.getErrorMessage(error.code)
            };
        }
    }

    async getCurrentUser() {
        return this.currentUser;
    }

    async getUserRole(userId) {
        try {
            const userDoc = await getDoc(doc(db, 'users', userId));
            if (userDoc.exists()) {
                return userDoc.data().role;
            }
            return null;
        } catch (error) {
            logger.error('Error getting user role', error);
            return null;
        }
    }

    getErrorMessage(errorCode) {
        const errorMessages = {
            'auth/email-already-in-use': 'This email is already registered.',
            'auth/invalid-email': 'Please enter a valid email address.',
            'auth/operation-not-allowed': 'Operation not allowed.',
            'auth/weak-password': 'Password should be at least 6 characters.',
            'auth/user-disabled': 'This account has been disabled.',
            'auth/user-not-found': 'No account found with this email.',
            'auth/wrong-password': 'Incorrect password.'
        };
        
        return errorMessages[errorCode] || 'An error occurred. Please try again.';
    }

    updateUIForLoggedInUser() {
        // Update UI elements for logged in user
        const loginBtn = document.getElementById('loginBtn');
        const registerBtn = document.getElementById('registerBtn');
        const logoutBtn = document.getElementById('logoutBtn');
        const userMenu = document.getElementById('userMenu');

        if (loginBtn) loginBtn.style.display = 'none';
        if (registerBtn) registerBtn.style.display = 'none';
        if (logoutBtn) logoutBtn.style.display = 'block';
        if (userMenu) userMenu.style.display = 'block';
    }

    updateUIForLoggedOutUser() {
        // Update UI elements for logged out user
        const loginBtn = document.getElementById('loginBtn');
        const registerBtn = document.getElementById('registerBtn');
        const logoutBtn = document.getElementById('logoutBtn');
        const userMenu = document.getElementById('userMenu');

        if (loginBtn) loginBtn.style.display = 'block';
        if (registerBtn) registerBtn.style.display = 'block';
        if (logoutBtn) logoutBtn.style.display = 'none';
        if (userMenu) userMenu.style.display = 'none';
    }
}

export default new Authentication();
