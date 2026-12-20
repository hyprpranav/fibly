// ============================================================================
// FIBLY — Learn. Connect. Build.
// Vanilla JavaScript (ES Module) + Firebase Modular Web SDK (v13.5.1)
// ============================================================================

import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";
import {
  getFirestore,
  collection,
  addDoc,
  getDocs,
  deleteDoc,
  doc,
  query,
  orderBy,
  limit,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInAnonymously,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

// ============================================================================
// 1. FIREBASE CONFIGURATION (PASTE YOUR OWN CONFIG HERE)
// ============================================================================
// Where to get this:
// 1. Open https://console.firebase.google.com/
// 2. Select your project -> Project Settings (gear icon) -> Your apps -> Web app
// 3. Copy the "firebaseConfig" object and replace the placeholder values below.
//
// SECURITY NOTE:
// - Web firebaseConfig values are public client identifiers (safe in frontend).
// - NEVER paste Admin SDK service account JSON private keys in frontend code!
// - Always protect your database using proper Firestore Security Rules.
// ============================================================================
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT_ID.firebasestorage.app",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId: "YOUR_APP_ID"
};

// Check whether the student has replaced placeholder values with real config
function isFirebaseConfigured(config) {
  const requiredFields = ["apiKey", "authDomain", "projectId", "appId"];
  return requiredFields.every((key) => {
    const val = (config[key] || "").trim();
    return val.length > 0 && !val.includes("YOUR_");
  });
}

// Initialize Firebase only if real configuration values are present
let app = null;
let db = null;
let auth = null;
let firebaseInitError = null;
const configured = isFirebaseConfigured(firebaseConfig);

if (configured) {
  try {
    app = initializeApp(firebaseConfig);
    db = getFirestore(app);
    auth = getAuth(app);
  } catch (err) {
    firebaseInitError = err;
    console.error("Firebase initialization error:", err);
  }
}

// ============================================================================
// 2. APPLICATION STATE
// ============================================================================
const STORAGE_KEYS = {
  lang: "fibly_lang",
  currentStep: "fibly_current_step",
  completedSteps: "fibly_completed_steps",
  localPreviewStudents: "fibly_local_students"
};

let currentLang = localStorage.getItem(STORAGE_KEYS.lang) === "ta" ? "ta" : "en";
let currentStepIndex = Math.min(
  7,
  Math.max(0, Number(localStorage.getItem(STORAGE_KEYS.currentStep) || 0))
);
let completedSteps = loadCompletedSteps();
let expandedLearnIds = new Set([1]); // Open topic 1 by default for beginners
let localPreviewEnabled = false;
let currentAuthUser = null;
let loadedStudents = [];

function loadCompletedSteps() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEYS.completedSteps) || "[]");
    return new Set(Array.isArray(raw) ? raw : []);
  } catch {
    return new Set();
  }
}

function saveCompletedSteps() {
  localStorage.setItem(STORAGE_KEYS.completedSteps, JSON.stringify([...completedSteps]));
}

