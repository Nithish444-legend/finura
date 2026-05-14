import { db, auth } from "../firebase-config.js"
import {
    collection,
    addDoc,
    getDoc,
    getDocs,
    query,
    where,
    doc,
    setDoc,
    updateDoc,
    deleteDoc,
    orderBy, 
    limit,
    Timestamp
} from 'firebase/firestore';



export const createUserProfile = (userId, userData) => {
    const userDocRef = doc(db, 'users', userId);
    return setDoc(userDocRef, userData);
};

export const getUserProfile = async (userId) => {
    const userDocRef = doc(db, 'users', userId);
    const docSnap = await getDoc(userDocRef);

    if (docSnap.exists()) {
        return docSnap.data();
    } else {
        console.log("No data Found");
        return null;
    }
};


export const getMonthlyExpensesByCategory = async (userId) => {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();

    const startDate = new Date(year, month, 1);

    const endDate = new Date(year, month + 1, 1);
    const expensesColRef = collection(db, 'users', userId, 'expenses');

    const q = query(
        expensesColRef,
        where('date', '>=', startDate),
        where('date', '<', endDate)
    );
    try {
        const querySnapshot = await getDocs(q);
        const expensesByCategory = {};

        querySnapshot.forEach((doc) => {
            const expense = doc.data();
            const { category, amount } = expense;
            if (expensesByCategory[category]) {
                expensesByCategory[category] += amount;
            } else {
                expensesByCategory[category] = amount;
            }
        });

        return expensesByCategory;
    } catch (error) {
        console.error("Error fetching monthly expenses: ", error);
        return {};
    }
};

export const getExpensesTrend = async (userId) => {
    // 1. Prepare month labels and a data structure for the last 6 months
    const labels = [];
    const monthlyTotals = {}; // Use a key like "2025-9"

    const now = new Date();
    for (let i = 5; i >= 0; i--) {
        // Get the date for each of the last 6 months
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);

        // "Oct"
        const monthLabel = d.toLocaleString('default', { month: 'short' });
        labels.push(monthLabel);

        // "2025-9"
        const yearMonthKey = `${d.getFullYear()}-${d.getMonth()}`;
        monthlyTotals[yearMonthKey] = 0; // Initialize total to 0
    }

    // 2. Define the date range for the query
    // Start of the month 5 months ago (to include 6 months total)
    const startDate = new Date(now.getFullYear(), now.getMonth() - 5, 1);
    // End of the current month (we'll query < start of next month)
    const endDate = new Date(now.getFullYear(), now.getMonth() + 1, 1);

    // 3. Query Firestore
    const expensesColRef = collection(db, 'users', userId, 'expenses');
    const q = query(
        expensesColRef,
        where('date', '>=', startDate),
        where('date', '<', endDate)
    );

    try {
        const querySnapshot = await getDocs(q);

        querySnapshot.forEach((doc) => {
            const expense = doc.data();
            // Ensure date is a JS Date object (it's a Firestore Timestamp)
            const date = expense.date.toDate();
            const key = `${date.getFullYear()}-${date.getMonth()}`;

            // Add to the correct month's total
            if (monthlyTotals.hasOwnProperty(key)) {
                monthlyTotals[key] += expense.amount;
            }
        });

        // 4. Return the data in the format our chart needs
        const amounts = Object.values(monthlyTotals);
        return { labels, amounts };

    } catch (error) {
        console.error("Error fetching expenses trend: ", error);
        return { labels: [], amounts: [] };
    }
};


export const getRecentTransactions = async (userId) => {
  const expensesRef = collection(db, 'users', userId, 'expenses');
  const incomeRef = collection(db, 'users', userId, 'income');

  const expenseQuery = query(expensesRef, orderBy('date', 'desc'), limit(8));
  const incomeQuery = query(incomeRef, orderBy('date', 'desc'), limit(8));

  try {

    const [expenseSnapshot, incomeSnapshot] = await Promise.all([
      getDocs(expenseQuery),
      getDocs(incomeQuery)
    ]);

    const transactions = [];

    expenseSnapshot.forEach(doc => {
      transactions.push({ ...doc.data(), type: 'expense' });
    });

    incomeSnapshot.forEach(doc => {
      transactions.push({ ...doc.data(), type: 'income' });
    });

   
    transactions.sort((a, b) => b.date.toDate() - a.date.toDate());

   
    return transactions.slice(0, 8);

  } catch (error) {
    console.error("Error fetching recent transactions: ", error);
    return []; 
  }
};

