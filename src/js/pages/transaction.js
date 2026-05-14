import { getAllTransactions, getUserCategories, updateTransaction, deleteTransaction } from '../api/firestore.js';
import { auth } from '../firebase-config.js';
import { onAuthStateChanged } from 'firebase/auth';

document.addEventListener('DOMContentLoaded', () => {

    // --- Global State ---
    let allTransactions = [];
    let allCategories = [];
    let currentUserId = null;

    // --- DOM Elements ---
    const searchInput = document.getElementById('search-input');
    const typeFilter = document.getElementById('type-filter');
    const categoryFilter = document.getElementById('category-filter');
    const dateRangeFilter = document.getElementById('date-range-filter');
    const tableBody = document.getElementById('transactions-table-body');

    // Modal Elements
    const editModal = document.getElementById('edit-modal');
    const editForm = document.getElementById('edit-form');
    const closeModalBtn = document.getElementById('close-modal-btn');
    const cancelEditBtn = document.getElementById('cancel-edit-btn');

    // --- Helper Functions ---
    const formatCurrency = (amount) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(amount);
    const formatDate = (date) => date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    const formatDateForInput = (date) => date.toISOString().split('T')[0];

    // --- Event Listeners for Filters ---
    searchInput.addEventListener('input', filterAndRenderTransactions);
    typeFilter.addEventListener('change', filterAndRenderTransactions);
    categoryFilter.addEventListener('change', filterAndRenderTransactions);
    dateRangeFilter.addEventListener('change', filterAndRenderTransactions);

    // --- Auth & Data Load ---
    onAuthStateChanged(auth, async (user) => {
        if (user) {
            currentUserId = user.uid;

            const [transactions, categories] = await Promise.all([
                getAllTransactions(user.uid),
                getUserCategories(user.uid, 'expense'),
            ]);

            allTransactions = transactions;
            allCategories = categories;

            populateCategoryFilter(categoryFilter);
            filterAndRenderTransactions();
        } else {
            window.location.href = '/login.html';
        }
    });

    // --- Populate Category Filter ---
    function populateCategoryFilter(selectElement) {
        selectElement.innerHTML = '<option value="all">All Categories</option>';
        allCategories.forEach(category => {
            const option = document.createElement('option');
            option.value = category;
            option.textContent = category;
            selectElement.appendChild(option);
        });
    }

    // --- Filter & Render ---
    function filterAndRenderTransactions() {
        const searchTerm = searchInput.value.toLowerCase();
        const selectedType = typeFilter.value;
        const selectedCategory = categoryFilter.value;
        const selectedDateRange = dateRangeFilter.value;

        let filtered = [...allTransactions];

        if (searchTerm) filtered = filtered.filter(tx => tx.description.toLowerCase().includes(searchTerm) || tx.category.toLowerCase().includes(searchTerm));
        if (selectedType !== 'all') filtered = filtered.filter(tx => tx.type === selectedType);
        if (selectedCategory !== 'all') filtered = filtered.filter(tx => tx.category === selectedCategory);

        if (selectedDateRange !== 'all') {
            const now = new Date();
            let startDate;
            if (selectedDateRange === 'this-month') startDate = new Date(now.getFullYear(), now.getMonth(), 1);
            else if (selectedDateRange === 'last-month') startDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
            else if (selectedDateRange === 'this-year') startDate = new Date(now.getFullYear(), 0, 1);

            if (startDate) filtered = filtered.filter(tx => tx.date.toDate() >= startDate);
        }

        renderTable(filtered);
    }

    function renderTable(transactions) {
        const countEl = document.getElementById('transaction-count');
        tableBody.innerHTML = '';
        countEl.textContent = `Showing ${transactions.length} of ${allTransactions.length} transactions`;

        if (!transactions.length) {
            tableBody.innerHTML = `<tr class="no-transactions-row"><td colspan="6">No transactions found.</td></tr>`;
            return;
        }

        transactions.forEach(tx => {
            const isIncome = tx.type === 'income';
            const amountPrefix = isIncome ? '+' : '';
            const iconClass = isIncome ? 'fa-arrow-up' : 'fa-arrow-down';

            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${formatDate(tx.date.toDate())}</td>
                <td class="description-cell">
                    <span class="icon-circle ${tx.type}"><i class="fa-solid ${iconClass}"></i></span>
                    ${tx.description}
                </td>
                <td>${tx.category}</td>
                <td><span class="type-tag ${tx.type}">${tx.type}</span></td>
                <td class="amount ${tx.type}">${amountPrefix}${formatCurrency(tx.amount)}</td>
                <td class="actions-cell">
                    <i class="fa-solid fa-pencil edit-btn" title="Edit" data-id="${tx.id}" data-type="${tx.type}"></i>
                    <i class="fa-solid fa-trash delete-btn" title="Delete" data-id="${tx.id}" data-type="${tx.type}"></i>
                </td>
            `;
            tableBody.appendChild(row);
        });
    }

    // --- Modal Logic ---
    function openEditModal(transaction) {
        document.getElementById('edit-id').value = transaction.id;
        document.getElementById('edit-type').value = transaction.type;
        document.getElementById('edit-amount').value = transaction.amount;
        document.getElementById('edit-description').value = transaction.description;
        document.getElementById('edit-date').value = formatDateForInput(transaction.date.toDate());

        const editCategorySelect = document.getElementById('edit-category');
        populateCategoryFilter(editCategorySelect);
        editCategorySelect.value = transaction.category;

        editModal.classList.add('show');
    }

    function closeEditModal() {
        editModal.classList.remove('show');
        editForm.reset();
    }

    tableBody.addEventListener('click', (e) => {
        const editBtn = e.target.closest('.edit-btn');
        const deleteBtn = e.target.closest('.delete-btn');

        if (editBtn) {
            const txId = editBtn.dataset.id;
            const tx = allTransactions.find(t => t.id === txId);
            if (tx) openEditModal(tx);
        }

        if (deleteBtn) {
            const txId = deleteBtn.dataset.id;
            const txType = deleteBtn.dataset.type;
            handleDeleteTransaction(txId, txType);
        }
    });

    editForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const id = document.getElementById('edit-id').value;
        const type = document.getElementById('edit-type').value;

        const updatedData = {
            amount: parseFloat(document.getElementById('edit-amount').value),
            description: document.getElementById('edit-description').value,
            category: document.getElementById('edit-category').value,
            date: document.getElementById('edit-date').value,
        };

        try {
            await updateTransaction(currentUserId, id, type, updatedData);

            const index = allTransactions.findIndex(tx => tx.id === id);
            if (index !== -1) {
                allTransactions[index] = {
                    ...allTransactions[index],
                    ...updatedData,
                    date: { toDate: () => new Date(updatedData.date + 'T00:00:00') },
                };
            }

            allTransactions.sort((a, b) => b.date.toDate() - a.date.toDate());
            filterAndRenderTransactions();
            closeEditModal();
            alert("Transaction updated successfully!");
        } catch (err) {
            console.error(err);
            alert("Failed to update transaction.");
        }
    });

    async function handleDeleteTransaction(id, type) {
        if (!confirm("Are you sure you want to delete this transaction?")) return;

        try {
            await deleteTransaction(currentUserId, id, type);
            allTransactions = allTransactions.filter(tx => tx.id !== id);
            filterAndRenderTransactions();
            alert("Transaction deleted successfully!");
        } catch (err) {
            console.error(err);
            alert("Failed to delete transaction.");
        }
    }

    closeModalBtn.addEventListener('click', closeEditModal);
    cancelEditBtn.addEventListener('click', closeEditModal);
    editModal.addEventListener('click', (e) => {
        if (e.target === editModal) closeEditModal();
    });

    // --- Navigation Buttons ---
    document.getElementById('add-income-btn').addEventListener('click', () => window.location.href = '/income');
    document.getElementById('add-expense-btn').addEventListener('click', () => window.location.href = '/expense');
});
