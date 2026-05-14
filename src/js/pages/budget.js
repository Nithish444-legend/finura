// src/js/pages/budget.js

import { getBudgetOverview } from '../api/firestore.js';
import { auth } from '../firebase-config.js';
import { onAuthStateChanged } from 'firebase/auth';

// --- Helper Functions ---
const formatAsCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
        style: 'currency', currency: 'INR'
    }).format(amount);
};

// --- Main Logic ---
onAuthStateChanged(auth, async (user) => {
    if (user) {
        const budgetData = await getBudgetOverview(user.uid);
        
        // If there's no data, stop here
        if (!budgetData || budgetData.length === 0) {
            console.log("No budget data found for this user.");
            return;
        }

        renderSummaryCards(budgetData);
        renderAlerts(budgetData);
        renderCategories(budgetData);

    } else {
        console.log("User is not signed in.");
        window.location.href = '/login';
    }
});



function renderSummaryCards(budgetData) {
    // 1. Calculate totals
    const totalBudget = budgetData.reduce((sum, cat) => sum + cat.budget, 0);
    const totalSpent = budgetData.reduce((sum, cat) => sum + cat.spent, 0);
    const remaining = totalBudget - totalSpent;
    const spentPercentage = totalBudget > 0 ? (totalSpent / totalBudget) * 100 : 0;
    
    // 2. Update the DOM
    document.querySelector('#total-budget .card-amount').textContent = formatAsCurrency(totalBudget);
    document.querySelector('#total-spent .card-amount').textContent = formatAsCurrency(totalSpent);
    document.querySelector('#total-spent .card-subtitle').textContent = `${spentPercentage.toFixed(1)}% of budget`;
    document.querySelector('#remaining .card-amount').textContent = formatAsCurrency(remaining);

    // 3. Determine Budget Health
    const healthStatusEl = document.querySelector('#budget-health .health-status');
    let healthStatus = 'Good';
    if (spentPercentage >= 90 && spentPercentage <= 100) {
        healthStatus = 'Fair';
    } else if (spentPercentage > 100) {
        healthStatus = 'Poor';
    }
    healthStatusEl.querySelector('span').textContent = healthStatus;
}


/**
 * Renders the alerts for categories that are over or near their budget.
 * @param {Array<Object>} budgetData - The data from getBudgetOverview.
 */
function renderAlerts(budgetData) {
    const alertsContainer = document.getElementById('alerts-container');
    alertsContainer.innerHTML = ''; // Clear old alerts

    const exceeded = budgetData.filter(cat => cat.status === 'Exceeded');
    const warning = budgetData.filter(cat => cat.status === 'Warning');

    if (exceeded.length > 0) {
        const categories = exceeded.map(c => c.name).join(', ');
        const alertEl = document.createElement('div');
        alertEl.className = 'alert alert-danger';
        alertEl.innerHTML = `<i class="fa-solid fa-triangle-exclamation"></i> You've exceeded your budget in ${exceeded.length} category: ${categories}.`;
        alertsContainer.appendChild(alertEl);
    }

    if (warning.length > 0) {
        const categories = warning.map(c => c.name).join(', ');
        const alertEl = document.createElement('div');
        alertEl.className = 'alert alert-warning';
        alertEl.innerHTML = `<i class="fa-solid fa-circle-exclamation"></i> You're close to your budget limit in ${warning.length} categor${warning.length > 1 ? 'ies' : 'y'}: ${categories}.`;
        alertsContainer.appendChild(alertEl);
    }
}


/**
 * Renders the detailed list of budget categories with progress bars.
 * @param {Array<Object>} budgetData - The data from getBudgetOverview.
 */
function renderCategories(budgetData) {
    const listContainer = document.getElementById('budget-categories-list');
    listContainer.innerHTML = ''; // Clear old list

    budgetData.forEach(cat => {
        const item = document.createElement('div');
        item.className = 'category-item';

        const statusClass = cat.status.toLowerCase().replace(' ', '-'); // 'On Track' -> 'on-track'
        const remainingClass = cat.remaining >= 0 ? 'positive' : 'negative';
        const remainingText = cat.remaining >= 0 ? `${formatAsCurrency(cat.remaining)} left` : `${formatAsCurrency(Math.abs(cat.remaining))} over`;

        item.innerHTML = `
            <div class="category-header">
                <h4>${cat.name}</h4>
                <span class="status-tag ${statusClass}">${cat.status}</span>
            </div>
            <div class="category-amount">
                <span class="spent-budget">${formatAsCurrency(cat.spent)} / ${formatAsCurrency(cat.budget)}</span>
                <p class="remaining ${remainingClass}">${remainingText}</p>
            </div>
            <div class="progress-bar-container">
                <div class="progress-bar ${statusClass}" style="width: ${Math.min(cat.percentageUsed, 100)}%;"></div>
            </div>
            <div class="category-footer">
                <span>${cat.percentageUsed.toFixed(1)}% used</span>
                <span>${(100 - cat.percentageUsed).toFixed(1)}% remaining</span>
            </div>
        `;
        listContainer.appendChild(item);
    });
}


document.getElementById('add-category-btn').addEventListener('click',()=>[
    window.location.href='/category'
])


document.getElementById('manage-category-btn').addEventListener('click',()=>{
    window.location.href='/managecategory'
})