const getMonthlyTotal = async (userId, collectionName) => {
  // 1. Get the start and end of the current month
  const now = new Date();
  const startDate = new Date(now.getFullYear(), now.getMonth(), 1);
  const endDate = new Date(now.getFullYear(), now.getMonth() + 1, 1);

  // 2. Create a reference to the subcollection
  const colRef = collection(db, 'users', userId, collectionName);

  // 3. Build the query
  const q = query(
    colRef,
    where('date', '>=', startDate),
    where('date', '<', endDate)
  );

  // 4. Execute and sum the total
  try {
    const querySnapshot = await getDocs(q);
    let total = 0;
    querySnapshot.forEach((doc) => {
      total += doc.data().amount;
    });
    return total;
  } catch (error) {
    console.error(`Error fetching monthly total for ${collectionName}: `, error);
    return 0; 
  }
};

export const getMonthlyTotalIncome = (userId) => {
  return getMonthlyTotal(userId, 'income');
};


export const getMonthlyTotalExpenses = (userId) => {
  return getMonthlyTotal(userId, 'expenses');
};


export const getBudgetOverview = async (userId) => {
  // 1. Get the start and end of the current month
  const now = new Date();
  const startDate = new Date(now.getFullYear(), now.getMonth(), 1);
  const endDate = new Date(now.getFullYear(), now.getMonth() + 1, 1);

  // 2. References to the user's categories and expenses collections
  const categoriesRef = collection(db, 'users', userId, 'categories');
  const expensesRef = collection(db, 'users', userId, 'expenses');

  try {
    // 3. Get all defined categories and all expenses for the current month in parallel
    const [categoriesSnapshot, expensesSnapshot] = await Promise.all([
      getDocs(query(categoriesRef, where('type', '==', 'expense'))), // We only budget for expenses
      getDocs(query(expensesRef, where('date', '>=', startDate), where('date', '<', endDate)))
    ]);

    // 4. Process the monthly expenses into a simple map for easy lookup
    const spentMap = {}; // e.g., { "Shopping": 350, "Food & Dining": 650 }
    expensesSnapshot.forEach(doc => {
      const expense = doc.data();
      if (spentMap[expense.category]) {
        spentMap[expense.category] += expense.amount;
      } else {
        spentMap[expense.category] = expense.amount;
      }
    });

    // 5. Build the final budget overview array
    const budgetOverview = [];
    categoriesSnapshot.forEach(doc => {
      const category = doc.data();
      const spent = spentMap[category.name] || 0;
      const remaining = category.budget - spent;
      const percentageUsed = category.budget > 0 ? (spent / category.budget) * 100 : 0;
      
      let status = 'On Track';
      if (percentageUsed >= 90 && percentageUsed <= 100) {
        status = 'Warning';
      } else if (percentageUsed > 100) {
        status = 'Exceeded';
      }

      budgetOverview.push({
        id: doc.id,
        name: category.name,
        budget: category.budget,
        spent: spent,
        remaining: remaining,
        percentageUsed: percentageUsed,
        status: status,
      });
    });

    return budgetOverview;

  } catch (error) {
    console.error("Error fetching budget overview: ", error);
    return [];
  }
};


export const getUserStats = async (userId) => {
    const incomeRef = collection(db, 'users', userId, 'income');
    const expensesRef = collection(db, 'users', userId, 'expenses');

    try {
        const [incomeSnapshot, expensesSnapshot] = await Promise.all([
            getDocs(incomeRef),
            getDocs(expensesRef)
        ]);

        let totalIncome = 0;
        incomeSnapshot.forEach(doc => {
            totalIncome += doc.data().amount;
        });

        let totalExpenses = 0;
        expensesSnapshot.forEach(doc => {
            totalExpenses += doc.data().amount;
        });

        const totalTransactions = incomeSnapshot.size + expensesSnapshot.size;

        return { totalTransactions, totalIncome, totalExpenses };
    } catch (error) {
        console.error("Error fetching user stats: ", error);
        return { totalTransactions: 0, totalIncome: 0, totalExpenses: 0 };
    }
};


