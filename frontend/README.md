# Frontend

## Prerequisites

- Node.js 18+
- npm

## Installation

1. Install dependencies:
   ```bash
   npm install
   ```

## Configuration

The application runs on port `6222` by default and connects to `http://localhost:8000/api`.

To change the backend API URL:

1. Create a `.env` file in this directory.
2. Add the `VITE_API_URL` variable:
   ```
   VITE_API_URL=http://your-backend-url/api
   ```

## Running

Start the development server:

```bash
npm run dev
```

The application will be available at `http://localhost:6222`.
