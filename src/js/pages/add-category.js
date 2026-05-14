// src/js/pages/add-category.js

import { addCategory } from '../api/firestore.js'; // Import the new function
import { auth } from '../firebase-config.js';
import { onAuthStateChanged } from 'firebase/auth';

// --- Global Variable for User ---
let currentUserId = null;

// --- DOM Elements ---
const categoryForm = document.getElementById('categoryForm');
const catNameInput = document.getElementById('catName');
const catTypeSelect = document.getElementById('catType');
const budgetLimitContainer = document.getElementById('budgetLimitContainer');
const budgetLimitInput = document.getElementById('budgetLimit');
const catNameError = document.getElementById('catNameError');
const catTypeError = document.getElementById('catTypeError');
const budgetLimitError = document.getElementById('budgetLimitError');

// --- Check Auth State ---
onAuthStateChanged(auth, (user) => {
    if (user) {
        currentUserId = user.uid;
    } else {
        console.log("User not signed in. Redirecting...");
        currentUserId = null;
        // window.location.href = '/login.html'; // Redirect if needed
    }
});


// --- Functions ---

// Function to toggle budget limit visibility and requirement
function toggleBudgetLimit() {
    const isExpense = catTypeSelect.value === 'expense';
    budgetLimitContainer.style.display = isExpense ? 'block' : 'none';
    
    if (isExpense) {
        budgetLimitInput.setAttribute('aria-required', 'true');
        budgetLimitInput.required = true;
    } else {
        budgetLimitInput.removeAttribute('aria-required');
        budgetLimitInput.required = false;
        budgetLimitInput.value = ''; // Clear value if hidden
        // Clear errors when hiding
        budgetLimitInput.classList.remove('invalid', 'valid');
        budgetLimitError.classList.remove('show');
    }
}

// Function to validate a single field
function validateField(field) {
    const errorElement = document.getElementById(field.id + 'Error');
    let isValid = true;
    let message = '';

    // Remove previous validation classes
    field.classList.remove('valid', 'invalid');
    field.setAttribute('aria-invalid', 'false');
    if (errorElement) errorElement.classList.remove('show');

    // Check required fields
    if (field.required && !field.value.trim()) {
        isValid = false;
        message = field.dataset.requiredError || `${field.labels[0].textContent} is required.`; // Get label text
    } 
    // Check category name regex
    else if (field === catNameInput) {
        // Regex: Allows letters, numbers, spaces, hyphens, underscores, ampersands. Min 2 chars.
        const nameRegex = /^[a-zA-Z0-9\s\-_&]{2,}$/; 
        if (!nameRegex.test(field.value.trim())) {
            isValid = false;
            message = "Name must be at least 2 characters and can include letters, numbers, spaces, -, _, &.";
            catNameError.textContent = message; // Update error message content
        } else {
            catNameError.textContent = "Category name is required."; // Reset to default if regex passes but was previously shown
        }
    }
    // Check budget limit validity (if expense)
    else if (field === budgetLimitInput && catTypeSelect.value === 'expense') {
        if (field.value === '' || parseFloat(field.value) < 0) {
            isValid = false;
            message = "Budget must be 0 or greater.";
            budgetLimitError.textContent = message;
        } else {
            budgetLimitError.textContent = "Budget limit is required for expense categories.";
        }
    }

    // Update field appearance and aria attributes
    if (!isValid) {
        field.classList.add('invalid');
        field.setAttribute('aria-invalid', 'true');
        if (errorElement) errorElement.classList.add('show');
    } else if (field.required || field.value.trim()) { // Mark as valid if required or has content
        field.classList.add('valid');
    }

    return isValid;
}

// Function to validate the entire form
function validateForm() {
    let isFormValid = true;
    // Validate required fields based on current state
    if (!validateField(catNameInput)) isFormValid = false;
    if (!validateField(catTypeSelect)) isFormValid = false;
    if (catTypeSelect.value === 'expense' && !validateField(budgetLimitInput)) isFormValid = false;
    
    return isFormValid;
}

// Function to clear all validation states
function clearValidationStates() {
    document.querySelectorAll('input, select').forEach(field => {
        field.classList.remove('valid', 'invalid');
        field.setAttribute('aria-invalid', 'false');
    });
    document.querySelectorAll('.error-message').forEach(error => {
        error.classList.remove('show');
    });
    // Reset error message content to default
    catNameError.textContent = "Category name is required.";
    catTypeError.textContent = "Please select a category type.";
    budgetLimitError.textContent = "Budget limit is required for expense categories.";
}

// --- Event Listeners ---

// Toggle budget field when type changes
catTypeSelect.addEventListener('change', toggleBudgetLimit);

// Real-time validation on input/change
catNameInput.addEventListener('input', () => validateField(catNameInput));
catTypeSelect.addEventListener('change', () => validateField(catTypeSelect));
budgetLimitInput.addEventListener('input', () => validateField(budgetLimitInput));

// Form submission handler
categoryForm.addEventListener('submit', async function(e) {
    e.preventDefault();

    if (!currentUserId) {
        alert("You must be logged in to add a category.");
        return;
    }

    if (validateForm()) {
        // Form is valid - Prepare data for Firebase
        const categoryData = {
            name: catNameInput.value.trim(),
            type: catTypeSelect.value,
        };
        // Add budget only if it's an expense
        if (categoryData.type === 'expense') {
            categoryData.budget = parseFloat(budgetLimitInput.value); 
        }

        // --- Call Firebase Function ---
        try {
            const docRef = await addCategory(currentUserId, categoryData);
            console.log("Category added with ID: ", docRef.id);
            alert(`✅ Category "${categoryData.name}" Added Successfully!`);

            // Reset the form
            this.reset();
            toggleBudgetLimit(); // Ensure budget field hides if type was reset
            clearValidationStates();
            catNameInput.focus(); // Focus first field

        } catch (error) {
            console.error('Error adding category:', error);
            alert(`❌ Failed to add category: ${error.message}`);
        }

    } else {
        // Form is invalid - focus on first error
        const firstInvalidField = document.querySelector('.invalid');
        if (firstInvalidField) {
            firstInvalidField.focus();
        }
        alert("Please correct the errors in the form.");
    }
});

// Form reset handler
categoryForm.addEventListener('reset', function() {
    // Needs a slight delay to run *after* the browser resets the fields
    setTimeout(() => {
        toggleBudgetLimit();
        clearValidationStates();
    }, 10);
});

// --- Initial Setup ---
document.addEventListener('DOMContentLoaded', () => {
    toggleBudgetLimit(); // Ensure correct initial state
    clearValidationStates(); // Clear any browser-persisted states
    catNameInput.focus(); // Set initial focus
});