export const updateUserProfileName = (userId, newName) => {
    const userDocRef = doc(db, 'users', userId);
    return updateDoc(userDocRef, {
        name: newName
    });
};



export const getAllTransactions = async (userId) => {
  const expensesRef = collection(db, 'users', userId, 'expenses');
  const incomeRef = collection(db, 'users', userId, 'income');

  try {
    const [expenseSnapshot, incomeSnapshot] = await Promise.all([
      getDocs(query(expensesRef)),
      getDocs(query(incomeRef))
    ]);

    const transactions = [];
    expenseSnapshot.forEach(doc => {
      transactions.push({ id: doc.id, ...doc.data(), type: 'expense' });
    });
    incomeSnapshot.forEach(doc => {
      transactions.push({ id: doc.id, ...doc.data(), type: 'income' });
    });

    // Sort all transactions by date, most recent first
    transactions.sort((a, b) => b.date.toDate() - a.date.toDate());
    
    return transactions;

  } catch (error) {
    console.error("Error fetching all transactions: ", error);
    return [];
  }
};


export const getUserCategories = async (userId) => {
    const categoriesRef = collection(db, 'users', userId, 'categories');
    try {
        const querySnapshot = await getDocs(categoriesRef);
        const categorySet = new Set();
        querySnapshot.forEach(doc => {
            categorySet.add(doc.data().name);
        });
        // Return a sorted array
        return Array.from(categorySet).sort();
    } catch (error) {
        console.error("Error fetching user categories: ", error);
        return [];
    }
};


export const addCategory = (userId, categoryData) => {
    // Basic validation: ensure required fields are present
    if (!categoryData.name || !categoryData.type) {
        return Promise.reject(new Error("Category name and type are required."));
    }
    // Ensure budget is a number if type is expense
    if (categoryData.type === 'expense' && (typeof categoryData.budget !== 'number' || categoryData.budget < 0)) {
         return Promise.reject(new Error("A valid budget amount (0 or greater) is required for expense categories."));
    }
    // Remove budget field if it's an income category
    if (categoryData.type === 'income') {
        delete categoryData.budget;
    }

    const categoriesRef = collection(db, 'users', userId, 'categories');
    return addDoc(categoriesRef, categoryData);
};



export const addExpense = (userId, expenseData) => {
    // Basic validation
    if (!expenseData.amount || expenseData.amount <= 0 || !expenseData.category || !expenseData.date || !expenseData.description) {
        return Promise.reject(new Error("Amount, category, date, and description are required. Amount must be positive."));
    }

    // Convert date string to Firestore Timestamp
    // Ensure the date string includes time or is interpreted correctly based on your needs
    const dateObject = new Date(expenseData.date + "T00:00:00"); // Add time to avoid timezone issues
    if (isNaN(dateObject.getTime())) {
        return Promise.reject(new Error("Invalid date format provided. Please use YYYY-MM-DD."));
    }
    const firestoreTimestamp = Timestamp.fromDate(dateObject);

    // Prepare data for Firestore
    const dataToSave = {
        amount: parseFloat(expenseData.amount), // Ensure amount is a number
        category: expenseData.category,
        date: firestoreTimestamp,           // Use the Timestamp
        description: expenseData.description.trim(), // Added description field
        notes: expenseData.notes || ""       // Include notes if present
    };

    const expensesRef = collection(db, 'users', userId, 'expenses');
    return addDoc(expensesRef, dataToSave);
};


/**
 * Retrieves all unique EXPENSE category names for a user.
 * @param {string} userId The ID of the user.
 * @returns {Promise<Array<string>>} A promise that resolves to a sorted array of unique expense category names.
 */
export const getUserExpenseCategories = async (userId) => {
    const categoriesRef = collection(db, 'users', userId, 'categories');
    try {
        // --- UPDATED: Query only expense categories ---
        const q = query(categoriesRef, where('type', '==', 'expense'));
        const querySnapshot = await getDocs(q);
        // --- END UPDATE ---
        
        const categorySet = new Set();
        querySnapshot.forEach(doc => {
            categorySet.add(doc.data().name);
        });
        // Return a sorted array
        return Array.from(categorySet).sort();
    } catch (error) {
        console.error("Error fetching user expense categories: ", error);
        return [];
    }
};


