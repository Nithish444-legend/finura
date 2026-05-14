import { getAllCategories, updateCategory, deleteCategory } from '../api/firestore.js';
import { auth } from '../firebase-config.js';
import { onAuthStateChanged } from 'firebase/auth';

// --- Global State ---
let allCategories = [];
let currentUserId = null;

// --- DOM Elements ---
const listContainer = document.getElementById('categories-list');
const addCategoryBtn = document.getElementById('add-category-btn');

// Modal Elements
const editModal = document.getElementById('edit-modal');
const editForm = document.getElementById('edit-form');
const closeModalBtn = document.getElementById('close-modal-btn');
const cancelEditBtn = document.getElementById('cancel-edit-btn');
const editTypeSelect = document.getElementById('edit-type');
const editBudgetContainer = document.getElementById('edit-budget-container');

// Ensure DOM is loaded before running JS
document.addEventListener('DOMContentLoaded', () => {

  // --- Main Logic ---
  onAuthStateChanged(auth, (user) => {
      if (user) {
          currentUserId = user.uid;
          loadCategories(); // Initial load
      } else {
          console.log("User not signed in.");
          window.location.href = '/login.html';
      }
  });

  async function loadCategories() {
      if (!currentUserId) return;
      try {
          allCategories = await getAllCategories(currentUserId);
          renderCategories();
      } catch (error) {
          console.error("Failed to load categories:", error);
          listContainer.innerHTML = '<p class="no-categories">Error loading categories.</p>';
      }
  }

  function renderCategories() {
      listContainer.innerHTML = ''; // Clear list

      if (allCategories.length === 0) {
          listContainer.innerHTML = '<p class="no-categories">No categories found. Click "Add New Category" to start.</p>';
          return;
      }

      allCategories.forEach(cat => {
          const item = document.createElement('div');
          item.className = 'category-item';
          item.innerHTML = `
              <span class="type-tag ${cat.type}">${cat.type}</span>
              <div class="category-info">
                  <div class="name">${cat.name}</div>
                  ${cat.type === 'expense' ? `<div class="budget">Budget: ₹${cat.budget.toLocaleString()}</div>` : ''}
              </div>
              <div class="category-actions">
                  <button class="action-btn edit-btn" data-id="${cat.id}" aria-label="Edit ${cat.name}">
                      <i class="fa-solid fa-pencil"></i>
                  </button>
                  <button class="action-btn delete-btn" data-id="${cat.id}" aria-label="Delete ${cat.name}">
                      <i class="fa-solid fa-trash"></i>
                  </button>
              </div>
          `;
          listContainer.appendChild(item);
      });
  }

  // --- Event Listeners ---
  addCategoryBtn.addEventListener('click', () => {
      window.location.href = '/category';
  });

  // Event delegation for edit and delete
  listContainer.addEventListener('click', (e) => {
      const editBtn = e.target.closest('.edit-btn');
      if (editBtn) {
          const categoryId = editBtn.dataset.id;
          const categoryToEdit = allCategories.find(c => c.id === categoryId);
          if (categoryToEdit) openEditModal(categoryToEdit);
      }

      const deleteBtn = e.target.closest('.delete-btn');
      if (deleteBtn) {
          const categoryId = deleteBtn.dataset.id;
          handleDelete(categoryId);
      }
  });

  // --- Modal Logic ---
  function openEditModal(category) {
      document.getElementById('edit-id').value = category.id;
      document.getElementById('edit-name').value = category.name;
      editTypeSelect.value = category.type;

      // Show budget if expense
      if (category.type === 'expense') {
          editBudgetContainer.style.display = 'block';
          document.getElementById('edit-budget').value = category.budget;
      } else {
          editBudgetContainer.style.display = 'none';
          document.getElementById('edit-budget').value = '';
      }

      // Show modal
      editModal.classList.add('show');
  }

  function closeEditModal() {
      editModal.classList.remove('show');
      editForm.reset();
  }

  editTypeSelect.addEventListener('change', () => {
      editBudgetContainer.style.display = editTypeSelect.value === 'expense' ? 'block' : 'none';
  });

  editForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const id = document.getElementById('edit-id').value;
      const updatedData = {
          name: document.getElementById('edit-name').value.trim(),
          type: editTypeSelect.value,
          budget: document.getElementById('edit-budget').value || 0
      };

      if (!updatedData.name) {
          alert("Category name cannot be empty.");
          return;
      }

      try {
          await updateCategory(currentUserId, id, updatedData);
          alert("Category updated successfully!");
          closeEditModal();
          loadCategories();
      } catch (error) {
          console.error("Failed to update category:", error);
          alert("Error: Could not update category.");
      }
  });

  async function handleDelete(categoryId) {
      const categoryToDelete = allCategories.find(c => c.id === categoryId);
      if (!categoryToDelete) return;

      if (confirm(`Are you sure you want to delete the category "${categoryToDelete.name}"? This action cannot be undone.`)) {
          try {
              await deleteCategory(currentUserId, categoryId);
              alert("Category deleted successfully.");
              loadCategories();
          } catch (error) {
              console.error("Failed to delete category:", error);
              alert("Error: Could not delete category.");
          }
      }
  }

  // Close modal listeners
  closeModalBtn.addEventListener('click', closeEditModal);
  cancelEditBtn.addEventListener('click', closeEditModal);
  editModal.addEventListener('click', (e) => {
      if (e.target === editModal) closeEditModal();
  });

});
