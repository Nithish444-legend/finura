import { auth } from '../firebase-config.js';
import { onAuthStateChanged } from 'firebase/auth';
import { 
    getUserProfile, 
    getUserStats, 
    updateUserProfileName 
} from '../api/firestore.js';

// Helper function to format currency
const formatAsCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    }).format(amount);
};

// Helper function to format "Member Since" date
const formatMemberSince = (timestamp) => {
    if (!timestamp || !timestamp.toDate) {
        return "Member since recently";
    }
    const date = timestamp.toDate();
    return `Member since ${date.toLocaleString('default', { month: 'long' })} ${date.getFullYear()}`;
};


// Main function to run when user state is known
onAuthStateChanged(auth, async (user) => {
    if (user) {
        // User is signed in
        const userId = user.uid;

        // Fetch profile and stats in parallel
        try {
            const [profile, stats] = await Promise.all([
                getUserProfile(userId),
                getUserStats(userId)
            ]);

            // === Populate Profile Card ===
            if (profile) {
                document.getElementById('profile-avatar-img').src = profile.avatarUrl || 'https://robohash.org/default';
                document.getElementById('profile-name').textContent = profile.name;
                document.getElementById('profile-email').textContent = profile.email;
                document.getElementById('member-since').textContent = formatMemberSince(profile.createdAt);
                
                // Populate form fields
                document.getElementById('full-name').value = profile.name;
                document.getElementById('email').value = profile.email;
            }

            // === Populate Stats List ===
            if (stats) {
                document.getElementById('stat-transactions').textContent = stats.totalTransactions;
                document.getElementById('stat-income').textContent = formatAsCurrency(stats.totalIncome);
                document.getElementById('stat-expenses').textContent = formatAsCurrency(stats.totalExpenses);
            }

        } catch (error) {
            console.error("Error loading profile data:", error);
            alert("Could not load profile data.");
        }

    } else {
        // User is signed out
        console.log("User is not signed in. Redirecting to login...");
        // window.location.href = '/login.html'; // Optional redirect
    }
});


// --- Event Listeners ---

// 1. Handle Profile Name Update
const personalInfoForm = document.getElementById('personal-info-form');
personalInfoForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const newName = document.getElementById('full-name').value.trim();
    const user = auth.currentUser;

    // --- Regex for name validation ---
    // Allows letters, spaces, hyphens, apostrophes. Minimum 2 characters.
    const nameRegex = /^[a-zA-Z\s'-]{2,}$/;

    // --- Updated Validation ---
    if (!newName) {
        alert("Name cannot be empty.");
        return;
    }

    if (!nameRegex.test(newName)) { // Check against the regex
        alert("Please enter a valid name (at least 2 characters, letters, spaces, hyphens, apostrophes allowed).");
        return;
    }
    // --- End of Update ---


    if (user) {
        try {
            await updateUserProfileName(user.uid, newName);
            // Update the name on the page instantly
            document.getElementById('profile-name').textContent = newName;
            alert("Profile updated successfully!");
        } catch (error) {
            console.error("Error updating profile:", error);
            alert("Failed to update profile. Please try again.");
        }
    }
});

// 2. Handle "Coming Soon" alerts
document.getElementById('upload-avatar-btn').addEventListener('click', () => {
    alert("Avatar upload feature is coming soon!");
});

document.getElementById('email-notifications-toggle').addEventListener('change', (e) => {
    e.preventDefault();
    e.target.checked = !e.target.checked; // Revert the change
    alert("Preference settings are coming soon!");
});

document.getElementById('budget-alerts-toggle').addEventListener('change', (e) => {
    e.preventDefault();
    e.target.checked = !e.target.checked;
    alert("Preference settings are coming soon!");
});

document.getElementById('monthly-reports-toggle').addEventListener('change', (e) => {
    e.preventDefault();
    e.target.checked = !e.target.checked;
    alert("Preference settings are coming soon!");
});