export const addIncome = (userId, incomeData) => {
    // Basic validation
    if (!incomeData.amount || incomeData.amount <= 0 || !incomeData.category || !incomeData.date || !incomeData.description) {
        return Promise.reject(new Error("Amount, category, date, and description are required. Amount must be positive."));
    }

    // Convert date string to Firestore Timestamp
    const dateObject = new Date(incomeData.date + "T00:00:00"); // Add time to avoid timezone issues
    if (isNaN(dateObject.getTime())) {
        return Promise.reject(new Error("Invalid date format provided. Please use YYYY-MM-DD."));
    }
    const firestoreTimestamp = Timestamp.fromDate(dateObject);

    // Prepare data for Firestore
    const dataToSave = {
        amount: parseFloat(incomeData.amount), // Ensure amount is a number
        category: incomeData.category,
        date: firestoreTimestamp,           // Use the Timestamp
        description: incomeData.description.trim(),
        notes: incomeData.notes || ""
    };

    const incomeRef = collection(db, 'users', userId, 'income'); // Save to 'income' collection
    return addDoc(incomeRef, dataToSave);
};

/**
 * Retrieves all unique category names for a user based on type ('income' or 'expense').
 * @param {string} userId The ID of the user.
 * @param {string} type - The category type ('income' or 'expense').
 * @returns {Promise<Array<string>>} A promise that resolves to a sorted array of unique category names.
 */
export const getUserIncomeCategories = async (userId, type) => {
    if (!type || (type !== 'income' && type !== 'expense')) {
        console.error("Invalid type passed to getUserCategories. Must be 'income' or 'expense'.");
        return []; // Return empty if type is invalid
    }
    const categoriesRef = collection(db, 'users', userId, 'categories');
    try {
        // --- Query based on the provided type ---
        const q = query(categoriesRef, where('type', '==', type));
        const querySnapshot = await getDocs(q);
        // --- END UPDATE ---

        const categorySet = new Set();
        querySnapshot.forEach(doc => {
            categorySet.add(doc.data().name);
        });
        return Array.from(categorySet).sort();
    } catch (error) {
        console.error(`Error fetching user ${type} categories: `, error);
        return [];
    }
};


export const getReportData = async (userId, year, month) => {
    // --- Define Date Ranges ---
    // Selected Period
    const selectedStartDate = new Date(year, month, 1);
    const selectedEndDate = new Date(year, month + 1, 1); // Start of next month

    // Previous Period (handles year change for January)
    const prevMonth = month === 0 ? 11 : month - 1;
    const prevYear = month === 0 ? year - 1 : year;
    const prevStartDate = new Date(prevYear, prevMonth, 1);
    const prevEndDate = new Date(prevYear, prevMonth + 1, 1); // Start of selected month

    // --- Firestore References ---
    const incomeRef = collection(db, 'users', userId, 'income');
    const expensesRef = collection(db, 'users', userId, 'expenses');

    // --- Helper to Fetch and Aggregate Data for a Period ---
    const fetchDataForPeriod = async (startDate, endDate) => {
        const incomeQuery = query(incomeRef, where('date', '>=', startDate), where('date', '<', endDate));
        const expensesQuery = query(expensesRef, where('date', '>=', startDate), where('date', '<', endDate));

        const [incomeSnapshot, expensesSnapshot] = await Promise.all([
            getDocs(incomeQuery),
            getDocs(expensesQuery)
        ]);

        let totalIncome = 0;
        const incomeByCategory = {};
        incomeSnapshot.forEach(doc => {
            const data = doc.data();
            totalIncome += data.amount;
            incomeByCategory[data.category] = (incomeByCategory[data.category] || 0) + data.amount;
        });

        let totalExpenses = 0;
        const expensesByCategory = {};
        const expensesByWeek = [0, 0, 0, 0]; // For weekly spending pattern (approximate)
        expensesSnapshot.forEach(doc => {
            const data = doc.data();
            totalExpenses += data.amount;
            expensesByCategory[data.category] = (expensesByCategory[data.category] || 0) + data.amount;
            
            // Approximate week calculation (Day 1-7 -> Week 1, 8-14 -> Week 2, etc.)
            const dayOfMonth = data.date.toDate().getDate();
            const weekIndex = Math.min(Math.floor((dayOfMonth - 1) / 7), 3); // 0, 1, 2, or 3
            expensesByWeek[weekIndex] += data.amount;
        });

        const netSavings = totalIncome - totalExpenses;
        const savingsRate = totalIncome > 0 ? (netSavings / totalIncome) * 100 : 0;

        return {
            totalIncome,
            totalExpenses,
            netSavings,
            savingsRate,
            incomeByCategory,
            expensesByCategory,
            weeklySpending: expensesByWeek
        };
    };

    // --- Fetch Data for Both Periods ---
    try {
        const [selectedPeriodData, previousPeriodData] = await Promise.all([
            fetchDataForPeriod(selectedStartDate, selectedEndDate),
            fetchDataForPeriod(prevStartDate, prevEndDate)
        ]);

        // --- Calculate Percentage Changes ---
        const calculateChange = (current, previous) => {
             if (previous === 0 && current > 0) return Infinity; // Handle division by zero
             if (previous === 0 && current === 0) return 0;
             return ((current - previous) / previous) * 100;
        };

        const incomeChangePercent = calculateChange(selectedPeriodData.totalIncome, previousPeriodData.totalIncome);
        const expenseChangePercent = calculateChange(selectedPeriodData.totalExpenses, previousPeriodData.totalExpenses);
        const savingsChangePercent = calculateChange(selectedPeriodData.netSavings, previousPeriodData.netSavings);

        // --- Structure and Return Result ---
        return {
            selectedPeriod: {
                year: year,
                month: month,
                ...selectedPeriodData
            },
            previousPeriod: {
                ...previousPeriodData
            },
            incomeChangePercent,
            expenseChangePercent,
            savingsChangePercent
        };

    } catch (error) {
        console.error("Error fetching report data: ", error);
        // Return a default structure on error
        const defaultPeriod = { totalIncome: 0, totalExpenses: 0, netSavings: 0, savingsRate: 0, incomeByCategory: {}, expensesByCategory: {}, weeklySpending: [0,0,0,0] };
        return {
            selectedPeriod: { year, month, ...defaultPeriod },
            previousPeriod: defaultPeriod,
            incomeChangePercent: 0, expenseChangePercent: 0, savingsChangePercent: 0
        };
    }
};


