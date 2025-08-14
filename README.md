# UDYAM Registration Form Replica

A full-stack project that replicates the first two steps of the Udyam Registration form (https://udyamregistration.gov.in/UdyamRegistration.aspx).

## Project Structure

```
UDYAM/
├── backend/          # Node.js + Express + Prisma + MongoDB
├── frontend/         # React (JavaScript, mobile-first responsive)
├── scraper/          # Python + BeautifulSoup web scraper
├── scraped_schema/   # JSON schema files from scraping
└── README.md
```

## Tech Stack

- **Frontend**: React (JavaScript, mobile-first responsive)
- **Backend**: Node.js + Express + Prisma ORM + MongoDB
- **Scraping**: Python + BeautifulSoup
- **Testing**: Jest (JavaScript)

## Features

- **Step 1**: Aadhaar + OTP validation
- **Step 2**: PAN validation
- **Dynamic Form Generation**: Based on scraped schema
- **Real-time Validation**: Using regex patterns from original form
- **Mobile-first Responsive Design**
- **API Validation**: Backend validation matching scraped rules

## Setup Instructions

### Prerequisites

- Node.js (v18 or higher)
- Python 3.8+
- MongoDB (local or cloud)
- npm or yarn

### Installation

1. **Clone and navigate to project:**
   ```bash
   cd Udyam
   ```

2. **Run the web scraper:**
   ```bash
   cd scraper
   pip install -r requirements.txt
   python scrape_form.py
   ```

3. **Setup Backend:**
   ```bash
   cd ../backend
   npm install
   # Configure MongoDB connection in .env
   npx prisma generate
   npx prisma db push
   npm run dev
   ```

4. **Setup Frontend:**
   ```bash
   cd ../frontend
   npm install
   npm start
   ```

## API Endpoints

- `POST /api/submit` - Submit form data with validation

## Development

- Backend runs on: http://localhost:5001
- Frontend runs on: http://localhost:3000
- MongoDB connection required

## Testing

```bash
# Backend tests
cd backend
npm test

# Frontend tests
cd frontend
npm test
```

## Project Status

- [x] Project structure setup
- [ ] Web scraper implementation
- [ ] Backend API development
- [ ] Frontend React app
- [ ] Database schema
- [ ] Testing implementation
- [ ] End-to-end testing
