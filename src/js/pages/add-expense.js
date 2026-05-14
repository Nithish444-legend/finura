// src/js/pages/add-expense.js

import { addExpense, getUserExpenseCategories } from '../api/firestore.js'; // Import functions
import { auth } from '../firebase-config.js';
import { onAuthStateChanged } from 'firebase/auth';

// --- Global State ---
let currentUserId = null;

// --- DOM Elements ---
const form = document.getElementById('expenseForm');
const amountInput = document.getElementById('amount');
const descriptionInput = document.getElementById('description'); // <-- ADDED
const categorySelect = document.getElementById('category');
const dateInput = document.getElementById('date');
const notesInput = document.getElementById('notes');
const submitBtn = document.getElementById('submitBtn');

// Error elements
const amountError = document.getElementById('amount-error');
const descriptionError = document.getElementById('description-error'); // <-- ADDED
const categoryError = document.getElementById('category-error');
const dateError = document.getElementById('date-error');

// --- Initial Setup ---
const today = new Date().toISOString().split('T')[0];
dateInput.setAttribute('max', today);
dateInput.value = today; // Default date to today

// --- Fetch and Populate Categories ---
async function populateCategories(userId) {
    try {
        const categories = await getUserExpenseCategories(userId);
        categorySelect.innerHTML = '<option value="">Select category</option>'; // Clear loading/old options
        if (categories.length === 0) {
            categorySelect.innerHTML += '<option value="" disabled>No expense categories found</option>';
        } else {
            categories.forEach(cat => {
                const option = document.createElement('option');
                option.value = cat;
                option.textContent = cat;
                categorySelect.appendChild(option);
            });
        }
    } catch (error) {
        console.error("Failed to load categories:", error);
        categorySelect.innerHTML = '<option value="" disabled>Error loading categories</option>';
    }
}

// --- Auth State Change ---
onAuthStateChanged(auth, (user) => {
    if (user) {
        currentUserId = user.uid;
        populateCategories(currentUserId); // Load categories when user is logged in
    } else {
        console.log("User not signed in.");
        currentUserId = null;
        categorySelect.innerHTML = '<option value="" disabled>Please log in</option>'; // Update dropdown
        // window.location.href = '/login.html';
    }
});


// --- Validation Functions ---

function validateField(field, errorElement) {
    let isValid = true;
    let message = '';
    const value = field.value.trim();

    // Clear previous state
    field.setAttribute('aria-invalid', 'false');
    errorElement.textContent = '';
    errorElement.style.display = 'none';

    // Check required
    if (field.required && value === '') {
        isValid = false;
        message = `${field.labels[0].textContent.replace(' *', '')} is required.`;
    }
    // Specific validations
    else if (field === amountInput) {
        const amountRegex = /^\d+(\.\d{1,2})?$/;
        const numValue = parseFloat(value);
        if (!amountRegex.test(value) || isNaN(numValue) || numValue <= 0) {
            isValid = false;
            message = 'Please enter a valid positive amount (e.g., 100 or 100.50).';
        } else if (numValue > 999999.99) {
            isValid = false;
            message = 'Amount cannot exceed ₹999,999.99.';
        }
    }
    else if (field === descriptionInput) {
        if (value.length < 2) {
            isValid = false;
            message = 'Description must be at least 2 characters.';
        } else if (value.length > 100) {
            isValid = false;
            message = 'Description cannot exceed 100 characters.';
        }
    }
    else if (field === dateInput) {
        const selectedDate = new Date(value + "T00:00:00"); // Add time part
        const todayDate = new Date(today + "T00:00:00");
        const tenYearsAgo = new Date();
        tenYearsAgo.setFullYear(tenYearsAgo.getFullYear() - 10);
        tenYearsAgo.setHours(0, 0, 0, 0); // Set time to start of day

        if (isNaN(selectedDate.getTime())) {
            isValid = false;
            message = 'Please enter a valid date.';
        } else if (selectedDate > todayDate) {
            isValid = false;
            message = 'Date cannot be in the future.';
        } else if (selectedDate < tenYearsAgo) {
            isValid = false;
            message = 'Date cannot be more than 10 years ago.';
        }
    }

    // Update field and error display
    if (!isValid) {
        field.setAttribute('aria-invalid', 'true');
        errorElement.textContent = message;
        errorElement.style.display = 'block';
    }

    return isValid;
}

