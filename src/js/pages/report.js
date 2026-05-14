// src/js/pages/reports.js

import { getReportData } from '../api/firestore.js'; // Import the new function
import { auth } from '../firebase-config.js';
import { onAuthStateChanged } from 'firebase/auth';

// --- Global Chart Instances ---
let expenseChartInstance = null;
let weeklyChartInstance = null;

// --- DOM Elements ---
const yearSelect = document.getElementById('report-year');
const monthSelect = document.getElementById('report-month');
// Summary Cards Elements
const summaryIncomeEl = document.getElementById('summary-income');
const summaryIncomeChangeEl = document.getElementById('summary-income-change');
const summaryExpensesEl = document.getElementById('summary-expenses');
const summaryExpensesChangeEl = document.getElementById('summary-expenses-change');
const summarySavingsEl = document.getElementById('summary-savings');
const summarySavingsChangeEl = document.getElementById('summary-savings-change');
const summaryRateEl = document.getElementById('summary-rate');
const summaryRateStatusEl = document.getElementById('summary-rate-status');
// Chart Canvases & Containers
const expenseCtx = document.getElementById('expenseBreakdownChart');
const expenseLegendContainer = document.getElementById('expenseBreakdownLegend');
const weeklyCtx = document.getElementById('weeklySpendingChart');
const incomeSourcesContainer = document.getElementById('incomeSourcesBars');


// --- Helper Functions ---
const formatCurrency = (amount) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 2 }).format(amount);
const formatPercent = (value) => {
    if (value === Infinity) return '+∞%';
    if (isNaN(value)) return 'N/A';
    return (value >= 0 ? '+' : '') + value.toFixed(1) + '%';
};
const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];


// --- Populate Date Filters ---
function populateDateFilters() {
    const currentYear = new Date().getFullYear();
    const currentMonth = new Date().getMonth(); // 0-indexed

    // Populate Years (e.g., last 5 years)
    for (let year = currentYear; year >= currentYear - 4; year--) {
        const option = document.createElement('option');
        option.value = year;
        option.textContent = year;
        yearSelect.appendChild(option);
    }
    yearSelect.value = currentYear; // Default to current year

    // Populate Months
    months.forEach((month, index) => {
        const option = document.createElement('option');
        option.value = index; // 0-indexed
        option.textContent = month;
        monthSelect.appendChild(option);
    });
    monthSelect.value = currentMonth; // Default to current month
}

// --- Fetch and Render Logic ---
async function loadReportData() {
    const user = auth.currentUser;
    if (!user) {
        console.log("User not logged in.");
        // Maybe show a message or redirect
        return;
    }

    const selectedYear = parseInt(yearSelect.value);
    const selectedMonth = parseInt(monthSelect.value);

    // Show loading state (optional)
    // ...

    try {
        const reportData = await getReportData(user.uid, selectedYear, selectedMonth);
        console.log("Report Data:", reportData);

        renderSummary(reportData);
        renderExpenseBreakdown(reportData.selectedPeriod.expensesByCategory);
        renderWeeklySpending(reportData.selectedPeriod.weeklySpending);
        renderIncomeSources(reportData.selectedPeriod.incomeByCategory, reportData.selectedPeriod.totalIncome);

    } catch (error) {
        console.error("Failed to load report data:", error);
        // Display error message to user
    } finally {
        // Hide loading state (optional)
        // ...
    }
}

// --- Render Functions ---

function renderSummary(data) {
    const { selectedPeriod, incomeChangePercent, expenseChangePercent, savingsChangePercent } = data;

    summaryIncomeEl.textContent = formatCurrency(selectedPeriod.totalIncome);
    summaryExpensesEl.textContent = formatCurrency(selectedPeriod.totalExpenses);
    summarySavingsEl.textContent = formatCurrency(selectedPeriod.netSavings);
    summaryRateEl.textContent = selectedPeriod.savingsRate.toFixed(1) + '%';

    // Update Change Percentages
    summaryIncomeChangeEl.textContent = `${formatPercent(incomeChangePercent)} vs last period`;
    summaryIncomeChangeEl.className = `card-change ${incomeChangePercent >= 0 ? 'positive' : 'negative'}`;

    summaryExpensesChangeEl.textContent = `${formatPercent(expenseChangePercent)} vs last period`;
    summaryExpensesChangeEl.className = `card-change ${expenseChangePercent >= 0 ? 'negative' : 'positive'}`; // Higher expense is negative trend

    summarySavingsChangeEl.textContent = `${formatPercent(savingsChangePercent)} vs last period`;
    summarySavingsChangeEl.className = `card-change ${savingsChangePercent >= 0 ? 'positive' : 'negative'}`;

    // Update Savings Rate Status
    let status = 'Calculating...';
    let statusClass = '';
    if (selectedPeriod.savingsRate > 20) { status = 'Excellent'; statusClass = 'good'; }
    else if (selectedPeriod.savingsRate > 10) { status = 'Good'; statusClass = 'good'; }
    else if (selectedPeriod.savingsRate > 0) { status = 'Fair'; statusClass = 'fair'; }
    else { status = 'Poor'; statusClass = 'poor'; }
    summaryRateStatusEl.textContent = status;
    summaryRateStatusEl.className = `card-status ${statusClass}`;
}