// ============================================================================
// 3. TRANSLATIONS (ENGLISH & TAMIL)
// ============================================================================
const TRANSLATIONS = {
  en: {
    navBadge: "EDU",
    navHome: "Home",
    navLearn: "Learn",
    navGuide: "Step Guide",
    navDemo: "Student Demo",
    navAuth: "Auth Bonus",

    statusChecking: "Checking...",
    statusConnected: "Firebase Connected",
    statusNotConfigured: "Not Configured",
    statusError: "Connection Error",
    statusPreviewMode: "Local UI Preview",

    heroPill: "Built for College Students & Beginners",
    heroTagline: "Learn. Connect. Build.",
    heroSubtitle: '"Your first step into Firebase development."',
    heroDesc:
      "Master Firebase step by step using plain HTML, CSS, and JavaScript. No complex frameworks—just clear concepts, guided setup, and a real Cloud Firestore student demo.",
    getStartedBtn: "Get Started",
    openGuideBtn: "8-Step Setup Guide",
    tryDemoBtn: "Try Student Demo",

    homeCard1Tag: "01 · Fundamentals",
    homeCard1Title: "Learn Firebase",
    homeCard1Desc:
      "Understand Firestore, Authentication, Hosting, and Firebase Console in simple English or Tamil with real student examples.",
    homeCard1Cta: "Explore 7 Topics →",

    homeCard2Tag: "02 · Integration",
    homeCard2Title: "Connect Your Website",
    homeCard2Desc:
      "Follow 8 interactive steps—from creating a Firebase project and pasting your config to deploying on GitHub Pages.",
    homeCard2Cta: "Start Step-by-Step →",

    homeCard3Tag: "03 · Live Sandbox",
    homeCard3Title: "Test Your Firebase Connection",
    homeCard3Desc:
      "Verify your Firebase SDK setup in one click and test saving, viewing, and deleting student records in Cloud Firestore.",
    homeCard3Cta: "Run Connection Test →",

    dashProgressLabel: "Tutorial Progress",
    dashCompletedLabel: "Steps Completed",
    dashFirebaseLabel: "Firebase Status",
    dashStudentsLabel: "Loaded Students",
    dashStepFormat: (step, total) => `Step ${step} / ${total}`,

    learnEyebrow: "BEGINNER CONCEPTS",
    learnTitle: "Firebase Learning Hub",
    learnSubtitle: "Click any card below to expand simple explanations and real-world student examples.",
    expandAllBtn: "Expand All",
    collapseAllBtn: "Collapse All",
    exampleLabel: "Real-World Student Example",

    guideEyebrow: "INTERACTIVE TUTORIAL",
    guideTitle: "Step-by-Step Firebase Connection Guide",
    guideSubtitle:
      "Follow these 8 steps in order to connect your HTML, CSS, and JavaScript website to Firebase and deploy it on GitHub Pages.",
    progressStepFormat: (step, total) => `Step ${step} of ${total}`,
    stepBadgeFormat: (step) => `STEP ${step}`,
    stepPillFormat: (step) => `Step ${step}`,
    markCompleteBtn: "Mark Step Complete",
    stepCompletedBtn: "✓ Completed",
    prevStepBtn: "← Previous Step",
    nextStepBtn: "Next Step →",
    finishGuideHint: "You reached the final step! Try the Student Demo below.",
    copyCodeBtn: "Copy Code",
    copiedBtn: "Copied!",

    testerHeading: "Live Firebase Connection Check",
    testerSubtext:
      "Click the button below to verify your Firebase configuration and Cloud Firestore connection.",
    testConnectionBtn: "Test Firebase Connection",
    testingConnection: "Testing connection to Cloud Firestore...",
    testPlaceholderError:
      "Firebase is not configured yet. Placeholder values are still in script.js. Follow Steps 1–6 and paste your own firebaseConfig object.",
    testInitError: "Firebase failed to initialize. Check your firebaseConfig values in script.js.",
    testSuccessMsg:
      "Success! Connected to Firebase project ({projectId}) and Cloud Firestore is reachable.",
    testPermissionWarn:
      "Connected to Firebase project ({projectId})! Note: Firestore returned permission-denied because your Security Rules require login—try signing in via the Auth Bonus section below.",
    testFailPrefix: "Connection failed:",

    demoEyebrow: "HANDS-ON PRACTICE",
    demoTitle: "Student Registration Demo",
    demoSubtitle: "Practice saving, viewing, and deleting student records using Firebase Cloud Firestore.",
    demoModeChecking: "Checking Firebase mode...",
    demoModeLive: "Live Cloud Firestore",
    demoModePreview: "Local Preview Mode (Browser Only)",
    demoModeUnconfigured: "Firebase Config Required",

    placeholderBannerTitle: "Firebase config not added yet!",
    placeholderBannerBody:
      "Paste your Firebase project keys in script.js to store records in live Cloud Firestore. Want to test the UI right now before setting up Firebase?",
    localPreviewToggleLabel: "Enable Local UI Preview",

    formCardTitle: "Register a New Student",
    formCardDesc: "Fill out all four fields below and click Register Student to save to Cloud Firestore.",
    labelStudentName: "Student Name",
    placeholderStudentName: "e.g., Ananya Sharma",
    labelRegisterNumber: "Register Number",
    placeholderRegisterNumber: "e.g., 22CS101",
    labelDepartment: "Department",
    deptPlaceholder: "Select Department",
    deptCSE: "Computer Science (CSE)",
    deptIT: "Information Technology (IT)",
    deptECE: "Electronics & Communication (ECE)",
    deptEEE: "Electrical & Electronics (EEE)",
    deptMECH: "Mechanical Engineering (MECH)",
    deptCIVIL: "Civil Engineering (CIVIL)",
    deptAIDS: "AI & Data Science (AI&DS)",
    labelEmail: "Email",
    placeholderEmail: "e.g., ananya@college.edu",
    registerStudentBtn: "Register Student",

    tableCardTitle: "Registered Students",
    tableCardDesc: 'Records stored in the "students" Firestore collection.',
    viewStudentsBtn: "View Students",
    deleteStudentBtn: "Delete Student",
    thName: "Student Name",
    thRegNo: "Register No",
    thDept: "Department",
    thEmail: "Email",
    thAction: "Action",
    emptyTableText: 'Click "View Students" to load records or register a new student.',
    noStudentsFound: "No students registered yet. Add the first student using the form!",

    valNameError: "Please enter a valid student name (at least 2 characters).",
    valRegNoError: "Please enter a valid register number (3–20 letters/numbers).",
    valDeptError: "Please select a department.",
    valEmailError: "Please enter a valid email address.",

    demoNeedConfigError:
      'Firebase is not configured in script.js yet. Paste your Firebase keys or toggle "Enable Local UI Preview" above to practice the UI.',
    registeringStudent: "Saving student record...",
    registerSuccessFirestore: "Student registered successfully in Cloud Firestore!",
    registerSuccessLocal: "Student saved in Local UI Preview! (Add Firebase config to save in Cloud Firestore.)",
    loadingStudents: "Loading student records...",
    loadedStudentsCount: (n) => `Loaded ${n} student record(s).`,
    deleteSuccessMsg: "Student record deleted successfully.",
    firestoreAuthHint:
      "Permission denied by Firestore Security Rules. Sign in using the Optional Auth Bonus section below or review Step 6 rules.",
    operationFailed: "Operation failed:",

    authEyebrow: "OPTIONAL LEARNING MODULE",
    authTitle: "Bonus: Firebase Authentication",
    authSubtitle:
      "Authentication is optional for the basic demo above. Use this bonus section to learn how student login protects your Firestore database.",
    authSignedOut: "Not Signed In",
    authSignedInAs: (label) => `Signed in: ${label}`,
    authEmailLabel: "Student Login Email",
    authEmailPlaceholder: "student@college.edu",
    authPasswordLabel: "Password (min 6 characters)",
    authSignUpBtn: "Create Account",
    authSignInBtn: "Sign In",
    authAnonBtn: "Guest Sign-In",
    authSignOutBtn: "Sign Out",
    authCodeTitle: "How Modular Auth Works",
    authCodeDesc:
      'When Authentication is enabled in Firebase Console, signed-in users get a unique user ID (uid). Your Firestore Security Rules can check "request.auth != null" so strangers cannot write to your database.',
    authNeedConfig: "Configure Firebase in script.js first to test live Firebase Authentication.",
    authInputError: "Enter a valid email and a password of at least 6 characters.",
    authCreateSuccess: "Account created and signed in!",
    authSignInSuccess: "Signed in successfully!",
    authAnonSuccess: "Signed in as an anonymous guest user!",
    authSignOutSuccess: "Signed out successfully.",

    footerNote: "Built with HTML5, CSS3, Vanilla JavaScript & Firebase Modular Web SDK for students."
  },

  ta: {
    navBadge: "கல்வி",
    navHome: "முகப்பு",
    navLearn: "கற்றுக்கொள்",
    navGuide: "வழிகாட்டி",
    navDemo: "மாணவர் டெமோ",
    navAuth: "உள்நுழைவு பாடம்",

    statusChecking: "சரிபார்க்கிறது...",
    statusConnected: "Firebase இணைக்கப்பட்டது",
    statusNotConfigured: "அமைக்கப்படவில்லை",
    statusError: "இணைப்புப் பிழை",
    statusPreviewMode: "உள்ளூர் முன்னோட்டம்",

    heroPill: "கல்லூரி மாணவர்கள் மற்றும் தொடக்கநிலை கற்பவர்களுக்காக",
    heroTagline: "கற்றுக்கொள். இணைந்திடு. உருவாக்கு.",
    heroSubtitle: '"Firebase வளர்ச்சியில் உங்கள் முதல் அடி."',
    heroDesc:
      "சாதாரண HTML, CSS மற்றும் JavaScript கொண்டு Firebase-ஐ படிப்படியாகக் கற்றுக்கொள்ளுங்கள். சிக்கலான ஃபிரேம்வொர்க்குகள் இல்லை—தெளிவான விளக்கங்கள், வழிகாட்டுதல் மற்றும் Cloud Firestore மாணவர் டெமோ மட்டுமே.",
    getStartedBtn: "தொடங்குங்கள்",
    openGuideBtn: "8-படி வழிகாட்டி",
    tryDemoBtn: "மாணவர் டெமோவை முயற்சிக்கவும்",

    homeCard1Tag: "01 · அடிப்படைகள்",
    homeCard1Title: "Firebase கற்றுக்கொள்ளுங்கள்",
    homeCard1Desc:
      "Firestore, Authentication, Hosting மற்றும் Firebase Console ஆகியவற்றை எளிய தமிழில் உண்மையான மாணவர் உதாரணங்களுடன் புரிந்துகொள்ளுங்கள்.",
    homeCard1Cta: "7 தலைப்புகளைப் பார்க்க →",

    homeCard2Tag: "02 · இணைப்பு",
    homeCard2Title: "உங்கள் இணையதளத்தை இணைக்கவும்",
    homeCard2Desc:
      "Firebase திட்டத்தை உருவாக்குவது முதல் GitHub Pages-இல் வெளியிடுவது வரை 8 செயல்முறை படிகளைப் பின்பற்றுங்கள்.",
    homeCard2Cta: "படிப்படியாகத் தொடங்க →",

    homeCard3Tag: "03 · நேரடி சோதனை",
    homeCard3Title: "உங்கள் Firebase இணைப்பைச் சோதிக்கவும்",
    homeCard3Desc:
      "ஒரே கிளிக்கில் உங்கள் Firebase SDK அமைப்பைச் சரிபார்த்து Cloud Firestore-இல் மாணவர் தரவுகளைச் சேமித்துப் பாருங்கள்.",
    homeCard3Cta: "இணைப்பைச் சோதிக்கவும் →",

    dashProgressLabel: "பயிற்சி முன்னேற்றம்",
    dashCompletedLabel: "முடித்த படிகள்",
    dashFirebaseLabel: "Firebase நிலை",
    dashStudentsLabel: "ஏற்றப்பட்ட மாணவர்கள்",
    dashStepFormat: (step, total) => `படி ${step} / ${total}`,

    learnEyebrow: "அடிப்படைக் கருத்துகள்",
    learnTitle: "Firebase கற்றல் மையம்",
    learnSubtitle: "எளிய விளக்கங்கள் மற்றும் மாணவர் உதாரணங்களைப் பார்க்க கீழே உள்ள அட்டைகளைக் கிளிக் செய்யவும்.",
    expandAllBtn: "அனைத்தையும் விரிவாக்கு",
    collapseAllBtn: "அனைத்தையும் சுருக்கு",
    exampleLabel: "உண்மையான மாணவர் உதாரணம்",

    guideEyebrow: "செயல்முறை பயிற்சி",
    guideTitle: "படிப்படியான Firebase இணைப்பு வழிகாட்டி",
    guideSubtitle:
      "உங்கள் HTML, CSS மற்றும் JavaScript இணையதளத்தை Firebase உடன் இணைத்து GitHub Pages-இல் வெளியிட இந்த 8 படிகளைப் பின்பற்றுங்கள்.",
    progressStepFormat: (step, total) => `${total} படிகளில் படி ${step}`,
    stepBadgeFormat: (step) => `படி ${step}`,
    stepPillFormat: (step) => `படி ${step}`,
    markCompleteBtn: "படியை முடித்ததாகக் குறி",
    stepCompletedBtn: "✓ முடிக்கப்பட்டது",
    prevStepBtn: "← முந்தைய படி",
    nextStepBtn: "அடுத்த படி →",
    finishGuideHint: "இறுதிப் படியை அடைந்துவிட்டீர்கள்! கீழே உள்ள மாணவர் டெமோவை முயற்சிக்கவும்.",
    copyCodeBtn: "குறியீட்டை நகலெடு",
    copiedBtn: "நகலெடுக்கப்பட்டது!",

    testerHeading: "நேரடி Firebase இணைப்புச் சோதனை",
    testerSubtext:
      "உங்கள் Firebase அமைப்பு மற்றும் Cloud Firestore இணைப்பைச் சரிபார்க்க கீழே உள்ள பொத்தானைக் கிளிக் செய்யவும்.",
    testConnectionBtn: "Test Firebase Connection",
    testingConnection: "Cloud Firestore உடன் இணைப்பைச் சோதிக்கிறது...",
    testPlaceholderError:
      "Firebase இன்னும் அமைக்கப்படவில்லை. script.js கோப்பில் மாதிரி மதிப்புகளே உள்ளன. படிகள் 1–6 ஐப் பின்பற்றி உங்கள் firebaseConfig மதிப்புகளை ஒட்டவும்.",
    testInitError: "Firebase தொடங்குவதில் பிழை. script.js-இல் உள்ள உங்கள் firebaseConfig மதிப்புகளைச் சரிபார்க்கவும்.",
    testSuccessMsg:
      "வெற்றி! Firebase திட்டம் ({projectId}) உடன் இணைக்கப்பட்டது மற்றும் Cloud Firestore செயல்படுகிறது.",
    testPermissionWarn:
      "Firebase திட்டம் ({projectId}) உடன் இணைக்கப்பட்டது! குறிப்பு: உங்கள் Security Rules உள்நுழைவைக் கேட்பதால் Firestore அனுமதி மறுத்தது—கீழே உள்ள Auth Bonus பகுதியில் உள்நுழைந்து பார்க்கவும்.",
    testFailPrefix: "இணைப்பு தோல்வியடைந்தது:",

    demoEyebrow: "செய்முறைப் பயிற்சி",
    demoTitle: "மாணவர் பதிவு டெமோ",
    demoSubtitle: "Firebase Cloud Firestore பயன்படுத்தி மாணவர் பதிவுகளைச் சேமித்து, பார்த்து மற்றும் நீக்கிப் பழகுங்கள்.",
    demoModeChecking: "Firebase நிலையைச் சரிபார்க்கிறது...",
    demoModeLive: "நேரடி Cloud Firestore",
    demoModePreview: "உள்ளூர் முன்னோட்ட முறை (உலாவி மட்டும்)",
    demoModeUnconfigured: "Firebase அமைப்பு தேவை",

    placeholderBannerTitle: "Firebase config இன்னும் சேர்க்கப்படவில்லை!",
    placeholderBannerBody:
      "நேரடி Cloud Firestore-இல் தரவைச் சேமிக்க script.js-இல் உங்கள் Firebase விசைகளை ஒட்டவும். இப்போது UI-ஐ மட்டும் சோதித்துப் பார்க்க வேண்டுமா?",
    localPreviewToggleLabel: "உள்ளூர் UI முன்னோட்டத்தை இயக்கு",

    formCardTitle: "புதிய மாணவரைப் பதிவு செய்யவும்",
    formCardDesc: "கீழே உள்ள நான்கு புலங்களையும் நிரப்பி, Cloud Firestore-இல் சேமிக்க பதிவு பொத்தானைக் கிளிக் செய்யவும்.",
    labelStudentName: "மாணவர் பெயர்",
    placeholderStudentName: "எ.கா., அனன்யா சர்மா",
    labelRegisterNumber: "பதிவு எண்",
    placeholderRegisterNumber: "எ.கா., 22CS101",
    labelDepartment: "துறை",
    deptPlaceholder: "துறையைத் தேர்ந்தெடுக்கவும்",
    deptCSE: "கணினி அறிவியல் (CSE)",
    deptIT: "தகவல் தொழில்நுட்பம் (IT)",
    deptECE: "மின்னணு மற்றும் தொடர்பு (ECE)",
    deptEEE: "மின் மற்றும் மின்னணு (EEE)",
    deptMECH: "இயந்திரவியல் பொறியியல் (MECH)",
    deptCIVIL: "கட்டிடப் பொறியியல் (CIVIL)",
    deptAIDS: "செயற்கை நுண்ணறிவு & தரவு அறிவியல் (AI&DS)",
    labelEmail: "மின்னஞ்சல்",
    placeholderEmail: "எ.கா., ananya@college.edu",
    registerStudentBtn: "Register Student (பதிவு செய்)",

    tableCardTitle: "பதிவு செய்யப்பட்ட மாணவர்கள்",
    tableCardDesc: '"students" என்ற Firestore தொகுப்பில் சேமிக்கப்பட்ட பதிவுகள்.',
    viewStudentsBtn: "View Students (மாணவர்களைப் பார்)",
    deleteStudentBtn: "Delete Student (நீக்கு)",
    thName: "மாணவர் பெயர்",
    thRegNo: "பதிவு எண்",
    thDept: "துறை",
    thEmail: "மின்னஞ்சல்",
    thAction: "செயல்",
    emptyTableText: 'பதிவுகளைப் பார்க்க "View Students" பொத்தானை அழுத்தவும் அல்லது புதிய மாணவரைப் பதிவு செய்யவும்.',
    noStudentsFound: "இன்னும் எந்த மாணவரும் பதிவு செய்யப்படவில்லை. படிவத்தைப் பயன்படுத்தி முதல் மாணவரைச் சேர்க்கவும்!",

    valNameError: "சரியான மாணவர் பெயரை உள்ளிடவும் (குறைந்தது 2 எழுத்துகள்).",
    valRegNoError: "சரியான பதிவு எண்ணை உள்ளிடவும் (3–20 எழுத்துகள்/எண்கள்).",
    valDeptError: "ஒரு துறையைத் தேர்ந்தெடுக்கவும்.",
    valEmailError: "சரியான மின்னஞ்சல் முகவரியை உள்ளிடவும்.",

    demoNeedConfigError:
      'script.js-இல் Firebase இன்னும் அமைக்கப்படவில்லை. உங்கள் Firebase விசைகளை ஒட்டவும் அல்லது மேலே உள்ள "உள்ளூர் UI முன்னோட்டத்தை இயக்கு" என்பதை இயக்கவும்.',
    registeringStudent: "மாணவர் பதிவைச் சேமிக்கிறது...",
    registerSuccessFirestore: "மாணவர் Cloud Firestore-இல் வெற்றிகரமாகப் பதிவு செய்யப்பட்டார்!",
    registerSuccessLocal: "உள்ளூர் முன்னோட்டத்தில் மாணவர் சேமிக்கப்பட்டார்! (Cloud Firestore-இல் சேமிக்க Firebase config சேர்க்கவும்.)",
    loadingStudents: "மாணவர் பதிவுகளை ஏற்றுகிறது...",
    loadedStudentsCount: (n) => `${n} மாணவர் பதிவு(கள்) ஏற்றப்பட்டன.`,
    deleteSuccessMsg: "மாணவர் பதிவு வெற்றிகரமாக நீக்கப்பட்டது.",
    firestoreAuthHint:
      "Firestore Security Rules அனுமதி மறுத்தது. கீழே உள்ள Optional Auth Bonus பகுதியில் உள்நுழையவும் அல்லது படி 6 விதிகளைப் பார்க்கவும்.",
    operationFailed: "செயல்பாடு தோல்வியடைந்தது:",

    authEyebrow: "விருப்பக் கற்றல் தொகுதி",
    authTitle: "கூடுதல் பாடம்: Firebase Authentication",
    authSubtitle:
      "மேலே உள்ள அடிப்படை டெமோவுக்கு உள்நுழைவு கட்டாயமில்லை. மாணவர் உள்நுழைவு உங்கள் Firestore தரவுத்தளத்தை எவ்வாறு பாதுகாக்கிறது என்பதை அறிய இதைப் பயன்படுத்தவும்.",
    authSignedOut: "உள்நுழையவில்லை",
    authSignedInAs: (label) => `உள்நுழைந்தவர்: ${label}`,
    authEmailLabel: "மாணவர் உள்நுழைவு மின்னஞ்சல்",
    authEmailPlaceholder: "student@college.edu",
    authPasswordLabel: "கடவுச்சொல் (குறைந்தது 6 எழுத்துகள்)",
    authSignUpBtn: "கணக்கு உருவாக்கு",
    authSignInBtn: "உள்நுழை",
    authAnonBtn: "விருந்தினர் உள்நுழைவு",
    authSignOutBtn: "வெளியேறு",
    authCodeTitle: "Modular Auth எவ்வாறு செயல்படுகிறது",
    authCodeDesc:
      'Firebase Console-இல் Authentication இயக்கப்படும்போது, உள்நுழைந்த பயனர்களுக்கு தனித்துவமான ID (uid) கிடைக்கும். உங்கள் Firestore Security Rules-இல் "request.auth != null" எனச் சரிபார்த்து வெளிநபர்கள் தரவை மாற்றுவதைத் தடுக்கலாம்.',
    authNeedConfig: "நேரடி Firebase Authentication-ஐச் சோதிக்க முதலில் script.js-இல் Firebase-ஐ அமைக்கவும்.",
    authInputError: "சரியான மின்னஞ்சல் மற்றும் குறைந்தது 6 எழுத்துகள் கொண்ட கடவுச்சொல்லை உள்ளிடவும்.",
    authCreateSuccess: "கணக்கு உருவாக்கப்பட்டு உள்நுழைந்தது!",
    authSignInSuccess: "வெற்றிகரமாக உள்நுழைந்துவிட்டீர்கள்!",
    authAnonSuccess: "விருந்தினர் பயனராக உள்நுழைந்துவிட்டீர்கள்!",
    authSignOutSuccess: "வெற்றிகரமாக வெளியேறிவிட்டீர்கள்.",

    footerNote: "மாணவர்களுக்காக HTML5, CSS3, Vanilla JavaScript & Firebase Modular Web SDK கொண்டு உருவாக்கப்பட்டது."
  }
};