// Function to validate the entire form and toggle submit button
function validateForm() {
    const isAmountValid = validateField(amountInput, amountError);
    const isDescriptionValid = validateField(descriptionInput, descriptionError); // <-- ADDED
    const isCategoryValid = validateField(categorySelect, categoryError);
    const isDateValid = validateField(dateInput, dateError);

    const isFormValid = isAmountValid && isDescriptionValid && isCategoryValid && isDateValid; // <-- ADDED
    submitBtn.disabled = !isFormValid;
    submitBtn.setAttribute('aria-disabled', String(!isFormValid));
    return isFormValid;
}

// --- Event Listeners ---

// Real-time validation
amountInput.addEventListener('input', () => validateForm());
descriptionInput.addEventListener('input', () => validateForm()); // <-- ADDED
categorySelect.addEventListener('change', () => validateForm());
dateInput.addEventListener('change', () => validateForm());

// Format amount on blur
amountInput.addEventListener('blur', () => {
    const value = amountInput.value.trim();
    if (value !== '' && !isNaN(parseFloat(value)) && parseFloat(value) > 0) {
        amountInput.value = parseFloat(value).toFixed(2);
    }
    validateForm(); // Re-validate after formatting
});


// Form submission handler
form.addEventListener('submit', async function (e) {
    e.preventDefault();

    if (!currentUserId) {
        alert("Authentication error. Please log in again.");
        return;
    }

    if (validateForm()) {
        const formData = {
            amount: parseFloat(amountInput.value), // Send as number
            description: descriptionInput.value.trim(), // <-- ADDED
            category: categorySelect.value,
            date: dateInput.value, // Send as YYYY-MM-DD string
            notes: notesInput.value.trim()
        };

        submitBtn.disabled = true; // Prevent double submission
        submitBtn.textContent = 'Adding...';

        try {
            const docRef = await addExpense(currentUserId, formData);
            console.log("Expense added with ID: ", docRef.id);
            alert(`✅ Expense "${formData.description}" added successfully!`);
            form.reset(); // Reset form on success

        } catch (error) {
            console.error('Error adding expense:', error);
            alert(`❌ Failed to add expense: ${error.message}`);
        } finally {
            // Re-enable button regardless of success/failure
            submitBtn.textContent = 'Add Expense';
            validateForm(); // Re-run validation which will disable button if reset cleared required fields
        }

    } else {
        // Find first invalid field and focus it
        const firstInvalid = form.querySelector('[aria-invalid="true"]');
        if (firstInvalid) {
            firstInvalid.focus();
        }
        alert("Please correct the errors in the form.");
    }
});

// Form reset handler
form.addEventListener('reset', () => {
    // Needs a slight delay to clear errors *after* fields reset
    setTimeout(() => {
        // Reset date to today
        dateInput.value = today;
        // Clear errors and re-validate (will disable submit button)
        amountError.textContent = ''; amountError.style.display = 'none'; amountInput.setAttribute('aria-invalid', 'false');
        descriptionError.textContent = ''; descriptionError.style.display = 'none'; descriptionInput.setAttribute('aria-invalid', 'false'); // <-- ADDED
        categoryError.textContent = ''; categoryError.style.display = 'none'; categorySelect.setAttribute('aria-invalid', 'false');
        dateError.textContent = ''; dateError.style.display = 'none'; dateInput.setAttribute('aria-invalid', 'false');
        validateForm();
    }, 0);
});
