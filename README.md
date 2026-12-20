# FIBLY — Learn. Connect. Build.

**"Your first step into Firebase development."**

FIBLY is a beginner-friendly educational website built specifically for college students and first-time web developers. Using only **HTML5, CSS3, Vanilla JavaScript, and the Firebase Modular Web SDK**, FIBLY teaches how to connect a frontend website to Firebase Cloud Firestore and Authentication—with full **English** and **தமிழ் (Tamil)** language switching.

---

## Project Structure

```text
fibly/
│
├── index.html   # Page layout, sections, and student demo UI
├── style.css    # Clean white + soft purple/blue responsive styling
├── script.js    # Firebase config, Firestore CRUD, Auth bonus, and English/Tamil i18n
└── README.md    # Beginner setup & deployment guide
```

---

## 1. How to Download the Project

### Option A: Download as ZIP (Easiest)
1. Open the repository page on GitHub (or your project folder).
2. Click the green **Code** button → **Download ZIP**.
3. Right-click the downloaded `.zip` file and extract it to a folder named `fibly`.

### Option B: Clone with Git
```bash
git clone https://github.com/YOUR_USERNAME/fibly.git
cd fibly
```

---

## 2. How to Open It in VS Code

1. Download and install **Visual Studio Code** from [code.visualstudio.com](https://code.visualstudio.com/).
2. Open VS Code.
3. Click **File → Open Folder...** and select the `fibly` folder containing `index.html`, `style.css`, `script.js`, and `README.md`.
4. (Recommended) Install the **Live Server** extension by Ritwick Dey from the VS Code Extensions tab (`Ctrl+Shift+X`).

---

## 3. How to Configure Firebase

1. Go to [Firebase Console](https://console.firebase.google.com/) and sign in with your Google account.
2. Click **Create a project** (e.g., `fibly-student-demo`). You can turn Google Analytics off for quicker setup.
3. Inside your project overview, click the **Web (`</>`)** icon to register a web app (nickname: `fibly-web`).
4. Copy the `firebaseConfig` object shown by Firebase.
5. Open `script.js` in VS Code and find **Section 1: FIREBASE CONFIGURATION**.
6. Replace the placeholder values (`YOUR_API_KEY`, `YOUR_PROJECT_ID`, etc.) with your real Firebase config:

```javascript
const firebaseConfig = {
  apiKey: "AIzaSy...",
  authDomain: "your-project-id.firebaseapp.com",
  projectId: "your-project-id",
  storageBucket: "your-project-id.firebasestorage.app",
  messagingSenderId: "123456789012",
  appId: "1:123456789012:web:abcdef123456"
};
```

> **Security Reminder:** Never put private Firebase Admin SDK service-account JSON keys into frontend code. The `firebaseConfig` object above only contains public project identifiers.

---

## 4. How to Run the Website Locally

Because `script.js` uses JavaScript ES Modules (`<script type="module">`), you **must** run the site through a local web server instead of double-clicking `index.html` (`file://`).

### Option A: VS Code Live Server (Recommended)
1. Open `index.html` in VS Code.
2. Click **Go Live** in the bottom-right status bar (or right-click `index.html` → **Open with Live Server**).
3. Your browser opens at `http://127.0.0.1:5500` or `http://localhost:5500`.

### Option B: Python Built-in Server
If Python is installed, open a terminal inside the `fibly` folder and run:
```bash
python -m http.server 8000
```
Then visit `http://localhost:8000`.

> **Tip:** Before configuring Firebase, you can still explore the UI and toggle **Enable Local UI Preview** in the Student Registration Demo to test validation and table updates in your browser.

---

## 5. How to Create a GitHub Repository

1. Sign in at [github.com](https://github.com/).
2. Click the **+** icon in the top-right corner → **New repository**.
3. Enter a repository name such as `fibly-firebase-app`.
4. Keep the repository **Public** (required for free GitHub Pages on standard free accounts).
5. Leave **Add a README file** unchecked (you already have `README.md` in your folder).
6. Click **Create repository**.

---

## 6. How to Push the Project to GitHub

Open the VS Code terminal (`Ctrl+\``) inside your `fibly` folder and run:

```bash
git init
git add index.html style.css script.js README.md
git commit -m "Build FIBLY beginner Firebase learning website"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/fibly-firebase-app.git
git push -u origin main
```

*(Alternatively, on the new GitHub repository page, you can click **uploading an existing file** and drag-and-drop `index.html`, `style.css`, `script.js`, and `README.md`.)*

---

## 7. How to Deploy Using GitHub Pages

1. Open your repository on GitHub and click **Settings**.
2. In the left sidebar, click **Pages**.
3. Under **Build and deployment → Source**, select **Deploy from a branch**.
4. Under **Branch**, select `main` and `/ (root)`, then click **Save**.
5. Wait 1–2 minutes and refresh the page. GitHub will display your live website URL:
   `https://YOUR_USERNAME.github.io/fibly-firebase-app/`
6. **Connect Firebase with your deployed site:**
   - Open Firebase Console → **Authentication → Settings → Authorized domains**.
   - Click **Add domain** and enter `YOUR_USERNAME.github.io` (do not include `https://` or paths).

---

## 8. How to Configure Firestore Security Rules

1. In Firebase Console, go to **Build → Firestore Database → Create database** (choose a nearby region and start in **Production mode**).
2. In **Build → Authentication → Sign-in method**, enable **Email/Password** and/or **Anonymous** so students can authenticate via the **Auth Bonus** section.
3. Open **Firestore Database → Rules** and replace the default rules with these validated prototype rules:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function isAuthenticated() {
      return request.auth != null;
    }

    function isValidStudent(data) {
      return data.keys().hasOnly(['name', 'registerNumber', 'department', 'email', 'createdAt'])
        && data.name is string && data.name.size() >= 2 && data.name.size() <= 80
        && data.registerNumber is string && data.registerNumber.size() >= 3 && data.registerNumber.size() <= 20
        && data.department is string && data.department.size() >= 2 && data.department.size() <= 20
        && data.email is string && data.email.matches('^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$');
    }

    match /students/{studentId} {
      allow read, delete: if isAuthenticated();
      allow create: if isAuthenticated() && isValidStudent(request.resource.data);
      allow update: if false;
    }
  }
}
```

4. Click **Publish**.

### Why not `allow read, write: if true;`?
Allowing unrestricted read and write access (`if true`) lets anyone on the internet read your users' emails, overwrite your database, or spam thousands of documents into your Firebase quota. Requiring `request.auth != null` and validating every field's name, type, and length keeps your student project safe.

> **Prototype Notice:** These prototype rules are designed to keep your student demo data safe using authentication checks and strict field validation. Always review and tighten ownership rules (for example, storing `uid` and checking `request.auth.uid == resource.data.uid`) before launching a public production app.
