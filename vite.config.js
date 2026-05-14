import { resolve } from 'path';
import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        login: resolve(__dirname, 'login.html'),
        signup: resolve(__dirname, 'signup.html'),
        dashboard: resolve(__dirname, 'dashboard.html'),
        profile: resolve(__dirname, 'profile-page.html'),
        budget: resolve(__dirname, 'budget.html'),
        transaction:resolve(__dirname,'transaction.html'),
        category:resolve(__dirname,'category.html'),
        expense:resolve(__dirname,'expense.html'),
        income:resolve(__dirname,'income.html'),
        reports:resolve(__dirname,'reports.html'),
        managecategory:resolve(__dirname,'managecategory.html'),
      },
    },
  },
});