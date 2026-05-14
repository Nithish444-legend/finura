// src/js/pages/add-income.js

import { addIncome, getUserIncomeCategories } from '../api/firestore.js'; // Import functions
import { auth } from '../firebase-config.js';
import { onAuthStateChanged } from 'firebase/auth';

// --- Global State ---
let currentUserId = null;

// --- DOM Elements ---
const form = document.getElementById('incomeForm');
const amountInput = document.getElementById('amount');
const descriptionInput = document.getElementById('description'); // <-- Need this in HTML too
const categorySelect = document.getElementById('category');
const dateInput = document.getElementById('date');
const notesInput = document.getElementById('notes');
const submitBtn = document.getElementById('submitBtn');

// Error elements
const amountError = document.getElementById('amount-error');
const descriptionError = document.getElementById('description-error'); 
const categoryError = document.getElementById('category-error');
const dateError = document.getElementById('date-error');

// --- Initial Setup ---
const today = new Date().toISOString().split('T')[0];
dateInput.setAttribute('max', today);
dateInput.value = today; 

// --- Fetch and Populate Categories ---
async function populateCategories(userId) {
    try {
        // --- Fetch ONLY 'income' categories ---
        const categories = await getUserIncomeCategories(userId, 'income');
        categorySelect.innerHTML = '<option value="">Select category</option>'; // Clear
        if (categories.length === 0) {
            categorySelect.innerHTML += '<option value="" disabled>No income categories found</option>';
        } else {
            categories.forEach(cat => {
                const option = document.createElement('option');
                option.value = cat;
                option.textContent = cat;
                categorySelect.appendChild(option);
            });
        }
    } catch (error) {
        console.error("Failed to load income categories:", error);
        categorySelect.innerHTML = '<option value="" disabled>Error loading categories</option>';
    }
}

// --- Auth State Change ---
onAuthStateChanged(auth, (user) => {
    if (user) {
        currentUserId = user.uid;
        populateCategories(currentUserId);
    } else {
        console.log("User not signed in.");
        currentUserId = null;
        categorySelect.innerHTML = '<option value="" disabled>Please log in</option>';
        window.location.href = '/login';
    }
});




function validateField(field, errorElement) {
    let isValid = true;
    let message = '';
    const value = field.value.trim();

    // Clear previous state
    field.setAttribute('aria-invalid', 'false');
    errorElement.textContent = '';
    // Use CSS to hide/show error element for better structure
    errorElement.style.display = 'none';
    field.classList.remove('error'); // Use a class for border styling

    // Check required
    if (field.required && value === '') {
        isValid = false;
        // Use label text for error message
        message = `${field.labels[0].textContent.replace(' *', '').replace('(Optional)', '').trim()} is required.`;
    }
    // Specific validations
    else if (field === amountInput) {
        // Simple positive number check, allows decimals
        const numValue = parseFloat(value);
        if (isNaN(numValue) || numValue <= 0) {
            isValid = false;
            message = 'Please enter a valid positive amount (e.g., 1000 or 1000.50).';
        } else if (numValue > 9999999.99) { // Increased limit for income
            isValid = false;
            message = 'Amount cannot exceed ₹9,999,999.99.';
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
        const selectedDate = new Date(value + "T00:00:00");
        const todayDate = new Date(today + "T00:00:00");
        const tenYearsAgo = new Date();
        tenYearsAgo.setFullYear(tenYearsAgo.getFullYear() - 10);
        tenYearsAgo.setHours(0, 0, 0, 0);

        if (isNaN(selectedDate.getTime())) {
            isValid = false; message = 'Please enter a valid date.';
        } else if (selectedDate > todayDate) {
            isValid = false; message = 'Date cannot be in the future.';
        } else if (selectedDate < tenYearsAgo) {
            isValid = false; message = 'Date cannot be more than 10 years ago.';
        }
    }

    // Update field and error display
    if (!isValid) {
        field.setAttribute('aria-invalid', 'true');
        errorElement.textContent = message;
        errorElement.style.display = 'block';
        field.classList.add('error'); // Add error class
    }

    return isValid;
}

// Function to validate the entire form and toggle submit button
function validateForm() {
    const isAmountValid = validateField(amountInput, amountError);
    const isDescriptionValid = validateField(descriptionInput, descriptionError);
    const isCategoryValid = validateField(categorySelect, categoryError);
    const isDateValid = validateField(dateInput, dateError);

    const isFormValid = isAmountValid && isDescriptionValid && isCategoryValid && isDateValid;
    submitBtn.disabled = !isFormValid;
    submitBtn.setAttribute('aria-disabled', String(!isFormValid));
    // Toggle active class for styling based on validity
    submitBtn.classList.toggle('active', isFormValid);
    return isFormValid;
}

// --- Event Listeners ---

// Real-time validation
amountInput.addEventListener('input', () => validateForm());
descriptionInput.addEventListener('input', () => validateForm());
categorySelect.addEventListener('change', () => validateForm());
dateInput.addEventListener('change', () => validateForm());

// Format amount on blur (optional: could just validate)
amountInput.addEventListener('blur', () => {
    // Only format if valid, otherwise let the error show
    if (validateField(amountInput, amountError)) {
        const value = amountInput.value.trim();
        if (value !== '') {
            amountInput.value = parseFloat(value).toFixed(2);
        }
    }
    validateForm();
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
            description: descriptionInput.value.trim(),
            category: categorySelect.value,
            date: dateInput.value, // Send as YYYY-MM-DD string
            notes: notesInput.value.trim()
        };

        submitBtn.disabled = true;
        submitBtn.textContent = 'Adding...';

        try {
            // --- Call addIncome Firebase Function ---
            const docRef = await addIncome(currentUserId, formData);
            console.log("Income added with ID: ", docRef.id);
            alert(`✅ Income "${formData.description}" added successfully!`);
            form.reset(); // Reset form on success

        } catch (error) {
            console.error('Error adding income:', error);
            alert(`❌ Failed to add income: ${error.message}`);
        } finally {
            submitBtn.textContent = 'Add Income'; // Change text back
            // No need to re-enable here, reset handler does it
        }

    } else {
        const firstInvalid = form.querySelector('[aria-invalid="true"]');
        if (firstInvalid) firstInvalid.focus();
        alert("Please correct the errors in the form.");
    }
});

// Form reset handler
form.addEventListener('reset', () => {
    setTimeout(() => {
        dateInput.value = today; 
        amountError.textContent = ''; amountError.style.display = 'none'; amountInput.setAttribute('aria-invalid', 'false'); amountInput.classList.remove('error');
        descriptionError.textContent = ''; descriptionError.style.display = 'none'; descriptionInput.setAttribute('aria-invalid', 'false'); descriptionInput.classList.remove('error');
        categoryError.textContent = ''; categoryError.style.display = 'none'; categorySelect.setAttribute('aria-invalid', 'false'); categorySelect.classList.remove('error');
        dateError.textContent = ''; dateError.style.display = 'none'; dateInput.setAttribute('aria-invalid', 'false'); dateInput.classList.remove('error');
        validateForm();
    }, 0);
});
