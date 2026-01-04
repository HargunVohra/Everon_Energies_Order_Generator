# EverOn Energies - React Dashboard Application

A modern React application with Material UI for the EverOn Energies smart solar solutions platform. The application includes authentication screens, admin dashboard, and product catalog.

## Project Structure

```
src/
├── pages/
│   ├── Login.js              # Login screen
│   ├── ForgotPassword.js     # Password recovery screen
│   ├── OTPVerification.js    # OTP verification screen
│   ├── Dashboard.js          # Admin dashboard with statistics
│   └── Products.js           # Product catalog with filters
├── components/               # Reusable components (to be added)
├── styles/
│   └── global.css           # Global styling
├── assets/                  # Images and media files
├── App.js                   # Main app component with routing
└── index.js                 # Entry point
```

## Installation

### Prerequisites
- Node.js (v14 or higher)
- npm

### Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Add Required Assets:**
   
   Place the following image files in the `src/assets/` directory:
   - `logo.png` - EverOn Energies logo (recommended size: 200x100px)
   - `bg.png` - Background image for auth screens (recommended size: 1920x1080px)
   - `solar.png` - Solar panel product image (recommended size: 400x300px)

   The application will still run without these images, but they won't display.

## Running the Application

### Development Server

Start the development server:
```bash
npm start
```

The application will be available at `http://localhost:3000`

### Build for Production

Create an optimized production build:
```bash
npm run build
```

The output will be in the `dist/` directory.

## Available Screens

### 1. Login Screen (`/login`)
- Username/email input field
- Password field with show/hide toggle
- Forgot password link
- Login button

### 2. Forgot Password Screen (`/forgot-password`)
- Email input field
- Submit button
- Back to login link

### 3. OTP Verification Screen (`/otp-verification`)
- 4-digit OTP input fields
- Auto-focus to next field
- Backspace to navigate to previous field
- Submit and Cancel buttons

### 4. Dashboard Screen (`/dashboard`)
- Sidebar navigation
- Admin profile menu with logout
- Statistics cards showing:
  - Total Orders (Today)
  - Total Orders (This Month)
  - Total Orders (This Year)
  - Most Ordered Dealer
  - Most Selling Company
  - Most Selling Product

### 5. Products Screen (`/products`)
- Search functionality
- Filter menu with:
  - Product Category
  - Manufacturers (TrinaSolar, Canadian Solar, SUNPOWER, Jinko Solar, ReneSola)
- Product cards displaying:
  - Product image
  - Manufacturer
  - Capacity
  - Price
  - View Details button
  - Add to Cart button

## Color Scheme

- Primary Color: `#E85D2E` (EverOn Orange)
- Secondary Color: `#FF9800` (Light Orange)
- Success Green: `#4CAF50`
- Info Blue: `#42A5F5`
- Background: `#f5f5f5`

## Technologies Used

- **React 18** - UI library
- **React Router DOM** - Client-side routing
- **Material-UI (MUI)** - UI components library
- **Emotion** - CSS-in-JS styling
- **Webpack** - Module bundler
- **Babel** - JavaScript compiler

## Features

✅ Responsive design with Material-UI
✅ Multiple authentication screens
✅ Dashboard with statistics
✅ Product catalog with filtering
✅ Sidebar navigation
✅ User profile menu
✅ Modern gradient backgrounds
✅ Smooth transitions and animations

## Notes

- Currently, the login functionality is not implemented (navigates directly to OTP)
- Replace placeholder images with actual assets
- All navigation is functional for screen transitions
- The application uses client-side routing with no backend integration

## Future Enhancements

- [ ] Backend authentication integration
- [ ] API calls for product data
- [ ] User profile management
- [ ] Shopping cart functionality
- [ ] Order management system
- [ ] Payment integration
- [ ] Real-time notifications

## License

ISC