export const updateTransaction = (userId, transactionId, type, updatedData) => {
    if (!type || (type !== 'income' && type !== 'expense')) {
        return Promise.reject(new Error("Invalid transaction type specified."));
    }
    // Convert date string back to Firestore Timestamp before saving
    const dateObject = new Date(updatedData.date + "T00:00:00");
    if (isNaN(dateObject.getTime())) {
        return Promise.reject(new Error("Invalid date format provided."));
    }

    const dataToUpdate = {
        ...updatedData,
        amount: parseFloat(updatedData.amount),
        date: Timestamp.fromDate(dateObject)
    };

    const docRef = doc(db, 'users', userId, type, transactionId);
    return updateDoc(docRef, dataToUpdate);
};

export const deleteTransaction = (userId, transactionId, type) => {
     if (!type || (type !== 'income' && type !== 'expense')) {
        return Promise.reject(new Error("Invalid transaction type specified."));
    }
    const docRef = doc(db, 'users', userId, type, transactionId);
    return deleteDoc(docRef);
};

export const getAllCategories = async (userId) => {
    const categoriesRef = collection(db, 'users', userId, 'categories');
    try {
        const querySnapshot = await getDocs(categoriesRef);
        const categories = [];
        querySnapshot.forEach(doc => {
            categories.push({ id: doc.id, ...doc.data() });
        });
        // Sort alphabetically by name
        return categories.sort((a, b) => a.name.localeCompare(b.name));
    } catch (error) {
        console.error("Error fetching all categories:", error);
        return [];
    }
};


export const updateCategory = (userId, categoryId, updatedData) => {
    const dataToUpdate = { ...updatedData };

    // Ensure budget is a number and only exists for 'expense' types
    if (dataToUpdate.type === 'expense') {
        dataToUpdate.budget = parseFloat(dataToUpdate.budget) || 0;
    } else {
        // If it's not an expense, make sure the budget field is removed
        delete dataToUpdate.budget;
    }
    
    const docRef = doc(db, 'users', userId, 'categories', categoryId);
    return updateDoc(docRef, dataToUpdate);
};


export const deleteCategory = (userId, categoryId) => {
    const docRef = doc(db, 'users', userId, 'categories', categoryId);
    return deleteDoc(docRef);
};