// ============================================================================
// 4. LEARNING HUB TOPICS (7 TOPICS IN ENGLISH & TAMIL)
// ============================================================================
const LEARN_TOPICS = [
  {
    id: 1,
    en: {
      title: "What is Firebase?",
      explanation:
        "Firebase is a cloud platform built by Google that gives your website ready-made backend features—like a database, user login, and free website hosting—so you don't have to build a server from scratch.",
      example:
        "Imagine building a college symposium registration site with HTML, CSS, and JS. Normally you need Node.js, a server, and MySQL. With Firebase, your frontend connects directly to Google's cloud backend in minutes!"
    },
    ta: {
      title: "Firebase என்றால் என்ன?",
      explanation:
        "Firebase என்பது Google உருவாக்கிய ஒரு கிளவுட் தளமாகும். தரவுத்தளம் (Database), பயனர் உள்நுழைவு (Login), மற்றும் இலவச வெப்சைட் ஹோஸ்டிங் போன்ற Backend வசதிகளை சர்வர் எழுதாமலேயே உங்கள் இணையதளத்திற்குத் தருகிறது.",
      example:
        "உங்கள் கல்லூரி நிகழ்ச்சிக்கு HTML, CSS, JS-இல் ஒரு பதிவு தளம் உருவாக்குகிறீர்கள் என வைத்துக்கொள்வோம். சாதாரணமாக தனியாக சர்வர் மற்றும் SQL தேவைப்படும். ஆனால் Firebase மூலம் உங்கள் Frontend நேரடியாக Google கிளவுடுடன் இணைந்துவிடும்!"
    }
  },
  {
    id: 2,
    en: {
      title: "Why do developers use Firebase?",
      explanation:
        "Developers and students love Firebase because it saves weeks of backend setup, updates data in real time, scales automatically, and offers a generous free Spark Plan for learning and hackathons.",
      example:
        "During a 24-hour college hackathon, your team can focus 100% on UI/UX and features while Firebase handles storing user profiles, login security, and live leaderboards."
    },
    ta: {
      title: "டெவலப்பர்கள் ஏன் Firebase-ஐப் பயன்படுத்துகிறார்கள்?",
      explanation:
        "Backend அமைக்க ஆகும் வாரக்கணக்கான நேரத்தை மிச்சப்படுத்துவதாலும், தரவுகளை உடனுக்குடன் (Real-time) புதுப்பிப்பதாலும், மாணவர்கள் கற்கவும் ஹேக்கத்தான்களுக்கும் இலவச Spark Plan தருவதாலும் அனைவரும் Firebase-ஐ விரும்புகிறார்கள்.",
      example:
        "24 மணி நேர கல்லூரி ஹேக்கத்தானில், உங்கள் குழு முழுவதும் வடிவமைப்பு மற்றும் அம்சங்களில் கவனம் செலுத்தலாம்; உள்நுழைவு பாதுகாப்பு மற்றும் தரவுச் சேமிப்பை Firebase பார்த்துக்கொள்ளும்."
    }
  },
  {
    id: 3,
    en: {
      title: "What is Firebase Authentication?",
      explanation:
        "Firebase Authentication is a secure login system. It lets students sign up or log in using Email & Password, Google Sign-In, or Guest (Anonymous) login without you manually managing password hashing or JWT tokens.",
      example:
        "A campus notes-sharing app where only logged-in college students can upload PDFs or delete their own posts, using their unique user ID (uid)."
    },
    ta: {
      title: "Firebase Authentication என்றால் என்ன?",
      explanation:
        "Firebase Authentication என்பது பாதுகாப்பான உள்நுழைவு அமைப்பாகும். கடவுச்சொல் பாதுகாப்பு அல்லது டோக்கன்களை நீங்களே எழுதாமல், மின்னஞ்சல்/கடவுச்சொல், Google Sign-In அல்லது விருந்தினர் உள்நுழைவு மூலம் மாணவர்களை உள்நுழைய வைக்கலாம்.",
      example:
        "ஒரு கல்லூரி குறிப்புகள் பகிரும் செயலியில், உள்நுழைந்த மாணவர்கள் மட்டுமே PDF பதிவேற்றவும் தங்கள் பதிவுகளை நீக்கவும் தனிப்பட்ட பயனர் ID (uid) மூலம் அனுமதிக்கலாம்."
    }
  },
  {
    id: 4,
    en: {
      title: "What is Cloud Firestore?",
      explanation:
        "Cloud Firestore is a fast NoSQL cloud database. Instead of SQL tables and rows, it stores data inside Collections (like folders) and Documents (like JSON objects with key-value fields).",
      example:
        'In FIBLY’s Student Demo, there is a collection named "students". Each registered student is saved as a document with fields: name, registerNumber, department, and email.'
    },
    ta: {
      title: "Cloud Firestore என்றால் என்ன?",
      explanation:
        "Cloud Firestore என்பது வேகமான NoSQL கிளவுட் தரவுத்தளம். SQL அட்டவணைகளுக்குப் பதிலாக, இது Collections (கோப்புறைகள் போல) மற்றும் Documents (JSON தரவுகள் போல) வடிவில் தகவல்களைச் சேமிக்கிறது.",
      example:
        'FIBLY-யின் மாணவர் டெமோவில் "students" என்ற Collection உள்ளது. பதிவு செய்யப்படும் ஒவ்வொரு மாணவரும் name, registerNumber, department, email ஆகிய புலங்களுடன் ஒரு Document ஆகச் சேமிக்கப்படுகிறார்கள்.'
    }
  },
  {
    id: 5,
    en: {
      title: "What is Firebase Hosting?",
      explanation:
        "Firebase Hosting lets you publish your HTML, CSS, and JavaScript website onto a fast global CDN with free HTTPS (SSL padlock) using a single CLI command—just like GitHub Pages.",
      example:
        "After building your final-year portfolio or club website, you can deploy it to a live link like https://my-club.web.app and share it on your resume."
    },
    ta: {
      title: "Firebase Hosting என்றால் என்ன?",
      explanation:
        "Firebase Hosting மூலம் உங்கள் HTML, CSS, JavaScript இணையதளத்தை இலவச HTTPS பாதுகாப்புடன் உலகளாவிய வேகமான சர்வரில் ஒரே கட்டளையில் வெளியிடலாம்—GitHub Pages போலவே.",
      example:
        "உங்கள் இறுதியாண்டு போர்ட்ஃபோலியோ அல்லது கிளப் இணையதளத்தை உருவாக்கிய பிறகு, https://my-club.web.app போன்ற நேரடி இணைப்பில் வெளியிட்டு உங்கள் Resume-இல் சேர்க்கலாம்."
    }
  },
  {
    id: 6,
    en: {
      title: "What is Firebase Console?",
      explanation:
        "Firebase Console (console.firebase.google.com) is your visual web dashboard. From there, you create projects, copy your web app config, inspect Firestore documents in real time, and edit Security Rules.",
      example:
        "Whenever a student submits the registration form on your website, you can open Firebase Console → Firestore Database and immediately watch the new student document appear!"
    },
    ta: {
      title: "Firebase Console என்றால் என்ன?",
      explanation:
        "Firebase Console (console.firebase.google.com) என்பது உங்கள் காட்சி டாஷ்போர்டு ஆகும். இங்கிருந்து புதிய திட்டங்களை உருவாக்கலாம், web config-ஐ நகலெடுக்கலாம், Firestore தரவுகளை நேரடியாகப் பார்க்கலாம் மற்றும் Security Rules அமைக்கலாம்.",
      example:
        "உங்கள் இணையதளத்தில் ஒரு மாணவர் படிவத்தைச் சமர்ப்பித்தவுடன், Firebase Console → Firestore Database-ஐத் திறந்து புதிய மாணவர் பதிவு உடனடியாக வருவதை நேரடியாகப் பார்க்க முடியும்!"
    }
  },
  {
    id: 7,
    en: {
      title: "How does Firebase work with HTML, CSS and JavaScript?",
      explanation:
        "HTML builds the form and table, CSS styles the cards and buttons, and JavaScript imports the Modular Firebase Web SDK directly from Google's CDN using <script type=\"module\"> to read and write data over HTTPS.",
      example:
        "When you click 'Register Student', JavaScript validates your inputs, calls addDoc(collection(db, 'students'), data), and Firebase securely sends the JSON record to Cloud Firestore."
    },
    ta: {
      title: "HTML, CSS மற்றும் JavaScript உடன் Firebase எவ்வாறு செயல்படுகிறது?",
      explanation:
        'HTML படிவம் மற்றும் அட்டவணையை உருவாக்குகிறது, CSS அழகுபடுத்துகிறது, மேலும் JavaScript <script type="module"> மூலம் Google CDN-இல் இருந்து Firebase Web SDK-ஐ இறக்குமதி செய்து HTTPS வழியாகத் தரவைப் பரிமாறுகிறது.',
      example:
        "'Register Student' பொத்தானை அழுத்தும்போது, JavaScript உங்கள் உள்ளீடுகளைச் சரிபார்த்து addDoc(collection(db, 'students'), data) மூலம் Cloud Firestore-க்கு அனுப்புகிறது."
    }
  }
];

