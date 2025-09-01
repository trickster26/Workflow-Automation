# n8n Clone - Workflow Automation Platform

A modern, full-featured workflow automation platform built with React, TypeScript, and Node.js. This project replicates the core functionality of n8n with a clean, responsive interface and comprehensive feature set.

## 🚀 Features

### Core Functionality
- **Visual Workflow Editor** - Drag & drop workflow creation with ReactFlow
- **50+ Node Types** - Comprehensive node library across 11 categories
- **Template Marketplace** - Pre-built workflow templates
- **Real-time Execution** - Live workflow execution and monitoring
- **User Management** - Complete authentication and user profiles

### Advanced Features
- **White Label Branding** - Custom brand name, colors, and logo
- **Integration Management** - External service integrations
- **Execution History** - Detailed execution logs and retry functionality
- **Monitoring Dashboard** - Real-time analytics and performance metrics
- **Responsive Design** - Mobile-friendly interface

## 🏗️ Architecture

```
n8n-clone/
├── packages/
│   ├── frontend/          # React + TypeScript + Vite
│   │   ├── src/
│   │   │   ├── components/    # UI components
│   │   │   ├── pages/         # Route components
│   │   │   ├── stores/        # Zustand state management
│   │   │   ├── services/      # API services
│   │   │   └── assets/        # Static assets
│   │   └── package.json
│   └── backend/           # Node.js + Express + TypeScript
│       ├── src/
│       │   ├── routes/        # API routes
│       │   ├── models/        # Data models
│       │   ├── services/      # Business logic
│       │   └── middleware/    # Express middleware
│       └── package.json
└── README.md
```

## 🛠️ Tech Stack

### Frontend
- **React 18** - Modern React with hooks
- **TypeScript** - Type safety and developer experience
- **Vite** - Fast build tool and dev server
- **ReactFlow** - Visual node-based workflow editor
- **Zustand** - Lightweight state management
- **Tailwind CSS** - Utility-first CSS framework
- **shadcn/ui** - High-quality UI components
- **Framer Motion** - Smooth animations
- **React Hook Form** - Form handling with validation

### Backend
- **Node.js** - JavaScript runtime
- **Express.js** - Web application framework
- **TypeScript** - Type safety for backend
- **JWT** - Authentication and authorization
- **CORS** - Cross-origin resource sharing
- **Mock APIs** - Ready for database integration

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ and npm/yarn/pnpm
- Git

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd n8n-clone
   ```

2. **Install dependencies**
   ```bash
   # Install root dependencies
   npm install

   # Install frontend dependencies
   cd packages/frontend
   npm install

   # Install backend dependencies
   cd ../backend
   npm install
   ```

3. **Environment Setup**
   ```bash
   # Frontend environment
   cd packages/frontend
   cp .env.example .env
   # Edit .env with your configuration

   # Backend environment
   cd ../backend
   cp .env.example .env
   # Edit .env with your configuration
   ```

4. **Start Development Servers**
   ```bash
   # Terminal 1: Start backend (from root)
   cd packages/backend
   npm run dev

   # Terminal 2: Start frontend (from root)
   cd packages/frontend
   npm run dev
   ```

5. **Access the Application**
   - Frontend: http://localhost:5173
   - Backend API: http://localhost:3000

### Default Login
- Email: `test@example.com`
- Password: `password`

## 📝 Environment Configuration

### Frontend (.env)
```bash
VITE_API_URL=http://localhost:3000/api
VITE_APP_NAME=Workflow Platform
VITE_ENABLE_MONITORING=true
```

### Backend (.env)
```bash
NODE_ENV=development
PORT=3000
JWT_SECRET=your-super-secret-jwt-key
CORS_ORIGIN=http://localhost:5173
```

## 🎯 Available Scripts

### Frontend
```bash
npm run dev          # Start development server
npm run build        # Build for production
npm run preview      # Preview production build
npm run lint         # Run ESLint
npm run type-check   # TypeScript type checking
```

### Backend
```bash
npm run dev          # Start development server with hot reload
npm run build        # Build TypeScript to JavaScript
npm run start        # Start production server
npm run lint         # Run ESLint
```

## 🔧 Key Components

### Workflow Editor
- Visual node-based editor with drag & drop
- Real-time workflow validation
- Node configuration with parameter forms
- Connection management between nodes

### Node Library
- **AI & ML**: OpenAI, Hugging Face, TensorFlow
- **Communication**: Email, SMS, Slack, Discord
- **Data**: HTTP Request, Database, File operations
- **E-commerce**: Shopify, WooCommerce, Stripe
- **Social Media**: Twitter, Facebook, Instagram
- **And 40+ more across 11 categories

### Authentication System
- JWT-based authentication
- Automatic token refresh
- Protected routes
- User profile management

## 🎨 UI/UX Features

- **Responsive Design** - Works on desktop, tablet, and mobile
- **Dark Mode Support** - Theme switching capability
- **Loading States** - Smooth loading indicators
- **Error Boundaries** - Graceful error handling
- **Toast Notifications** - User feedback system
- **Animated Components** - Smooth transitions and animations

## 🔒 Security Features

- JWT token authentication
- Protected API routes
- CORS configuration
- Input validation
- Error handling
- Rate limiting ready

## 📊 Monitoring & Analytics

- Real-time execution monitoring
- Workflow performance metrics
- Error tracking and logging
- User activity analytics
- System health monitoring

## 🎯 Production Deployment

### Frontend Build
```bash
cd packages/frontend
npm run build
# Deploy dist/ folder to your static hosting
```

### Backend Deployment
```bash
cd packages/backend
npm run build
npm start
# Deploy to your Node.js hosting service
```

### Environment Variables
Update production environment variables:
- Set secure JWT secrets
- Configure production database
- Set production CORS origins
- Enable HTTPS
- Configure external services

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- Inspired by [n8n.io](https://n8n.io) - The original workflow automation tool
- Built with modern web technologies and best practices
- UI components from [shadcn/ui](https://ui.shadcn.com)
- Icons from [Lucide React](https://lucide.dev)

## 📞 Support

For support and questions:
- Create an issue in the GitHub repository
- Check the documentation
- Review the example configurations

---

**Built with ❤️ by the development team**