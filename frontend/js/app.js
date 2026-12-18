
const API_BASE = "http://localhost:5000";

const newsContainer = document.getElementById("newsContainer");
const searchInput = document.getElementById("searchInput");
const searchButton = document.getElementById("searchButton");

const interestCheckboxes = document.querySelectorAll(".interest");
const savePreferencesButton = document.getElementById("savePreferences");
const preferenceMessage = document.getElementById("preferenceMessage");
const newsHeading = document.getElementById("newsHeading");
const authStatus = document.getElementById("authStatus");

const token = localStorage.getItem("token");
const user = JSON.parse(localStorage.getItem("user") || "null");

// Store bookmarked article URLs
let bookmarkedUrls = new Set();

// Store complete bookmarked articles
let savedArticles = [];
// Store reading history
let readingHistory = [];

// AUTHENTICATION HEADERS
function getAuthHeaders() {
    return {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`
    };
}


// CREATE SAVED ARTICLES SECTION
const savedSection = document.createElement("section");
savedSection.classList.add("saved-section");

const savedHeading = document.createElement("h2");
savedHeading.textContent = "My Saved Articles";

const savedContainer = document.createElement("div");
savedContainer.classList.add("news-container");
savedContainer.id = "savedArticlesContainer";

savedSection.append(savedHeading, savedContainer);

if (newsContainer && newsContainer.parentNode) {
    newsContainer.parentNode.insertBefore(savedSection, newsContainer);
}
// CREATE READING HISTORY SECTION
const historySection = document.createElement("section");
historySection.classList.add("saved-section");

const historyHeading = document.createElement("h2");
historyHeading.textContent = "Recently Read Articles";

const historyContainer = document.createElement("div");
historyContainer.classList.add("news-container");
historyContainer.id = "readingHistoryContainer";

historySection.append(historyHeading, historyContainer);

if (newsContainer && newsContainer.parentNode) {
    newsContainer.parentNode.insertBefore(historySection, newsContainer);
}


// FETCH NEWS BY CATEGORY
async function fetchNews(category = "technology") {
    newsHeading.textContent = category.toUpperCase() + " NEWS";

    try {
        newsContainer.innerHTML = "<p>Loading news...</p>";

        const response = await fetch(
            `${API_BASE}/api/news?category=${encodeURIComponent(category)}`
        );

        const data = await response.json();

        if (!response.ok || data.status !== "ok") {
            newsContainer.innerHTML = "<p>Failed to load news.</p>";
            return;
        }

        displayNews(data.articles || []);

    } catch (error) {
        console.error(error);
        newsContainer.innerHTML = "<p>Unable to connect to server.</p>";
    }
}


// DISPLAY NEWS ARTICLES
function displayNews(articles) {
    newsContainer.innerHTML = "";

    if (!articles || articles.length === 0) {
        newsContainer.innerHTML = "<p>No news found.</p>";
        return;
    }

    articles.forEach(article => {
        const newsCard = document.createElement("article");
        newsCard.classList.add("news-card");

        const image = document.createElement("img");
        image.src = article.urlToImage || "";
        image.alt = "News Image";

        if (!article.urlToImage) {
            image.style.display = "none";
        }

        image.onerror = () => {
            image.style.display = "none";
        };

        const content = document.createElement("div");
        content.classList.add("news-content");

        const source = document.createElement("span");
        source.classList.add("category");
        source.textContent = article.source?.name || "News";

        const title = document.createElement("h3");
        title.textContent = article.title || "Untitled";

        const description = document.createElement("p");
        description.textContent =
            article.description || "No description available.";

        const link = document.createElement("a");
        link.href = article.url || "#";
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = "Read More";
        link.classList.add("read-more");
        link.addEventListener("click", () => {
    recordReadingHistory(article);
});

        // BOOKMARK BUTTON
        const bookmarkButton = document.createElement("button");
        bookmarkButton.classList.add("bookmark-btn");

        const isBookmarked = bookmarkedUrls.has(article.url);

        bookmarkButton.textContent = isBookmarked
            ? "★ Saved"
            : "☆ Save Article";

        bookmarkButton.classList.toggle("bookmarked", isBookmarked);

        bookmarkButton.addEventListener("click", async () => {
            await toggleBookmark(article, bookmarkButton);
        });

        content.append(
            source,
            title,
            description,
            link,
            bookmarkButton
        );

        newsCard.append(image, content);
        newsContainer.appendChild(newsCard);
    });
}


// ADD OR REMOVE BOOKMARK
async function toggleBookmark(article, button) {
    if (!token || !user) {
        alert("Please login to bookmark articles.");
        window.location.href = "login.html";
        return;
    }

    const articleData = {
        title: article.title,
        description: article.description || "",
        url: article.url,
        image: article.urlToImage || "",
        source: article.source?.name || "Unknown",
        publishedAt: article.publishedAt || ""
    };

    if (!articleData.title || !articleData.url) {
        alert("This article cannot be bookmarked.");
        return;
    }

    const existingArticle = savedArticles.find(
        saved => saved.url === articleData.url
    );

    try {
        button.disabled = true;

        if (existingArticle) {
            const response = await fetch(
                `${API_BASE}/api/auth/bookmarks/${existingArticle._id}`,
                {
                    method: "DELETE",
                    headers: getAuthHeaders()
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Unable to remove bookmark.");
            }

            savedArticles = data.bookmarks;
            bookmarkedUrls.delete(articleData.url);

            button.textContent = "☆ Save Article";
            button.classList.remove("bookmarked");

        } else {
            const response = await fetch(
                `${API_BASE}/api/auth/bookmarks`,
                {
                    method: "POST",
                    headers: getAuthHeaders(),
                    body: JSON.stringify(articleData)
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Unable to save bookmark.");
            }

            savedArticles = data.bookmarks;
            bookmarkedUrls.add(articleData.url);

            button.textContent = "★ Saved";
            button.classList.add("bookmarked");
        }

        displaySavedArticles();

    } catch (error) {
        console.error("Bookmark error:", error);
        alert(error.message);
    } finally {
        button.disabled = false;
    }
}


// LOAD BOOKMARKS FROM MONGODB
async function loadBookmarks() {
    if (!token || !user) {
        savedArticles = [];
        bookmarkedUrls.clear();
        displaySavedArticles();
        return;
    }

    try {
        const response = await fetch(
            `${API_BASE}/api/auth/bookmarks`,
            {
                method: "GET",
                headers: getAuthHeaders()
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Unable to load bookmarks.");
        }

        savedArticles = data.bookmarks || [];

        bookmarkedUrls = new Set(
            savedArticles.map(article => article.url)
        );

        displaySavedArticles();

    } catch (error) {
        console.error("Bookmark loading error:", error);
        savedContainer.innerHTML =
            "<p>Unable to load saved articles.</p>";
    }
}


// DISPLAY SAVED ARTICLES
function displaySavedArticles() {
    savedContainer.innerHTML = "";

    if (!token || !user) {
        savedContainer.innerHTML =
            "<p>Login to save and view your favourite articles.</p>";
        return;
    }

    if (savedArticles.length === 0) {
        savedContainer.innerHTML =
            "<p>You haven't saved any articles yet.</p>";
        return;
    }

    savedArticles.forEach(article => {
        const card = document.createElement("article");
        card.classList.add("news-card");

        if (article.image) {
            const image = document.createElement("img");
            image.src = article.image;
            image.alt = "Saved news image";
            image.onerror = () => image.style.display = "none";
            card.appendChild(image);
        }

        const content = document.createElement("div");
        content.classList.add("news-content");

        const source = document.createElement("span");
        source.classList.add("category");
        source.textContent = article.source || "News";

        const title = document.createElement("h3");
        title.textContent = article.title;

        const description = document.createElement("p");
        description.textContent =
            article.description || "No description available.";

        const link = document.createElement("a");
        link.href = article.url;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = "Read More";
        link.classList.add("read-more");
        link.addEventListener("click", () => {
    recordReadingHistory(article);
});

        const removeButton = document.createElement("button");
        removeButton.classList.add("bookmark-btn", "remove-bookmark");
        removeButton.textContent = "Remove Bookmark";

        removeButton.addEventListener("click", async () => {
            await removeBookmark(article._id);
        });

        content.append(
            source,
            title,
            description,
            link,
            removeButton
        );

        card.appendChild(content);
        savedContainer.appendChild(card);
    });
}


// REMOVE BOOKMARK FROM SAVED SECTION
async function removeBookmark(articleId) {
    try {
        const response = await fetch(
            `${API_BASE}/api/auth/bookmarks/${articleId}`,
            {
                method: "DELETE",
                headers: getAuthHeaders()
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Unable to remove bookmark.");
        }

        savedArticles = data.bookmarks;

        bookmarkedUrls = new Set(
            savedArticles.map(article => article.url)
        );

        displaySavedArticles();

        // Refresh visible news cards to update their buttons
        if (newsContainer) {
            const currentButtons = newsContainer.querySelectorAll(".bookmark-btn");
            currentButtons.forEach(button => {
                const card = button.closest(".news-card");
                const title = card?.querySelector("h3")?.textContent;

                if (title) {
                    const stillSaved = savedArticles.some(
                        article => article.title === title
                    );

                    if (!stillSaved) {
                        button.textContent = "☆ Save Article";
                        button.classList.remove("bookmarked");
                    }
                }
            });
        }

    } catch (error) {
        console.error("Remove bookmark error:", error);
        alert(error.message);
    }
}

// RECORD AN ARTICLE WHEN USER CLICKS READ MORE
async function recordReadingHistory(article) {
    if (!token || !user || !article.url || !article.title) {
        return;
    }

    const articleData = {
        title: article.title,
        description: article.description || "",
        url: article.url,
        image: article.urlToImage || article.image || "",
        source: article.source?.name || article.source || "Unknown",
        publishedAt: article.publishedAt || ""
    };

    try {
        const response = await fetch(
            `${API_BASE}/api/auth/reading-history`,
            {
                method: "POST",
                headers: getAuthHeaders(),
                body: JSON.stringify(articleData),
                keepalive: true
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Unable to record reading history.");
        }

        readingHistory = data.readingHistory || [];
        displayReadingHistory();

    } catch (error) {
        console.error("Reading history error:", error);
    }
}


// LOAD READING HISTORY FROM MONGODB
async function loadReadingHistory() {
    if (!token || !user) {
        readingHistory = [];
        displayReadingHistory();
        return;
    }

    try {
        const response = await fetch(
            `${API_BASE}/api/auth/reading-history`,
            {
                method: "GET",
                headers: getAuthHeaders()
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Unable to load reading history.");
        }

        readingHistory = data.readingHistory || [];
        displayReadingHistory();

    } catch (error) {
        console.error("Reading history loading error:", error);
        historyContainer.innerHTML =
            "<p>Unable to load reading history.</p>";
    }
}


// DISPLAY READING HISTORY
function displayReadingHistory() {
    historyContainer.innerHTML = "";

    if (!token || !user) {
        historyContainer.innerHTML =
            "<p>Login to view your reading history.</p>";
        return;
    }

    if (readingHistory.length === 0) {
        historyContainer.innerHTML =
            "<p>You haven't read any articles yet.</p>";
        return;
    }

    readingHistory.forEach(article => {
        const card = document.createElement("article");
        card.classList.add("news-card");

        if (article.image) {
            const image = document.createElement("img");
            image.src = article.image;
            image.alt = "Article image";
            image.onerror = () => image.style.display = "none";
            card.appendChild(image);
        }

        const content = document.createElement("div");
        content.classList.add("news-content");

        const source = document.createElement("span");
        source.classList.add("category");
        source.textContent = article.source || "News";

        const title = document.createElement("h3");
        title.textContent = article.title;

        const description = document.createElement("p");
        description.textContent =
            article.description || "No description available.";

        const link = document.createElement("a");
        link.href = article.url;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = "Read Again";
        link.classList.add("read-more");

        link.addEventListener("click", () => {
            recordReadingHistory(article);
        });

        const removeButton = document.createElement("button");
        removeButton.classList.add("bookmark-btn", "remove-bookmark");
        removeButton.textContent = "Remove from History";

        removeButton.addEventListener("click", async () => {
            await removeFromReadingHistory(article._id);
        });

        content.append(
            source,
            title,
            description,
            link,
            removeButton
        );

        card.appendChild(content);
        historyContainer.appendChild(card);
    });
}


// REMOVE ARTICLE FROM READING HISTORY
async function removeFromReadingHistory(articleId) {
    try {
        const response = await fetch(
            `${API_BASE}/api/auth/reading-history/${articleId}`,
            {
                method: "DELETE",
                headers: getAuthHeaders()
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Unable to remove article.");
        }

        readingHistory = data.readingHistory || [];
        displayReadingHistory();

    } catch (error) {
        console.error("Remove history error:", error);
        alert(error.message);
    }
}


// SEARCH NEWS
async function searchNews() {
    const query = searchInput.value.trim();

    if (!query) {
        loadPersonalizedNews();
        return;
    }

    try {
        newsHeading.textContent = "Search Results: " + query;
        newsContainer.innerHTML = "<p>Searching news...</p>";

        const response = await fetch(
            `${API_BASE}/api/news/search?q=${encodeURIComponent(query)}`
        );

        const data = await response.json();

        if (!response.ok || data.status !== "ok") {
            newsContainer.innerHTML = "<p>No news found.</p>";
            return;
        }

        displayNews(data.articles || []);

    } catch (error) {
        console.error(error);
        newsContainer.innerHTML = "<p>Unable to search news.</p>";
    }
}

searchButton.addEventListener("click", searchNews);

searchInput.addEventListener("keypress", function(event) {
    if (event.key === "Enter") {
        searchNews();
    }
});


// CATEGORY BUTTONS
const categoryButtons = document.querySelectorAll(
    ".category-container button"
);

categoryButtons.forEach(button => {
    button.addEventListener("click", function() {
        const category = button.textContent.toLowerCase();

        searchInput.value = "";
        fetchNews(category);
    });
});


// GET SELECTED INTERESTS
function getSelectedInterests() {
    const selectedInterests = [];

    interestCheckboxes.forEach(checkbox => {
        if (checkbox.checked) {
            selectedInterests.push(checkbox.value);
        }
    });

    return selectedInterests;
}


// SET CHECKBOXES
function setSelectedInterests(interests) {
    interestCheckboxes.forEach(checkbox => {
        checkbox.checked = interests.includes(checkbox.value);
    });
}


// SAVE USER PREFERENCES
savePreferencesButton.addEventListener("click", async function() {
    const selectedInterests = getSelectedInterests();

    if (selectedInterests.length === 0) {
        preferenceMessage.textContent =
            "Please select at least one interest.";
        return;
    }

    if (!token) {
        localStorage.setItem(
            "userInterests",
            JSON.stringify(selectedInterests)
        );

        preferenceMessage.textContent =
            "Preferences saved locally. Login to save them to your account.";

        loadPersonalizedNews();
        return;
    }

    try {
        preferenceMessage.textContent = "Saving preferences...";

        const response = await fetch(
            `${API_BASE}/api/auth/preferences`,
            {
                method: "PUT",
                headers: getAuthHeaders(),
                body: JSON.stringify({
                    interests: selectedInterests
                })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Unable to save preferences.");
        }

        localStorage.setItem(
            "userInterests",
            JSON.stringify(data.interests)
        );

        preferenceMessage.textContent =
            "Your preferences have been saved to your account!";

        loadPersonalizedNews();

    } catch (error) {
        console.error(error);
        preferenceMessage.textContent = error.message;
    }
});


// LOAD SAVED PREFERENCES
async function loadSavedPreferences() {
    const localInterests = JSON.parse(
        localStorage.getItem("userInterests") || "[]"
    );

    setSelectedInterests(localInterests);

    if (token) {
        try {
            const response = await fetch(
                `${API_BASE}/api/auth/preferences`,
                {
                    method: "GET",
                    headers: getAuthHeaders()
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Unable to load preferences.");
            }

            const savedInterests = data.interests || [];

            setSelectedInterests(savedInterests);

            localStorage.setItem(
                "userInterests",
                JSON.stringify(savedInterests)
            );

        } catch (error) {
            console.error("Preference loading error:", error);

            if (preferenceMessage) {
                preferenceMessage.textContent =
                    "Could not load account preferences. Showing local preferences.";
            }
        }
    }
}


// LOAD PERSONALIZED NEWS
async function loadPersonalizedNews() {
    const savedInterests = getSelectedInterests();

    const categories = savedInterests.length > 0
        ? savedInterests
        : ["technology"];

    newsHeading.textContent = "Recommended News For You";

    newsContainer.innerHTML =
        "<p>Loading your personalized news...</p>";

    try {
        const responses = await Promise.all(
            categories.map(category =>
                fetch(
                    `${API_BASE}/api/news?category=${encodeURIComponent(category)}`
                )
            )
        );

        const results = await Promise.all(
            responses.map(response => response.json())
        );

        const articles = results
            .filter(result => result.status === "ok")
            .flatMap(result => result.articles || []);

        const uniqueArticles = [
            ...new Map(
                articles.map(article => [article.url, article])
            ).values()
        ];

        displayNews(uniqueArticles);

    } catch (error) {
        console.error(error);

        newsContainer.innerHTML =
            "<p>Unable to load personalized news.</p>";
    }
}


// USER LOGIN STATUS AND LOGOUT
if (authStatus) {
    if (token && user) {
        authStatus.textContent = "";

        const welcome = document.createElement("span");
        welcome.textContent = `Welcome, ${user.name}!`;

        const logoutButton = document.createElement("button");
        logoutButton.textContent = "Logout";
        logoutButton.id = "logoutButton";

        logoutButton.addEventListener("click", function() {
            localStorage.removeItem("token");
            localStorage.removeItem("user");
            localStorage.removeItem("userInterests");

            window.location.href = "login.html";
        });

        authStatus.append(welcome, logoutButton);

    } else {
        authStatus.innerHTML = `
            <a href="login.html">Login</a> |
            <a href="signup.html">Sign Up</a>
        `;
    }
}


// START APPLICATION
async function startApplication() {
    await loadSavedPreferences();
    await loadBookmarks();
    await loadReadingHistory();
    await loadPersonalizedNews();
}

startApplication();