// ============================================================================
// 5. STEP-BY-STEP CONNECTION GUIDE DATA (8 STEPS IN EN & TA)
// ============================================================================
const GUIDE_STEPS = [
  {
    step: 1,
    en: {
      title: "Create a Firebase Account",
      summary: "Sign in to Firebase Console using your existing Google (Gmail) account.",
      points: [
        "Open your browser and go to https://console.firebase.google.com/.",
        "Click the 'Sign in' or 'Get started' button in the top-right corner.",
        "Log in with your personal or student Google account (no credit card is needed for the free Spark plan)."
      ],
      tip: "Tip: Use a personal Gmail account if your college Google Workspace blocks external developer consoles."
    },
    ta: {
      title: "Firebase கணக்கை உருவாக்கவும்",
      summary: "உங்கள் Google (Gmail) கணக்கைப் பயன்படுத்தி Firebase Console-இல் உள்நுழையவும்.",
      points: [
        "உங்கள் உலாவியில் https://console.firebase.google.com/ இணையதளத்தைத் திறக்கவும்.",
        "வலது மேல் மூலையில் உள்ள 'Sign in' அல்லது 'Get started' பொத்தானைக் கிளிக் செய்யவும்.",
        "உங்கள் Google கணக்கு மூலம் உள்நுழையவும் (இலவச Spark திட்டத்திற்கு கிரெடிட் கார்டு தேவையில்லை)."
      ],
      tip: "குறிப்பு: உங்கள் கல்லூரி மின்னஞ்சல் அனுமதிக்கவில்லை என்றால், தனிப்பட்ட Gmail கணக்கைப் பயன்படுத்தவும்."
    }
  },
  {
    step: 2,
    en: {
      title: "Create a Firebase Project",
      summary: "Create a dedicated cloud container for your website's database and settings.",
      points: [
        "On the Firebase Console welcome screen, click 'Create a project' (or 'Add project').",
        "Give your project a clean, lowercase-friendly name such as 'fibly-student-demo'. Firebase assigns a unique Project ID below it.",
        "On the Google Analytics step, you can turn Analytics OFF for quick student practice and click 'Create project'."
      ],
      tip: "Project naming rule: Use letters, numbers, and hyphens only (example: campus-events-2026)."
    },
    ta: {
      title: "Firebase திட்டத்தை (Project) உருவாக்கவும்",
      summary: "உங்கள் இணையதளத்தின் தரவுத்தளம் மற்றும் அமைப்புகளுக்கான கிளவுட் திட்டத்தை உருவாக்கவும்.",
      points: [
        "Firebase Console முகப்புப் பக்கத்தில் 'Create a project' (அல்லது 'Add project') என்பதைக் கிளிக் செய்யவும்.",
        "'fibly-student-demo' போன்ற எளிய பெயரை உள்ளிடவும். அதன் கீழ் தனித்துவமான Project ID உருவாகும்.",
        "Google Analytics படியில், விரைவான மாணவர் பயிற்சிக்கு அதை OFF செய்துவிட்டு 'Create project' கிளிக் செய்யவும்."
      ],
      tip: "பெயரிடும் விதி: எழுத்துகள், எண்கள் மற்றும் சிறுகோடு (-) மட்டும் பயன்படுத்தவும் (எ.கா., campus-events-2026)."
    }
  },
  {
    step: 3,
    en: {
      title: "Register a Web Application",
      summary: "Tell Firebase that you are connecting an HTML/CSS/JavaScript web app.",
      points: [
        "Inside your new Project Overview page, look under 'Get started by adding Firebase to your app'.",
        "Click the Web icon (</>)—not iOS or Android.",
        "Enter an App nickname like 'fibly-web-app' (leave Firebase Hosting unchecked for now since we will use GitHub Pages) and click 'Register app'."
      ],
      tip: "One Firebase project can hold multiple apps (Web, Android, iOS) sharing the same Firestore database!"
    },
    ta: {
      title: "Web செயலியைப் பதிவு செய்யவும்",
      summary: "நீங்கள் HTML/CSS/JavaScript இணையதளத்தை இணைக்கிறீர்கள் என்பதை Firebase-க்குத் தெரிவிக்கவும்.",
      points: [
        "உங்கள் Project Overview பக்கத்தில், 'Get started by adding Firebase to your app' பகுதியைப் பார்க்கவும்.",
        "அதில் உள்ள Web சின்னத்தை (</>) கிளிக் செய்யவும் (iOS அல்லது Android அல்ல).",
        "'fibly-web-app' போன்ற ஒரு பெயரைக் கொடுத்து, 'Register app' பொத்தானைக் கிளிக் செய்யவும்."
      ],
      tip: "ஒரு Firebase திட்டத்தில் Web, Android, iOS ஆகிய அனைத்தையும் இணைத்து ஒரே Firestore தரவுத்தளத்தைப் பயன்படுத்தலாம்!"
    }
  },
  {
    step: 4,
    en: {
      title: "Get Firebase Configuration",
      summary: "Understand each key in the firebaseConfig object and where to find it later.",
      points: [
        "Right after registering your Web app, Firebase shows a script containing 'const firebaseConfig = { ... }'.",
        "If you ever close that screen, find it anytime in: Project Settings (gear icon) → General → Your apps → SDK setup and configuration (Config).",
        "Copy those 6 keys and paste them at the top of script.js in this FIBLY project."
      ],
      codeTitle: "firebaseConfig-structure.js",
      code: `const firebaseConfig = {
  apiKey: "AIzaSy...",           // Public Web API key for your project
  authDomain: "my-app.firebaseapp.com", // Domain used for Firebase Auth popups
  projectId: "my-app",           // Unique ID of your Firebase project
  storageBucket: "my-app.firebasestorage.app", // Cloud Storage bucket address
  messagingSenderId: "1234567890", // Cloud Messaging sender identifier
  appId: "1:1234567890:web:abc123" // Unique ID for this specific web app
};`,
      tip: "Never put service-account private keys in frontend JS. firebaseConfig only identifies your Firebase project."
    },
    ta: {
      title: "Firebase Configuration-ஐப் பெறவும்",
      summary: "firebaseConfig-இல் உள்ள ஒவ்வொரு பண்பின் அர்த்தத்தையும் அதை எங்கே கண்டுபிடிப்பது என்பதையும் அறிந்துகொள்ளுங்கள்.",
      points: [
        "Web செயலியைப் பதிவு செய்தவுடன் 'const firebaseConfig = { ... }' என்ற குறியீடு திரையில் தோன்றும்.",
        "பின்னர் எப்போது வேண்டுமானாலும் Project Settings (கியர் சின்னம்) → General → Your apps → Config என்பதில் இதைப் பார்க்கலாம்.",
        "அந்த 6 மதிப்புகளையும் நகலெடுத்து இந்த FIBLY திட்டத்தின் script.js கோப்பில் மேலே ஒட்டவும்."
      ],
      codeTitle: "firebaseConfig-structure.js",
      code: `const firebaseConfig = {
  apiKey: "AIzaSy...",           // உங்கள் திட்டத்திற்கான பொது Web API விசை
  authDomain: "my-app.firebaseapp.com", // Auth உள்நுழைவுக்கான டொமைன்
  projectId: "my-app",           // உங்கள் Firebase திட்டத்தின் தனித்துவ ID
  storageBucket: "my-app.firebasestorage.app", // கோப்பு சேமிப்பு bucket முகவரி
  messagingSenderId: "1234567890", // Messaging அனுப்புநர் எண்
  appId: "1:1234567890:web:abc123" // இந்த Web செயலியின் தனித்துவ ID
};`,
      tip: "ஒருபோதும் Service Account தனிப்பட்ட ரகசிய விசைகளை (private keys) Frontend JS-இல் வைக்காதீர்கள்."
    }
  },
  {
    step: 5,
    en: {
      title: "Connect Firebase with HTML and JavaScript",
      summary: "Use ES Modules (<script type=\"module\">) to import the Modular Web SDK and initialize Firebase.",
      points: [
        "In index.html, load your JavaScript file with type=\"module\" so browser ES imports work without Node.js or bundlers.",
        "Import initializeApp from firebase-app.js and getFirestore from firebase-firestore.js.",
        "Call initializeApp(firebaseConfig) once, then pass the app instance to getFirestore(app)."
      ],
      codeTitle: "connect-firebase.js",
      code: `import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);`,
      lineExplain: [
        { code: "import { initializeApp } ...", text: "Loads the core Firebase app initializer from Google's CDN." },
        { code: "import { getFirestore } ...", text: "Loads only the Cloud Firestore module (keeps your site fast!)." },
        { code: "const app = initializeApp(firebaseConfig);", text: "Connects your webpage to your specific Firebase project." },
        { code: "const db = getFirestore(app);", text: "Creates the 'db' object used to add, read, and delete documents." }
      ]
    },
    ta: {
      title: "HTML மற்றும் JavaScript உடன் Firebase-ஐ இணைக்கவும்",
      summary: 'ES Modules (<script type="module">) மூலம் Modular Web SDK-ஐ இறக்குமதி செய்து Firebase-ஐத் தொடங்கவும்.',
      points: [
        'index.html-இல் type="module" உடன் script.js-ஐ இணைத்தால் Node.js இல்லாமலேயே உலாவியில் import வேலை செய்யும்.',
        "firebase-app.js-இல் இருந்து initializeApp மற்றும் firebase-firestore.js-இல் இருந்து getFirestore ஆகியவற்றை இறக்குமதி செய்யவும்.",
        "initializeApp(firebaseConfig) அழைத்து, அந்த app-ஐ getFirestore(app)-க்கு வழங்கவும்."
      ],
      codeTitle: "connect-firebase.js",
      code: `import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);`,
      lineExplain: [
        { code: "import { initializeApp } ...", text: "Google CDN-இல் இருந்து Firebase தொடக்க செயல்பாட்டை ஏற்றுகிறது." },
        { code: "import { getFirestore } ...", text: "Cloud Firestore பகுதியை மட்டும் ஏற்றி இணையதளத்தை வேகமாக வைக்கிறது." },
        { code: "const app = initializeApp(firebaseConfig);", text: "உங்கள் இணையதளத்தை உங்கள் Firebase திட்டத்துடன் இணைக்கிறது." },
        { code: "const db = getFirestore(app);", text: "தரவுகளைச் சேர்க்க, படிக்க மற்றும் நீக்கப் பயன்படும் 'db' இணைப்பை உருவாக்குகிறது." }
      ]
    }
  },
  {
    step: 6,
    en: {
      title: "Enable Cloud Firestore & Security Rules",
      summary: "Create your Firestore database, understand Collections/Documents, and apply safe Security Rules.",
      points: [
        "In Firebase Console, open Build → Firestore Database → Create database.",
        "Select a nearby Cloud region (for example, asia-south1 for India) and start in Production mode.",
        "Firestore organizes data into Collections (e.g., 'students') containing Documents (each student record). You can create a collection in Console or let addDoc() create it automatically!",
        "Open the Rules tab in Firestore and paste the validated Security Rules below (never use 'allow read, write: if true;' in production)."
      ],
      codeTitle: "firestore.rules (Secure Prototype)",
      code: `rules_version = '2';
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
        && data.email is string && data.email.matches('^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\\\.[a-zA-Z]{2,}$');
    }

    match /students/{studentId} {
      allow read, delete: if isAuthenticated();
      allow create: if isAuthenticated() && isValidStudent(request.resource.data);
      allow update: if false;
    }
  }
}`,
      tip: "Enable Anonymous or Email/Password sign-in in Authentication → Sign-in method, then sign in via FIBLY's Auth Bonus module so request.auth != null passes safely!"
    },
    ta: {
      title: "Cloud Firestore மற்றும் Security Rules அமைக்கவும்",
      summary: "Firestore தரவுத்தளத்தை உருவாக்கி, Collections/Documents மற்றும் பாதுகாப்பான Security Rules அமைக்கவும்.",
      points: [
        "Firebase Console-இல் Build → Firestore Database → Create database என்பதற்குச் செல்லவும்.",
        "அருகிலுள்ள Cloud பகுதியைத் தேர்ந்தெடுத்து (எ.கா., இந்தியாவிற்கு asia-south1) Production mode-இல் தொடங்கவும்.",
        "Firestore தரவை Collections (எ.கா., 'students') மற்றும் Documents (ஒவ்வொரு மாணவர் பதிவு) எனப் பிரிக்கிறது.",
        "Rules தாவலைத் திறந்து கீழே உள்ள சரிபார்க்கப்பட்ட Security Rules-ஐ ஒட்டவும் (ஒருபோதும் 'allow read, write: if true;' பயன்படுத்தாதீர்கள்)."
      ],
      codeTitle: "firestore.rules (பாதுகாப்பான விதிகள்)",
      code: `rules_version = '2';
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
        && data.email is string && data.email.matches('^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\\\.[a-zA-Z]{2,}$');
    }

    match /students/{studentId} {
      allow read, delete: if isAuthenticated();
      allow create: if isAuthenticated() && isValidStudent(request.resource.data);
      allow update: if false;
    }
  }
}`,
      tip: "Authentication → Sign-in method-இல் Anonymous அல்லது Email/Password-ஐ இயக்கி, FIBLY-யின் Auth Bonus பகுதியில் உள்நுழைந்தால் request.auth != null பாதுகாப்பாக வேலை செய்யும்!"
    }
  },
  {
    step: 7,
    en: {
      title: "Test the Connection",
      summary: "Verify that your firebaseConfig works and your webpage can talk to Cloud Firestore.",
      points: [
        "Make sure you saved script.js with your real firebaseConfig values.",
        "Run your project using a local server (like VS Code Live Server)—not by double-clicking file://.",
        "Click the 'Test Firebase Connection' button below to verify connectivity."
      ],
      isTesterStep: true
    },
    ta: {
      title: "இணைப்பைச் சோதிக்கவும்",
      summary: "உங்கள் firebaseConfig சரியாக உள்ளதா மற்றும் உங்கள் இணையதளம் Cloud Firestore உடன் இணைகிறதா எனச் சரிபார்க்கவும்.",
      points: [
        "script.js கோப்பில் உங்கள் உண்மையான firebaseConfig மதிப்புகளைச் சேமித்துவிட்டீர்களா என உறுதிசெய்யவும்.",
        "file:// மூலம் நேரடியாகத் திறக்காமல் VS Code Live Server போன்ற உள்ளூர் சர்வர் மூலம் இயக்கவும்.",
        "இணைப்பைச் சரிபார்க்க கீழே உள்ள 'Test Firebase Connection' பொத்தானைக் கிளிக் செய்யவும்."
      ],
      isTesterStep: true
    }
  },
  {
    step: 8,
    en: {
      title: "Push the Project to GitHub & Deploy",
      summary: "Host your FIBLY website for free on GitHub Pages and authorize your live domain in Firebase.",
      points: [
        "Create a new public repository on GitHub (e.g., 'fibly-firebase-app').",
        "Upload or push your 4 files: index.html, style.css, script.js, and README.md to the main branch.",
        "Open Repository Settings → Pages → Source: 'Deploy from a branch' → select 'main' and '/ (root)' → Save.",
        "After 1–2 minutes, GitHub gives you a live URL (https://username.github.io/fibly-firebase-app/).",
        "In Firebase Console → Authentication → Settings → Authorized domains, click 'Add domain' and add 'username.github.io' (without https://) so Firebase Auth works on your deployed site!"
      ],
      codeTitle: "git-deploy-commands.sh",
      code: `git init
git add index.html style.css script.js README.md
git commit -m "Initial FIBLY Firebase learning app"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/fibly-firebase-app.git
git push -u origin main`,
      tip: "Remember: Never commit private server keys. Your web firebaseConfig is safe on GitHub Pages as long as your Firestore Security Rules are configured properly."
    },
    ta: {
      title: "GitHub-க்குப் பதிவேற்றி வெளியிடவும்",
      summary: "GitHub Pages-இல் உங்கள் FIBLY இணையதளத்தை இலவசமாக வெளியிட்டு Firebase-இல் உங்கள் டொமைனை அனுமதிக்கவும்.",
      points: [
        "GitHub-இல் ஒரு புதிய public repository (எ.கா., 'fibly-firebase-app') உருவாக்கவும்.",
        "index.html, style.css, script.js, மற்றும் README.md ஆகிய 4 கோப்புகளையும் main branch-இல் பதிவேற்றவும்.",
        "Repository Settings → Pages → Source: 'Deploy from a branch' → 'main' மற்றும் '/ (root)' தேர்ந்தெடுத்து Save செய்யவும்.",
        "1–2 நிமிடங்களில் https://username.github.io/fibly-firebase-app/ என்ற நேரடி இணைய முகவரி கிடைக்கும்.",
        "Firebase Console → Authentication → Settings → Authorized domains-இல் 'username.github.io' (https:// இல்லாமல்) சேர்த்தால் உங்கள் நேரடி தளத்தில் Firebase Auth வேலை செய்யும்!"
      ],
      codeTitle: "git-deploy-commands.sh",
      code: `git init
git add index.html style.css script.js README.md
git commit -m "Initial FIBLY Firebase learning app"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/fibly-firebase-app.git
git push -u origin main`,
      tip: "நினைவில் கொள்ளுங்கள்: தனிப்பட்ட சர்வர் விசைகளை ஒருபோதும் GitHub-இல் பதிவேற்றாதீர்கள். சரியான Firestore Security Rules இருந்தால் web firebaseConfig பாதுகாப்பானது."
    }
  }
];

