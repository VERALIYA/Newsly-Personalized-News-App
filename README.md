# Newsly – Personalized News App

Newsly is a web application that shows news based on users' interests. Users can create an account, select their favourite categories, search for news, bookmark articles, and check their reading history.

## Features

- User signup and login
- Personalized news based on selected interests
- News from different categories
- Search news by keywords
- Save and remove bookmarked articles
- View recently read articles
- Save user preferences
- Responsive design with a dark theme

## Technologies Used

- HTML
- CSS
- JavaScript
- Node.js
- Express.js
- MongoDB Atlas
- NewsAPI
- JWT Authentication

## Project Structure

```text
Newsly/
│
├── backend/
│   ├── middleware/
│   ├── model/
│   ├── routes/
│   ├── server.js
│   ├── package.json
│   └── package-lock.json
│
├── frontend/
│   ├── css/
│   ├── js/
│   ├── index.html
│   ├── Login.html
│   └── signup.html
│
├── .gitignore
└── README.md
```

## How to Run the Project

**1. Clone the repository**

```bash
git clone https://github.com/YOUR_USERNAME/Newsly-Personalized-News-App.git
```

**2. Open the backend folder**

```bash
cd Newsly-Personalized-News-App/backend
```

**3. Install dependencies**

```bash
npm install
```

**4. Create a `.env` file inside the backend folder**

Add your own credentials:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secret_key
NEWS_API_KEY=your_newsapi_key
```

**5. Start the backend**

```bash
npm start
```

**6. Run the frontend**

Open `frontend/index.html` using the VS Code Live Server extension.

## Developer

**Himanshu Veraliya**

GitHub: https://github.com/VERALIYA

LinkedIn: https://www.linkedin.com/in/himanshu-veraliya-2a52b131/