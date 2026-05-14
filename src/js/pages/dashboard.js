// 1. Import all necessary functions
import {
    getMonthlyExpensesByCategory,
    getExpensesTrend,
    getRecentTransactions,
    getMonthlyTotalIncome,    // <-- ADDED
    getMonthlyTotalExpenses   // <-- ADDED
} from '../api/firestore.js';
import { auth } from '../firebase-config.js';
import { onAuthStateChanged } from 'firebase/auth';
import '../components/DonutChart.js';
import '../components/LineChart.js';

/**
 * Formats a number as Indian Rupees (₹).
 * @param {number} amount - The number to format.
 * @returns {string} The formatted currency string (e.g., "₹50,000").
 */
const formatAsCurrency = (amount) => {
    // Uses 'en-IN' locale for ₹ and comma style, removes decimals.
    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    }).format(amount);
};


onAuthStateChanged(auth, async (user) => {
    console.log(user);

    if (user) {

        // --- 2. Fetch all dashboard data in parallel for speed ---
        const [
            categoryData,
            trendData,
            transactions,
            totalIncome,
            totalExpenses
        ] = await Promise.all([
            getMonthlyExpensesByCategory(user.uid),
            getExpensesTrend(user.uid),
            getRecentTransactions(user.uid),
            getMonthlyTotalIncome(user.uid),    // <-- ADDED
            getMonthlyTotalExpenses(user.uid)   // <-- ADDED
        ]);

        // --- 3. Populate Quick Insight Cards ---
        const balance = totalIncome - totalExpenses;

        document.getElementById('total-income-box-insight').textContent = formatAsCurrency(totalIncome);
        document.getElementById('total-expense-box-insight').textContent = formatAsCurrency(totalExpenses);
        document.getElementById('balance-left-box-insight').textContent = formatAsCurrency(balance);


        // --- 4. Populate Charts (Your existing logic) ---
        const expenseChartComponent = document.getElementById('expenseCategoryChart');
        expenseChartComponent.data = {
            labels: Object.keys(categoryData),
            amounts: Object.values(categoryData)
        };

        const lineChartComponent = document.getElementById('expenseTrendChart');
        lineChartComponent.data = {
            labels: trendData.labels,
            amounts: trendData.amounts
        };

        // --- 5. Populate Transactions (Your existing logic) ---
        renderTransactions(transactions);

    } else {
        console.log("User is not signed in.");
        // window.location.href = '/login.html'; // Uncomment to redirect on sign out
    }
});


// --- Helper Functions ---

function renderTransactions(transactions) {
    const listContainer = document.getElementById('recentTransactionsList');
    listContainer.innerHTML = '';

    if (transactions.length === 0) {
        listContainer.innerHTML = `<p class="no-transactions">No recent activity found.</p>`;
        return;
    }

    transactions.forEach(tx => {
        const isIncome = tx.type === 'income';

        const iconClass = isIncome ? 'fa-arrow-up' : 'fa-arrow-down';
        const amountPrefix = isIncome ? '+' : '';
        // Use formatAsCurrency for consistency
        const formattedAmount = formatAsCurrency(tx.amount).replace('₹', ''); // Remove ₹ if you just want the number

        const item = document.createElement('div');
        item.className = `transaction-item ${tx.type}`;
        item.innerHTML = `
      <div class="transaction-icon">
        <i class="fa-solid ${iconClass}"></i>
      </div>
      <div class="transaction-details">
        <div class="description">${tx.description}</div>
        <div class="date">${formatRelativeDate(tx.date.toDate())}</div>
      </div>
      <div class="transaction-amount">
        <div class="amount">${amountPrefix}₹${formattedAmount}</div>
        <div class="type">${tx.type}</div>
      </div>
    `;
        listContainer.appendChild(item);
    });
}


function formatRelativeDate(date) {
    const now = new Date();
    const diffTime = now.getTime() - date.getTime();
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    if (diffDays <= 7) return `${diffDays} days ago`;

    return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }); // e.g., "20 Oct"
}