// ============================================================================
// 6. DOM REFERENCES
// ============================================================================
const navMenu = document.getElementById("navMenu");
const mobileMenuBtn = document.getElementById("mobileMenuBtn");
const langEnBtn = document.getElementById("langEnBtn");
const langTaBtn = document.getElementById("langTaBtn");
const navStatusPill = document.getElementById("navStatusPill");
const navStatusText = document.getElementById("navStatusText");
const dashProgressValue = document.getElementById("dashProgressValue");
const dashCompletedValue = document.getElementById("dashCompletedValue");
const dashFirebaseValue = document.getElementById("dashFirebaseValue");
const dashStudentsValue = document.getElementById("dashStudentsValue");

const learnCardsContainer = document.getElementById("learnCardsContainer");
const expandAllBtn = document.getElementById("expandAllBtn");
const collapseAllBtn = document.getElementById("collapseAllBtn");

const progressStepText = document.getElementById("progressStepText");
const progressPercentText = document.getElementById("progressPercentText");
const tutorialProgressBar = document.getElementById("tutorialProgressBar");
const tutorialProgressFill = document.getElementById("tutorialProgressFill");
const stepPillsContainer = document.getElementById("stepPillsContainer");
const activeStepBadge = document.getElementById("activeStepBadge");
const activeStepTitle = document.getElementById("activeStepTitle");
const activeStepSummary = document.getElementById("activeStepSummary");
const activeStepBody = document.getElementById("activeStepBody");
const markStepCompleteBtn = document.getElementById("markStepCompleteBtn");
const prevStepBtn = document.getElementById("prevStepBtn");
const nextStepBtn = document.getElementById("nextStepBtn");
const guideNavHint = document.getElementById("guideNavHint");
const connectionTesterBox = document.getElementById("connectionTesterBox");
const testConnectionBtn = document.getElementById("testConnectionBtn");
const testConnectionResult = document.getElementById("testConnectionResult");
const homeTestCard = document.getElementById("homeTestCard");