function renderExpenseBreakdown(expensesByCategory) {
    const labels = Object.keys(expensesByCategory);
    const amounts = Object.values(expensesByCategory);
    const totalExpenses = amounts.reduce((sum, amount) => sum + amount, 0);

    // Destroy previous chart instance if it exists
    if (expenseChartInstance) {
        expenseChartInstance.destroy();
    }
    expenseLegendContainer.innerHTML = ''; // Clear legend

    if (labels.length === 0) {
        expenseLegendContainer.innerHTML = '<p>No expense data for this period.</p>';
        return; // Don't render chart if no data
    }

    // Define colors (add more if needed)
    const categoryColors = ['#27A87A', '#1A202C', '#F8C346', '#A0AEC0', '#4A5568', '#FBBF24', '#3B82F6', '#EF4444'];
    const backgroundColors = labels.map((_, index) => categoryColors[index % categoryColors.length]);

    // Create Chart
    expenseChartInstance = new Chart(expenseCtx, {
        type: 'doughnut',
        data: {
            labels: labels,
            datasets: [{
                data: amounts,
                backgroundColor: backgroundColors,
                borderColor: '#FFFFFF',
                borderWidth: 4,
                cutout: '70%'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false }, tooltip: { enabled: true } }
        }
    });

    // Create Custom Legend
    labels.forEach((label, index) => {
        const amount = amounts[index];
        const percentage = totalExpenses > 0 ? (amount / totalExpenses) * 100 : 0;
        const color = backgroundColors[index];

        const item = document.createElement('div');
        item.className = 'legend-item-custom';
        item.innerHTML = `
            <span class="legend-dot" style="background-color: ${color};"></span>
            <span class="legend-label" title="${label}">${label}</span>
            <span class="legend-amount">${formatCurrency(amount)}</span>
            <span class="legend-percent">(${percentage.toFixed(1)}%)</span>
        `;
        expenseLegendContainer.appendChild(item);
    });
}

function renderWeeklySpending(weeklyData) {
    if (weeklyChartInstance) {
        weeklyChartInstance.destroy();
    }
    weeklyChartInstance = new Chart(weeklyCtx, {
        type: 'bar',
        data: {
            labels: ['Week 1', 'Week 2', 'Week 3', 'Week 4'],
            datasets: [{
                label: 'Average Weekly Spending',
                data: weeklyData,
                backgroundColor: '#27A87A', // Use a consistent green
                borderRadius: 4,
                barThickness: 'flex',
                maxBarThickness: 40
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
                y: { beginAtZero: true, grid: { color: '#E5E7EB' } },
                x: { grid: { display: false } }
            }
        }
    });
}

function renderIncomeSources(incomeByCategory, totalIncome) {
    incomeSourcesContainer.innerHTML = ''; // Clear previous bars

    const sortedIncome = Object.entries(incomeByCategory)
        .sort(([, a], [, b]) => b - a); // Sort descending by amount

    if (sortedIncome.length === 0) {
        incomeSourcesContainer.innerHTML = '<p>No income data for this period.</p>';
        return;
    }

    sortedIncome.forEach(([category, amount], index) => {
        const percentage = totalIncome > 0 ? (amount / totalIncome) * 100 : 0;
        const item = document.createElement('div');
        item.className = 'income-bar-item';
        item.innerHTML = `
            <div class="income-bar-header">
                <span class="income-label">${category}</span>
                <span class="income-amount-percent">
                    <span class="income-amount">${formatCurrency(amount)}</span>
                    <span class="income-percent">(${percentage.toFixed(1)}%)</span>
                </span>
            </div>
            <div class="progress-bar-bg">
                <div class="progress-bar-fill" style="width: ${percentage}%;"></div>
            </div>
        `;
        incomeSourcesContainer.appendChild(item);
    });
}


// --- Event Listeners for Filters ---
yearSelect.addEventListener('change', loadReportData);
monthSelect.addEventListener('change', loadReportData);

// --- Initial Load ---
document.addEventListener('DOMContentLoaded', () => {
    populateDateFilters();
    onAuthStateChanged(auth, (user) => {
        if (user) {
            loadReportData(); // Initial load for the default month/year
        } else {
            console.log("User not signed in on initial load.");
            // Optional: Display login prompt or redirect
        }
    });
}); 