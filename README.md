# AiBillo Frontend

A modern, full-featured business management system built with Next.js, React, and TypeScript. AiBillo provides comprehensive tools for managing purchases, sales, inventory, and business analytics..

## 🚀 Features

### Dashboard
- **Real-time Analytics**: View sales, purchases, stock, and payment metrics
- **Interactive Charts**: Payment graphs, stock graphs, sales/purchase cost analysis
- **Summary Cards**: Quick overview of key business metrics
- **Top Selling Items**: Track best-performing products
- **Inventory Summary**: Monitor stock levels and inventory status
- **Quick Attendance**: Staff attendance management
- **Global Filters**: Filter data by date range, outlet, and other criteria

### Purchase Management
- **Create Purchase Invoices**: Comprehensive purchase order creation
- **Vendor Management**: Search and select vendors by ID or mobile number
- **Item Management**: 
  - Search and add items from product database
  - Bulk import from file
  - Add unknown items
  - Print barcodes
- **Advanced Calculations**:
  - Tax calculations (0%, 5%, 10%, 12%, 18%)
  - Discount management (amount and percentage)
  - Adjustments and additions
  - Before/After tax calculations
  - Estimate calculations
- **Payment Methods**: Support for UPI, Card, Cash, Cheque, and combined payments
- **Draft Management**: Save and resume incomplete purchases

### Sale Management
- **Create Sale Invoices**: Streamlined sales order creation
- **Customer Management**: Quick customer lookup and selection
- **Item Selection**: Search products with auto-populated rates
- **Real-time Calculations**: Automatic tax, discount, and total calculations
- **Payment Processing**: Multiple payment method support
- **Invoice Generation**: Print-ready invoice format

### Settings & User Management
- **User Roles**: Create and manage user roles with permissions
- **Role Permissions**: Granular permission control
- **User Settings**: Configure user preferences and access

## 🛠️ Tech Stack