const demoModeBadge = document.getElementById("demoModeBadge");
const demoModeText = document.getElementById("demoModeText");
const placeholderModeBanner = document.getElementById("placeholderModeBanner");
const localPreviewToggle = document.getElementById("localPreviewToggle");
const studentForm = document.getElementById("studentForm");
const studentNameInput = document.getElementById("studentName");
const registerNumberInput = document.getElementById("registerNumber");
const departmentSelect = document.getElementById("department");
const studentEmailInput = document.getElementById("studentEmail");
const registerStudentBtn = document.getElementById("registerStudentBtn");
const viewStudentsBtn = document.getElementById("viewStudentsBtn");
const formFeedback = document.getElementById("formFeedback");
const tableFeedback = document.getElementById("tableFeedback");
const studentsTableBody = document.getElementById("studentsTableBody");

const authUserBadge = document.getElementById("authUserBadge");
const authEmailInput = document.getElementById("authEmail");
const authPasswordInput = document.getElementById("authPassword");
const authSignUpBtn = document.getElementById("authSignUpBtn");
const authSignInBtn = document.getElementById("authSignInBtn");
const authAnonBtn = document.getElementById("authAnonBtn");
const authSignOutBtn = document.getElementById("authSignOutBtn");
const authFeedback = document.getElementById("authFeedback");

// ============================================================================
// 7. LANGUAGE SWITCHING & UI TRANSLATION ENGINE
// ============================================================================
function t(key, ...args) {
  const dict = TRANSLATIONS[currentLang] || TRANSLATIONS.en;
  const value = dict[key] ?? TRANSLATIONS.en[key] ?? key;
  return typeof value === "function" ? value(...args) : value;
}

function setLanguage(lang) {
  currentLang = lang === "ta" ? "ta" : "en";
  localStorage.setItem(STORAGE_KEYS.lang, currentLang);
  document.documentElement.lang = currentLang;

  langEnBtn.classList.toggle("active", currentLang === "en");
  langTaBtn.classList.toggle("active", currentLang === "ta");

  // Translate all static elements marked with data-i18n
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.getAttribute("data-i18n");
    const translated = t(key);
    if (typeof translated === "string") {
      el.textContent = translated;
    }
  });

  // Translate placeholders
  document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
    const key = el.getAttribute("data-i18n-placeholder");
    const translated = t(key);
    if (typeof translated === "string") {
      el.setAttribute("placeholder", translated);
    }
  });

  // Re-render dynamic JS components in the selected language
  renderLearnCards();
  renderTutorialStep();
  updateStatusIndicators();
  updateAuthUI();
  renderStudentsTable(loadedStudents);
}

// ============================================================================
// 8. STATUS INDICATORS & DASHBOARD SYNC
// ============================================================================
function updateStatusIndicators() {
  navStatusPill.classList.remove("connected", "error");
  demoModeBadge.classList.remove("live", "preview");

  if (configured && !firebaseInitError && db) {
    navStatusPill.classList.add("connected");
    navStatusText.textContent = t("statusConnected");
    dashFirebaseValue.textContent = t("statusConnected");
    demoModeBadge.classList.add("live");
    demoModeText.textContent = t("demoModeLive");
    placeholderModeBanner.hidden = true;
  } else if (firebaseInitError) {
    navStatusPill.classList.add("error");
    navStatusText.textContent = t("statusError");
    dashFirebaseValue.textContent = t("statusError");
    demoModeText.textContent = t("statusError");
    placeholderModeBanner.hidden = false;
  } else if (localPreviewEnabled) {
    navStatusText.textContent = t("statusPreviewMode");
    dashFirebaseValue.textContent = t("statusPreviewMode");
    demoModeBadge.classList.add("preview");
    demoModeText.textContent = t("demoModePreview");
    placeholderModeBanner.hidden = false;
  } else {
    navStatusText.textContent = t("statusNotConfigured");
    dashFirebaseValue.textContent = t("statusNotConfigured");
    demoModeText.textContent = t("demoModeUnconfigured");
    placeholderModeBanner.hidden = false;
  }

  dashProgressValue.textContent = t("dashStepFormat", currentStepIndex + 1, GUIDE_STEPS.length);
  dashCompletedValue.textContent = `${completedSteps.size} / ${GUIDE_STEPS.length}`;
  dashStudentsValue.textContent = String(loadedStudents.length);
}

