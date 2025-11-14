# ELGammal AI Inventory System

An intelligent inventory management system with AI-powered features for the ELGammal business.

## Features

- 📦 Product inventory management
- 🤖 AI-powered chatbot for inventory queries
- 📊 Invoice generation and tracking
- 📁 Bulk CSV/Excel upload support
- 🔍 RAG (Retrieval Augmented Generation) for intelligent search
- 👥 User authentication and admin panel
- 🗄️ Support for both SQLite and MySQL databases

## Tech Stack

### Backend
- **FastAPI** - Modern Python web framework
- **SQLAlchemy** - ORM for database operations
- **Pydantic** - Data validation
- **LLM Integration** - Ollama/LLM Gateway support
- **Vector Store** - For semantic search capabilities

### Frontend
- **React 18** - UI framework
- **Vite** - Build tool
- **Tailwind CSS** - Styling
- **React Router** - Navigation

## Setup Instructions

### Prerequisites

- Python 3.10+
- Node.js 16+
- MySQL (optional, SQLite by default)
- Ollama (optional, for AI features)

### Backend Setup

1. Navigate to the backend directory:
```bash
cd inventory-system/src/backend
```

2. Create a virtual environment:
```bash
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

3. Install dependencies:
```bash
pip install -r requirements.txt
```

4. Configure environment variables:
   - Copy `.env.example` to `.env`
   - Update the values according to your setup

5. Run the application:
```bash
uvicorn app.main:app --reload
```

The API will be available at `http://localhost:8000`

### Frontend Setup

1. Navigate to the frontend directory:
```bash
cd inventory-system/src/frontend
```

2. Install dependencies:
```bash
npm install
```

3. Start the development server:
```bash
npm run dev
```

The frontend will be available at `http://localhost:3000`

## Environment Variables

See `.env.example` in the root directory for all available configuration options.

Key variables:
- `DATABASE_URL` - Database connection string
- `SECRET_KEY` - JWT secret key
- `LLM_GATEWAY_URL` - URL for AI model endpoint
- `MYSQL_PASSWORD` - MySQL database password (if using MySQL)

## Database Setup

### Using SQLite (Default)
No additional setup required. The database file will be created automatically.

### Using MySQL
1. Create a database named `elgammal`
2. Update `DATABASE_URL` in your `.env` file:
```
DATABASE_URL=mysql+pymysql://user:password@localhost:3306/elgammal
```
3. Run migrations to create tables

## API Documentation

Once the backend is running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Project Structure

```
inventory-system/
├── src/
│   ├── backend/
│   │   ├── app/
│   │   │   ├── database/     # Database connections and migrations
│   │   │   ├── models/       # SQLAlchemy models
│   │   │   ├── routes/       # API endpoints
│   │   │   ├── services/     # Business logic
│   │   │   └── utils/        # Helper functions
│   │   ├── config.py         # Configuration
│   │   └── requirements.txt  # Python dependencies
│   └── frontend/
│       ├── src/
│       │   ├── components/   # React components
│       │   ├── pages/        # Page components
│       │   ├── services/     # API service layer
│       │   └── styles/       # CSS styles
│       └── package.json      # Node dependencies
├── docker-compose.yml        # Docker configuration
└── README.md                 # This file
```

## Docker Deployment

To run the entire stack with Docker:

```bash
docker-compose up -d
```

## Security Notes

⚠️ **Important Security Reminders:**

1. Never commit `.env` files to version control
2. Change the default `SECRET_KEY` in production
3. Use strong passwords for database access
4. Keep dependencies updated
5. Enable HTTPS in production

## Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Create a Pull Request

## License

[Add your license information here]

## Support

For issues and questions, please open an issue on GitHub.