- **Framework**: [Next.js 15.5.2](https://nextjs.org/) with App Router
- **React**: 19.1.0
- **TypeScript**: 5.x
- **Styling**: Tailwind CSS 4.x
- **UI Components**: Custom components with Lucide React icons
- **Form Handling**: React Select, React Phone Number Input
- **Build Tool**: Turbopack (Next.js)

## 📋 Prerequisites

- Node.js 18.x or higher
- npm, yarn, pnpm, or bun

## 🔧 Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd aibillo-frontend
   ```

2. **Install dependencies**
   ```bash
   npm install
   # or
   yarn install
   # or
   pnpm install
   ```

3. **Run the development server**
   ```bash
   npm run dev
   # or
   yarn dev
   # or
   pnpm dev
   ```

4. **Open your browser**
   Navigate to [http://localhost:3000](http://localhost:3000)

## 📁 Project Structure

```
aibillo-frontend/
├── public/                 # Static assets (images, icons, SVGs)
├── src/
│   └── app/
│       ├── dashboard/      # Main dashboard application
│       │   ├── components/ # Reusable dashboard components
│       │   ├── context/   # React context providers
│       │   ├── purchase/  # Purchase management
│       │   │   └── new/
│       │   │       ├── components/
│       │   │       ├── data/
│       │   │       ├── types/
│       │   │       └── utils/
│       │   ├── sale/      # Sale management
│       │   │   └── new/
│       │   │       ├── components/
│       │   │       ├── data/
│       │   │       ├── types/
│       │   │       └── utils/
│       │   ├── services/   # API services
│       │   └── settings/  # Settings and user management
│       ├── register/       # User registration
│       ├── signin/         # User authentication
│       ├── layout.tsx      # Root layout
│       ├── page.tsx        # Home page
│       └── globals.css     # Global styles
├── eslint.config.mjs       # ESLint configuration
├── next.config.ts          # Next.js configuration
├── package.json            # Dependencies and scripts
├── postcss.config.mjs      # PostCSS configuration
├── tailwind.config.ts      # Tailwind CSS configuration
└── tsconfig.json           # TypeScript configuration
```

## 🎨 Design System

### Colors
- **Primary**: `#E11D48` (Red)
- **Secondary**: `#264653` (Teal)
- **Text Primary**: `#404040`
- **Text Secondary**: `#626262`, `#A7A7A7`
- **Background**: `#FFFFFF`
- **Background Alt**: `#FEFAFB`

### Typography
- **Font Family**: DM Sans
- **Font Weights**: 400 (Regular), 500 (Medium), 600 (Semibold), 700 (Bold)

### Spacing & Borders
- **Border Radius**: 
  - Inputs: `14px`
  - Cards: `20px`
- **Spacing**: Follows Tailwind's spacing scale

## 📝 Available Scripts

- `npm run dev` - Start development server with Turbopack
- `npm run build` - Build for production with Turbopack
- `npm run start` - Start production server
- `npm run lint` - Run ESLint

## 🔑 Key Features Implementation

### Purchase Items Table
- **31 Columns** including item details, pricing, tax, discounts, and calculations
- **Product Search**: Real-time search with dropdown suggestions
- **Editable Rate**: Rate field remains editable after auto-population
- **Tax Dropdown**: Predefined tax percentages (0%, 5%, 10%, 12%, 18%)
- **Unit Selection**: Dropdown for unit types (NOS, MTR, LTR, KGS, PCS)
- **Auto-calculations**: Automatic recalculation of dependent fields

### Sale Items Table
- **Streamlined Columns**: Essential fields for sales transactions
- **Product Search**: Quick product lookup with auto-fill
- **Rate Management**: Editable rate with automatic calculations
- **Tax Integration**: Dropdown tax selection
- **Real-time Totals**: Automatic total amount calculations

## 🧩 Component Architecture

### Purchase Flow
1. **PurchaseHeader**: Vendor selection and order details
2. **ActionButtons**: File upload and barcode printing
3. **PurchaseItemsTable**: Main items table with all calculations
4. **PurchaseSummary**: Tax, discount, and total calculations
5. **PaymentDetails**: Payment method selection
6. **FooterActions**: Save, cancel, and print actions

### Sale Flow
1. **SaleHeader**: Customer and sale details
2. **SaleItemsTable**: Items selection and management
3. **SaleSummary**: Calculations and totals
4. **PaymentDetails**: Payment processing
5. **FooterActions**: Finalize sale actions

## 🔌 API Integration

The application is structured to integrate with backend APIs. API service files are located in:
- `src/app/dashboard/services/dashboardApi.ts`

### Expected API Endpoints
- Purchase creation and management
- Sale creation and management
- Product search and management
- Vendor/Customer management
- Dashboard analytics data
- User authentication and authorization

## 🧪 Development Guidelines

### Code Style
- Use TypeScript for type safety
- Follow React best practices with functional components
- Use Tailwind CSS for styling
- Maintain component modularity
- Add proper TypeScript types for all props and data structures

### Component Structure
- Keep components focused and reusable
- Extract complex logic into utility functions
- Use React Context for shared state
- Implement proper error handling

### File Naming
- Components: PascalCase (e.g., `PurchaseHeader.tsx`)
- Utilities: camelCase (e.g., `calculations.ts`)
- Types: camelCase with suffix (e.g., `purchaseTypes.ts`)

## 🚢 Deployment

### Build for Production
```bash
npm run build
```

### Deploy to Vercel
The easiest way to deploy is using [Vercel](https://vercel.com):
1. Push your code to GitHub
2. Import your repository in Vercel
3. Vercel will automatically detect Next.js and configure the build

### Environment Variables
Create a `.env.local` file for environment-specific variables:
```env
NEXT_PUBLIC_API_URL=your_api_url
# Add other environment variables as needed
```

## 📚 Documentation

- [Purchase Module README](./src/app/dashboard/purchase/new/README.md)
- [Sale Module README](./src/app/dashboard/sale/new/README.md)
- [Next.js Documentation](https://nextjs.org/docs)
- [React Documentation](https://react.dev)
- [Tailwind CSS Documentation](https://tailwindcss.com/docs)

## 🤝 Contributing

1. Create a feature branch from `main`
2. Make your changes
3. Ensure code follows the project's style guidelines
4. Test your changes thoroughly
5. Submit a pull request

## 📄 License

This project is private and proprietary.

## 👥 Team

AiBillo Development Team

## 🔗 Links

- [Next.js Documentation](https://nextjs.org/docs)
- [React Documentation](https://react.dev)
- [TypeScript Documentation](https://www.typescriptlang.org/docs/)
- [Tailwind CSS Documentation](https://tailwindcss.com/docs)

---
// change for the vercel
**Note**: This is an active development project. Features and APIs may change as development progresses.