// ============================================================================
// 9. LEARNING HUB (EXPANDABLE CARDS)
// ============================================================================
function renderLearnCards() {
  learnCardsContainer.innerHTML = "";

  LEARN_TOPICS.forEach((topic) => {
    const content = topic[currentLang] || topic.en;
    const isOpen = expandedLearnIds.has(topic.id);

    const card = document.createElement("article");
    card.className = `learn-card${isOpen ? " open" : ""}`;

    const trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className = "learn-card-trigger";
    trigger.setAttribute("aria-expanded", String(isOpen));

    trigger.innerHTML = `
      <span class="learn-card-left">
        <span class="learn-num">0${topic.id}</span>
        <span class="learn-card-title"></span>
      </span>
      <span class="learn-chevron" aria-hidden="true">▾</span>
    `;
    trigger.querySelector(".learn-card-title").textContent = content.title;

    trigger.addEventListener("click", () => {
      if (expandedLearnIds.has(topic.id)) {
        expandedLearnIds.delete(topic.id);
      } else {
        expandedLearnIds.add(topic.id);
      }
      renderLearnCards();
    });

    const body = document.createElement("div");
    body.className = "learn-card-content";

    const explanationP = document.createElement("p");
    explanationP.className = "learn-explanation";
    explanationP.textContent = content.explanation;

    const exampleBox = document.createElement("div");
    exampleBox.className = "learn-example-box";

    const exampleLabel = document.createElement("span");
    exampleLabel.className = "learn-example-label";
    exampleLabel.textContent = t("exampleLabel");

    const exampleText = document.createElement("span");
    exampleText.textContent = content.example;

    exampleBox.append(exampleLabel, exampleText);
    body.append(explanationP, exampleBox);
    card.append(trigger, body);
    learnCardsContainer.appendChild(card);
  });
}

// ============================================================================
// 10. INTERACTIVE 8-STEP TUTORIAL & COPY CODE
// ============================================================================
function renderStepPills() {
  stepPillsContainer.innerHTML = "";
  GUIDE_STEPS.forEach((item, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "step-pill-btn";
    if (idx === currentStepIndex) btn.classList.add("active");
    if (completedSteps.has(item.step)) btn.classList.add("completed");
    btn.setAttribute("role", "tab");
    btn.setAttribute("aria-selected", String(idx === currentStepIndex));
    btn.textContent = `${completedSteps.has(item.step) ? "✓ " : ""}${t("stepPillFormat", item.step)}`;
    btn.addEventListener("click", () => goToStep(idx));
    stepPillsContainer.appendChild(btn);
  });
}

function goToStep(index) {
  currentStepIndex = Math.min(GUIDE_STEPS.length - 1, Math.max(0, index));
  localStorage.setItem(STORAGE_KEYS.currentStep, String(currentStepIndex));
  renderTutorialStep();
  updateStatusIndicators();
}

function renderTutorialStep() {
  const stepObj = GUIDE_STEPS[currentStepIndex];
  const content = stepObj[currentLang] || stepObj.en;
  const stepNum = stepObj.step;
  const percent = Math.round((stepNum / GUIDE_STEPS.length) * 100);

  progressStepText.textContent = t("progressStepFormat", stepNum, GUIDE_STEPS.length);
  progressPercentText.textContent = `${percent}%`;
  tutorialProgressBar.setAttribute("aria-valuenow", String(percent));
  tutorialProgressFill.style.width = `${(stepNum / GUIDE_STEPS.length) * 100}%`;

  renderStepPills();

  activeStepBadge.textContent = t("stepBadgeFormat", stepNum);
  activeStepTitle.textContent = content.title;
  activeStepSummary.textContent = content.summary;

  const isDone = completedSteps.has(stepNum);
  markStepCompleteBtn.classList.toggle("is-done", isDone);
  markStepCompleteBtn.textContent = isDone ? t("stepCompletedBtn") : t("markCompleteBtn");

  // Build step instructions safely
  activeStepBody.innerHTML = "";
  const pointsList = document.createElement("div");
  pointsList.className = "guide-points";

  content.points.forEach((pointText, i) => {
    const item = document.createElement("div");
    item.className = "guide-point-item";

    const badge = document.createElement("span");
    badge.className = "point-index";
    badge.textContent = String(i + 1);

    const text = document.createElement("p");
    text.className = "point-text";
    text.textContent = pointText;

    item.append(badge, text);
    pointsList.appendChild(item);
  });
  activeStepBody.appendChild(pointsList);

  // Optional Code Block with Copy Button
  if (content.code) {
    const wrapper = document.createElement("div");
    wrapper.className = "code-block-wrapper";

    const header = document.createElement("div");
    header.className = "code-block-header";

    const fileLabel = document.createElement("span");
    fileLabel.textContent = content.codeTitle || "example.js";

    const copyBtn = document.createElement("button");
    copyBtn.type = "button";
    copyBtn.className = "copy-code-btn";
    copyBtn.textContent = t("copyCodeBtn");
    copyBtn.addEventListener("click", () => copyTextToClipboard(content.code, copyBtn));

    header.append(fileLabel, copyBtn);

    const pre = document.createElement("pre");
    const codeEl = document.createElement("code");
    codeEl.textContent = content.code;
    pre.appendChild(codeEl);

    wrapper.append(header, pre);
    activeStepBody.appendChild(wrapper);
  }

  // Optional Line-by-Line Code Explanation (Step 5)
  if (content.lineExplain && content.lineExplain.length > 0) {
    const explainList = document.createElement("div");
    explainList.className = "line-explain-list";
    content.lineExplain.forEach((row) => {
      const item = document.createElement("div");
      item.className = "line-explain-item";

      const codeTag = document.createElement("code");
      codeTag.textContent = row.code;

      const desc = document.createElement("span");
      desc.textContent = ` — ${row.text}`;

      item.append(codeTag, desc);
      explainList.appendChild(item);
    });
    activeStepBody.appendChild(explainList);
  }

  // Optional Tip Box
  if (content.tip) {
    const tipBox = document.createElement("div");
    tipBox.className = "guide-tip-box";
    tipBox.textContent = content.tip;
    activeStepBody.appendChild(tipBox);
  }

  // Show Step 7 interactive connection tester only on Step 7
  connectionTesterBox.hidden = !content.isTesterStep;

  prevStepBtn.disabled = currentStepIndex === 0;
  nextStepBtn.disabled = currentStepIndex === GUIDE_STEPS.length - 1;
  guideNavHint.textContent =
    currentStepIndex === GUIDE_STEPS.length - 1
      ? t("finishGuideHint")
      : t("progressStepFormat", stepNum, GUIDE_STEPS.length);
}

async function copyTextToClipboard(text, buttonEl) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    // Fallback for environments without Clipboard API permissions
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand("copy");
    document.body.removeChild(textarea);
  }

  const original = t("copyCodeBtn");
  buttonEl.textContent = t("copiedBtn");
  setTimeout(() => {
    buttonEl.textContent = original;
  }, 1600);
}

// ============================================================================
// 11. STEP 7: LIVE FIREBASE CONNECTION TESTER
// ============================================================================
async function runFirebaseConnectionTest() {
  setAlert(testConnectionResult, "info", t("testingConnection"));

  if (!configured) {
    setAlert(testConnectionResult, "error", t("testPlaceholderError"));
    return;
  }

  if (firebaseInitError || !db) {
    setAlert(testConnectionResult, "error", t("testInitError"));
    return;
  }

  testConnectionBtn.disabled = true;
  try {
    // Query up to 1 document from "students" to confirm live Firestore communication
    const q = query(collection(db, "students"), limit(1));
    await getDocs(q);
    completedSteps.add(7);
    saveCompletedSteps();
    renderTutorialStep();
    updateStatusIndicators();
    setAlert(
      testConnectionResult,
      "success",
      t("testSuccessMsg").replace("{projectId}", firebaseConfig.projectId)
    );
  } catch (err) {
    if (err?.code === "permission-denied") {
      setAlert(
        testConnectionResult,
        "info",
        t("testPermissionWarn").replace("{projectId}", firebaseConfig.projectId)
      );
    } else {
      setAlert(testConnectionResult, "error", `${t("testFailPrefix")} ${err.message || err.code}`);
    }
  } finally {
    testConnectionBtn.disabled = false;
  }
}

// ============================================================================
// 12. PRACTICAL DEMO: STUDENT REGISTRATION (CLOUD FIRESTORE + VALIDATION)
// ============================================================================
function setAlert(el, type, message) {
  if (!message) {
    el.className = "feedback-box";
    el.textContent = "";
    return;
  }
  el.className = `feedback-box ${type}`;
  el.textContent = message;
}

function clearValidationErrors() {
  [
    [studentNameInput, "errorStudentName"],
    [registerNumberInput, "errorRegisterNumber"],
    [departmentSelect, "errorDepartment"],
    [studentEmailInput, "errorEmail"]
  ].forEach(([input, errId]) => {
    input.classList.remove("invalid");
    document.getElementById(errId).textContent = "";
  });
}

function validateStudentForm() {
  clearValidationErrors();
  let isValid = true;

  const name = studentNameInput.value.trim();
  const registerNumber = registerNumberInput.value.trim().toUpperCase();
  const department = departmentSelect.value.trim();
  const email = studentEmailInput.value.trim();

  if (name.length < 2) {
    studentNameInput.classList.add("invalid");
    document.getElementById("errorStudentName").textContent = t("valNameError");
    isValid = false;
  }

  if (!/^[A-Za-z0-9-]{3,20}$/.test(registerNumber)) {
    registerNumberInput.classList.add("invalid");
    document.getElementById("errorRegisterNumber").textContent = t("valRegNoError");
    isValid = false;
  }

  if (!department) {
    departmentSelect.classList.add("invalid");
    document.getElementById("errorDepartment").textContent = t("valDeptError");
    isValid = false;
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    studentEmailInput.classList.add("invalid");
    document.getElementById("errorEmail").textContent = t("valEmailError");
    isValid = false;
  }

  return isValid ? { name, registerNumber, department, email } : null;
}

function getLocalPreviewStudents() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEYS.localPreviewStudents) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLocalPreviewStudents(list) {
  localStorage.setItem(STORAGE_KEYS.localPreviewStudents, JSON.stringify(list));
}

function canUseLiveFirestore() {
  return configured && !firebaseInitError && Boolean(db);
}

