import {auth} from '../firebase-config.js';
import {
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut,
} from 'firebase/auth';

/**
 * Signs up a new user with email and password.
 * @param {string} email - The user's email.
 * @param {string} password - The user's password.
 * @returns {Promise<UserCredential>}
 */

export const signUpWithEmail = (email,password) =>{
    return createUserWithEmailAndPassword(auth,email,password);
};

/**
 * Signs in an existing user with email and password.
 * @param {string} email - The user's email.
 * @param {string} password - The user's password.
 * @returns {Promise<UserCredential>}
 */

export const signInWithEmail = (email,password) =>{
    return signInWithEmailAndPassword(auth,email,password);
}

/**
 * Signs out the current user.
 * @returns {Promise<void>}
 */

export const logoutUser = ()=>{
    return signOut(auth);
}

