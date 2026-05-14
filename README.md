"# Finura - Personal Finance Management

Finura is a comprehensive personal finance management application built with modern web technologies. It helps users track their income, expenses, budgets, and financial goals through an intuitive web interface.

## Features

- **Dashboard**: Overview of financial status with charts and summaries
- **Income Tracking**: Record and manage income sources
- **Expense Tracking**: Log and categorize expenses
- **Budget Management**: Set and monitor budgets for different categories
- **Category Management**: Create and organize custom categories
- **Transaction History**: View detailed transaction records
- **Reports**: Generate financial reports and insights
- **User Authentication**: Secure login and signup with Firebase
- **Profile Management**: Update user profile information

## Tech Stack

- **Frontend**: HTML5, CSS3, JavaScript (ES6+)
- **Build Tool**: Vite
- **Charts**: Chart.js for data visualization
- **Backend**: Firebase (Firestore for database, Authentication for user management)
- **Deployment**: Ready for static hosting (e.g., Vercel, Netlify)

## Installation

1. Clone the repository:
   ```bash
   git clone <repository-url>
   cd finura
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Set up Firebase:
   - Create a Firebase project at [Firebase Console](https://console.firebase.google.com/)
   - Enable Firestore and Authentication
   - Copy your Firebase config to `src/js/firebase-config.js`

4. Start the development server:
   ```bash
   npm run dev
   ```

5. Open your browser and navigate to `http://localhost:5173`

## Usage

- Sign up or log in to access your personal dashboard
- Add income and expense entries
- Create budgets and categories
- View reports and charts for financial insights
- Manage your profile settings

## Project Structure

```
finura/
├── public/                 # Static assets
├── src/
│   ├── assets/            # Images and icons
│   ├── css/               # Stylesheets
│   │   ├── components/    # Component styles
│   │   ├── pages/         # Page-specific styles
│   │   └── main.css       # Main stylesheet
│   ├── js/
│   │   ├── api/           # Firebase API functions
│   │   ├── components/    # Reusable components
│   │   ├── pages/         # Page-specific scripts
│   │   ├── utils/         # Utility functions
│   │   ├── firebase-config.js  # Firebase configuration
│   │   └── main.js        # Main application script
│   └── partials/          # HTML partials (navbar, footer)
├── *.html                 # HTML pages
├── package.json           # Dependencies and scripts
├── vite.config.js         # Vite configuration
└── README.md              # This file
```

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Acknowledgments

- Chart.js for beautiful data visualizations
- Firebase for backend services
- Vite for fast development experience" 