async function handleRegisterStudent(event) {
  event.preventDefault();
  setAlert(formFeedback, "", "");

  const studentData = validateStudentForm();
  if (!studentData) return;

  if (!canUseLiveFirestore() && !localPreviewEnabled) {
    setAlert(formFeedback, "error", t("demoNeedConfigError"));
    return;
  }

  registerStudentBtn.disabled = true;
  setAlert(formFeedback, "info", t("registeringStudent"));

  try {
    if (canUseLiveFirestore()) {
      await addDoc(collection(db, "students"), {
        name: studentData.name,
        registerNumber: studentData.registerNumber,
        department: studentData.department,
        email: studentData.email,
        createdAt: serverTimestamp()
      });
      setAlert(formFeedback, "success", t("registerSuccessFirestore"));
    } else {
      const current = getLocalPreviewStudents();
      current.unshift({
        id: `local-${Date.now()}`,
        ...studentData
      });
      saveLocalPreviewStudents(current);
      setAlert(formFeedback, "success", t("registerSuccessLocal"));
    }

    studentForm.reset();
    await loadStudents();
  } catch (err) {
    const msg =
      err?.code === "permission-denied"
        ? t("firestoreAuthHint")
        : `${t("operationFailed")} ${err.message || err.code}`;
    setAlert(formFeedback, "error", msg);
  } finally {
    registerStudentBtn.disabled = false;
  }
}

async function loadStudents() {
  if (!canUseLiveFirestore() && !localPreviewEnabled) {
    setAlert(tableFeedback, "error", t("demoNeedConfigError"));
    loadedStudents = [];
    renderStudentsTable([]);
    updateStatusIndicators();
    return;
  }

  viewStudentsBtn.disabled = true;
  setAlert(tableFeedback, "info", t("loadingStudents"));

  try {
    if (canUseLiveFirestore()) {
      const q = query(collection(db, "students"), orderBy("createdAt", "desc"), limit(50));
      const snapshot = await getDocs(q);
      loadedStudents = snapshot.docs.map((docSnap) => ({
        id: docSnap.id,
        ...docSnap.data()
      }));
    } else {
      loadedStudents = getLocalPreviewStudents();
    }

    renderStudentsTable(loadedStudents);
    updateStatusIndicators();
    setAlert(tableFeedback, "success", t("loadedStudentsCount", loadedStudents.length));
  } catch (err) {
    const msg =
      err?.code === "permission-denied"
        ? t("firestoreAuthHint")
        : `${t("operationFailed")} ${err.message || err.code}`;
    setAlert(tableFeedback, "error", msg);
  } finally {
    viewStudentsBtn.disabled = false;
  }
}

async function handleDeleteStudent(studentId) {
  if (!canUseLiveFirestore() && !localPreviewEnabled) {
    setAlert(tableFeedback, "error", t("demoNeedConfigError"));
    return;
  }

  try {
    if (canUseLiveFirestore()) {
      await deleteDoc(doc(db, "students", studentId));
    } else {
      const filtered = getLocalPreviewStudents().filter((s) => s.id !== studentId);
      saveLocalPreviewStudents(filtered);
    }

    loadedStudents = loadedStudents.filter((s) => s.id !== studentId);
    renderStudentsTable(loadedStudents);
    updateStatusIndicators();
    setAlert(tableFeedback, "success", t("deleteSuccessMsg"));
  } catch (err) {
    const msg =
      err?.code === "permission-denied"
        ? t("firestoreAuthHint")
        : `${t("operationFailed")} ${err.message || err.code}`;
    setAlert(tableFeedback, "error", msg);
  }
}

function renderStudentsTable(students) {
  studentsTableBody.innerHTML = "";

  if (!students || students.length === 0) {
    const emptyTr = document.createElement("tr");
    emptyTr.className = "empty-row";
    const emptyTd = document.createElement("td");
    emptyTd.colSpan = 5;
    emptyTd.textContent = canUseLiveFirestore() || localPreviewEnabled ? t("noStudentsFound") : t("emptyTableText");
    emptyTr.appendChild(emptyTd);
    studentsTableBody.appendChild(emptyTr);
    return;
  }

  students.forEach((student) => {
    const tr = document.createElement("tr");

    const nameTd = document.createElement("td");
    nameTd.textContent = student.name || "-";

    const regTd = document.createElement("td");
    regTd.textContent = student.registerNumber || "-";

    const deptTd = document.createElement("td");
    const deptBadge = document.createElement("span");
    deptBadge.className = "dept-pill";
    deptBadge.textContent = student.department || "-";
    deptTd.appendChild(deptBadge);

    const emailTd = document.createElement("td");
    emailTd.textContent = student.email || "-";

    const actionTd = document.createElement("td");
    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "btn btn-danger-outline btn-sm";
    deleteBtn.textContent = t("deleteStudentBtn");
    deleteBtn.addEventListener("click", () => handleDeleteStudent(student.id));
    actionTd.appendChild(deleteBtn);

    tr.append(nameTd, regTd, deptTd, emailTd, actionTd);
    studentsTableBody.appendChild(tr);
  });
}

// ============================================================================
// 13. OPTIONAL BONUS MODULE: FIREBASE AUTHENTICATION
// ============================================================================
function updateAuthUI() {
  if (currentAuthUser) {
    const label = currentAuthUser.isAnonymous
      ? `Guest (${currentAuthUser.uid.slice(0, 8)}...)`
      : currentAuthUser.email || currentAuthUser.uid;
    authUserBadge.classList.add("signed-in");
    authUserBadge.textContent = t("authSignedInAs", label);
    authSignOutBtn.hidden = false;
  } else {
    authUserBadge.classList.remove("signed-in");
    authUserBadge.textContent = t("authSignedOut");
    authSignOutBtn.hidden = true;
  }
}

async function handleAuthAction(mode) {
  setAlert(authFeedback, "", "");

  if (!canUseLiveFirestore() || !auth) {
    setAlert(authFeedback, "error", t("authNeedConfig"));
    return;
  }

  try {
    if (mode === "signout") {
      await signOut(auth);
      setAlert(authFeedback, "success", t("authSignOutSuccess"));
      return;
    }

    if (mode === "anon") {
      await signInAnonymously(auth);
      setAlert(authFeedback, "success", t("authAnonSuccess"));
      return;
    }

    const email = authEmailInput.value.trim();
    const password = authPasswordInput.value;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 6) {
      setAlert(authFeedback, "error", t("authInputError"));
      return;
    }

    if (mode === "signup") {
      await createUserWithEmailAndPassword(auth, email, password);
      setAlert(authFeedback, "success", t("authCreateSuccess"));
    } else if (mode === "signin") {
      await signInWithEmailAndPassword(auth, email, password);
      setAlert(authFeedback, "success", t("authSignInSuccess"));
    }
  } catch (err) {
    setAlert(authFeedback, "error", `${t("operationFailed")} ${err.message || err.code}`);
  }
}

// ============================================================================
// 14. EVENT LISTENERS & INITIAL BOOTSTRAP
// ============================================================================
function initEventListeners() {
  // Mobile navbar toggle
  mobileMenuBtn.addEventListener("click", () => {
    const isOpen = navMenu.classList.toggle("open");
    mobileMenuBtn.setAttribute("aria-expanded", String(isOpen));
  });

  navMenu.querySelectorAll(".nav-link").forEach((link) => {
    link.addEventListener("click", () => {
      navMenu.classList.remove("open");
      mobileMenuBtn.setAttribute("aria-expanded", "false");
    });
  });

  // Language switcher (no page reload)
  langEnBtn.addEventListener("click", () => setLanguage("en"));
  langTaBtn.addEventListener("click", () => setLanguage("ta"));

  // Navbar status pill jumps to Step 7 Connection Tester
  navStatusPill.addEventListener("click", () => {
    goToStep(6);
    document.getElementById("guide").scrollIntoView({ behavior: "smooth" });
  });

  // Home Card 3 opens Step 7 Connection Tester directly
  homeTestCard.addEventListener("click", (e) => {
    e.preventDefault();
    goToStep(6);
    document.getElementById("step7-anchor").scrollIntoView({ behavior: "smooth" });
  });

  // Expand / Collapse all Learning cards
  expandAllBtn.addEventListener("click", () => {
    LEARN_TOPICS.forEach((topic) => expandedLearnIds.add(topic.id));
    renderLearnCards();
  });

  collapseAllBtn.addEventListener("click", () => {
    expandedLearnIds.clear();
    renderLearnCards();
  });

  // Tutorial step navigation & completion
  prevStepBtn.addEventListener("click", () => goToStep(currentStepIndex - 1));
  nextStepBtn.addEventListener("click", () => goToStep(currentStepIndex + 1));

  markStepCompleteBtn.addEventListener("click", () => {
    const stepNum = GUIDE_STEPS[currentStepIndex].step;
    if (completedSteps.has(stepNum)) {
      completedSteps.delete(stepNum);
    } else {
      completedSteps.add(stepNum);
    }
    saveCompletedSteps();
    renderTutorialStep();
    updateStatusIndicators();
  });

  // Step 7 live connection test button
  testConnectionBtn.addEventListener("click", runFirebaseConnectionTest);

  // Copy buttons defined statically in HTML (e.g., Auth Bonus snippet)
  document.querySelectorAll(".copy-code-btn[data-copy-target]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetEl = document.getElementById(btn.getAttribute("data-copy-target"));
      if (targetEl) {
        copyTextToClipboard(targetEl.textContent, btn);
      }
    });
  });

  // Student Registration Demo
  localPreviewToggle.addEventListener("change", () => {
    localPreviewEnabled = localPreviewToggle.checked;
    setAlert(formFeedback, "", "");
    setAlert(tableFeedback, "", "");
    updateStatusIndicators();
    if (localPreviewEnabled) {
      loadStudents();
    } else {
      loadedStudents = [];
      renderStudentsTable([]);
      updateStatusIndicators();
    }
  });

  studentForm.addEventListener("submit", handleRegisterStudent);
  viewStudentsBtn.addEventListener("click", loadStudents);

  // Auth Bonus module
  authSignUpBtn.addEventListener("click", () => handleAuthAction("signup"));
  authSignInBtn.addEventListener("click", () => handleAuthAction("signin"));
  authAnonBtn.addEventListener("click", () => handleAuthAction("anon"));
  authSignOutBtn.addEventListener("click", () => handleAuthAction("signout"));

  if (auth) {
    onAuthStateChanged(auth, (user) => {
      currentAuthUser = user;
      updateAuthUI();
    });
  }
}

// Initialize app on load
initEventListeners();
setLanguage(currentLang);
if (canUseLiveFirestore()) {
  loadStudents();
}
