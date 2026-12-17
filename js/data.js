/* =========================================================
   PORTFOLIO DATA & 3D WORLD ZONES — TAKÁCS RÓBERT
   ========================================================= */
window.PORTFOLIO_DATA = {
    profile: {
        name: "Takács Róbert",
        role: "Test Automation Framework Developer @ evosoft",
        student: "Computer Science Engineering Student",
        location: "Budapest XI.ker | 9700 Szombathely",
        email: "takacsrobi27@gmail.com",
        github: "https://github.com/takacsrobi",
        linkedin: "https://www.linkedin.com/in/takacsrobi/",
        avatar: "assets/profil.jpg",
        aboutPhoto: "assets/aboutme.jpg",
        memePhoto: "assets/vs.jpg",
        stats: [
            { value: "1+ yr", label: "IT Experience" },
            { value: "4", label: "GitHub Projects" },
            { value: "BSc", label: "Óbuda University" }
        ]
    },

    projects: [
        {
            id: "project-tumor",
            title: "Tumor Growth Surrogate",
            shortTitle: "Tumor ODE AI",
            eyebrow: "Neural Network · ODE Simulation",
            url: "https://github.com/takacsrobi/Tumor-project-based-on-ODE-modell-basic",
            tag: "Python · Neural Net",
            accent: "#38bdf8",
            icon: "fa-dna",
            summary: "Neural network surrogate predicting full 105-day tumor volume trajectories from a 4-state ODE chemotherapy simulator.",
            highlights: [
                "Trained on 50,000 synthetic trajectories from the 4-state ODE tumor growth model.",
                "Achieved 99.5% agreement with the reference simulator and 5.20% MAPE using GELU activation.",
                "Delivers an approximate 1,800× speedup over strict numerical ODE simulation."
            ],
            padPos: { x: -21, z: -26.5 },
            monumentPos: { x: -21, z: -34.5 }
        },
        {
            id: "project-mri",
            title: "Brain MRI Classification",
            shortTitle: "Brain MRI ML",
            eyebrow: "Computer Vision · Machine Learning",
            url: "https://github.com/takacsrobi/Brain-MRI-Classification",
            tag: "Python · ML · Vision",
            accent: "#60a5fa",
            icon: "fa-brain",
            summary: "Brain tumor classification pipeline combining classical image processing with cross-validated machine learning models.",
            highlights: [
                "Preprocessing pipeline: 5×5 Gaussian filtering, histogram equalization, Sobel & Canny edges.",
                "Evaluated on 3-class (glioma, meningioma, pituitary) and 4-class (+ no tumor) MRI datasets.",
                "SVM reached 94.4% validation accuracy on 4 classes and 93.9% on 3 classes (5-fold CV)."
            ],
            padPos: { x: -7, z: -30 },
            monumentPos: { x: -7, z: -38 }
        },
        {
            id: "project-wine",
            title: "Red Wine Quality ML",
            shortTitle: "Red Wine ML",
            eyebrow: "Data Science · Predictive Modeling",
            url: "https://github.com/takacsrobi/red-wine-quality-prediction-ml",
            tag: "Python · Data Science",
            accent: "#f43f5e",
            icon: "fa-wine-glass",
            summary: "Predicting Portuguese red wine quality scores on a 0–10 scale using 11 physicochemical laboratory measurements.",
            highlights: [
                "Cleaned 1,359 deduplicated samples with 5-fold cross-validation across linear and tree models.",
                "11-feature linear regression reduced test RMSE by 18.2% compared with the mean baseline.",
                "Final test RMSE of 0.6658 with strong validation-to-test consistency (0.6631)."
            ],
            padPos: { x: 7, z: -30 },
            monumentPos: { x: 7, z: -38 }
        },
        {
            id: "project-setbro",
            title: "SetBro",
            shortTitle: "SetBro App",
            eyebrow: "Cross-Platform Mobile & Desktop",
            url: "https://github.com/takacsrobi/SetBro",
            tag: "C# · .NET MAUI",
            accent: "#34d399",
            icon: "fa-dumbbell",
            summary: "Offline workout tracker for Android and Windows built with C#, XAML, .NET 9 MAUI, and local SQLite storage.",
            highlights: [
                "Log sets, reps, and weights with automatic prefill from your previous exercise entries.",
                "Attach camera or gallery photos and notes, and share formatted workout summaries.",
                "Clean MVVM architecture powered by CommunityToolkit.Mvvm and MAUI Shell navigation."
            ],
            padPos: { x: 21, z: -26.5 },
            monumentPos: { x: 21, z: -34.5 }
        }
    ],

    about: {
        intro: "Hi, I'm Róbert Takács, an enthusiastic Computer Science Engineering student at Óbuda University. My passion for the world of IT began at a young age, and ever since, I have been continuously exploring and learning new technologies. I enjoy problem-solving and creative challenges.",
        interests: "In my free time, I enjoy exploring software development and reading tech-related articles, with a strong focus on building and testing AI and neural networks. Outside of tech, I love going on hikes and unwinding at the gym on a weekly basis.",
        facts: [
            { icon: "fa-graduation-cap", text: "Óbuda University · CS BSc" },
            { icon: "fa-briefcase", text: "evosoft Hungary Kft." },
            { icon: "fa-location-dot", text: "Budapest XI.ker · Szombathely" }
        ],
        chips: [
            { icon: "fa-code", label: "Software Dev" },
            { icon: "fa-diagram-project", label: "AI & Neural Nets" },
            { icon: "fa-mountain", label: "Hiking" },
            { icon: "fa-dumbbell", label: "Gym" }
        ]
    },

    work: [
        {
            id: "work-evosoft",
            role: "Test Automation Framework Developer",
            company: "evosoft Hungary Kft.",
            period: "May 2026 – Present",
            current: true,
            url: "https://www.evosoft.hu/",
            logo: "assets/evosoft.jpg",
            logoBg: "#ffffff",
            logoFit: "contain",
            logoScale: 1.38,
            desc: "Developing automated test frameworks and C# test suites for Siemens SINAMICS drives."
        },
        {
            id: "work-szerencsejatek",
            role: "Test Automation Intern",
            company: "Szerencsejáték Zrt.",
            period: "February 2026 – April 2026",
            current: false,
            url: "https://www.szerencsejatek.hu",
            logo: "assets/SzerencsejatekZrt.jpg",
            logoBg: "#10200b",
            logoFit: "cover",
            logoScale: 1,
            desc: "Hands-on internship focused on software test automation and quality assurance."
        },
        {
            id: "work-danucem",
            role: "IT Operations Trainee",
            company: "Danucem Magyarország Kft.",
            period: "March 2025 – February 2026",
            current: false,
            url: "https://www.danucem.hu",
            logo: "assets/Danucem_.jpg",
            logoBg: "#e8e8e8",
            logoFit: "contain",
            logoScale: 1.28,
            desc: "11 months supporting enterprise IT operations, system administration, and troubleshooting."
        }
    ],

    education: [
        {
            degree: "Computer Science Engineering, BSc",
            school: "Óbuda University",
            period: "2023 – Present",
            level: "BSc",
            current: true,
            location: "Budapest, Hungary",
            url: "https://uni-obuda.hu",
            logo: "assets/oe.jpg",
            logoBg: "#152850",
            logoClass: "oe"
        },
        {
            degree: "General Certificate of Secondary Education",
            school: "Premontrei Rendi Szent Norbert Gimnázium",
            period: "2018 – 2023",
            level: "High School",
            current: false,
            location: "Szombathely, Hungary",
            url: "https://iskola.szent-norbert.hu/",
            logo: "assets/premo.png",
            logoBg: "#ffffff",
            logoClass: "premo"
        }
    ],

    skills: [
        {
            name: "C#",
            isCSharp: true,
            desc: "I write automated tests in C# for Siemens SINAMICS drives as part of my daily work."
        },
        {
            name: "Test Automation",
            icon: "fa-gears",
            desc: "I develop and maintain automated testing frameworks to ensure software reliability and quality."
        },
        {
            name: "IT Operations",
            icon: "fa-server",
            desc: "11 months of hands-on experience in enterprise IT operations, systems, and troubleshooting."
        },
        {
            name: "AI Tools",
            icon: "fa-brain",
            desc: "I actively integrate AI tools into my daily workflow to speed up coding, debugging, and problem-solving."
        }
    ],

    zones: [
        { id: "home",      label: "Start Plaza",     navLabel: "Start",    icon: "fa-house",          x: 0,   z: 7,   heading: 0,                color: "#1e90ff" },
        { id: "projects",  label: "Projects Park",   navLabel: "Projects", icon: "fa-folder-open",    x: 0,   z: -24, heading: 0,                color: "#38bdf8" },
        { id: "about",     label: "About Me",        navLabel: "About",    icon: "fa-user",           x: -29, z: -8,  heading: Math.PI / 2,      color: "#a78bfa" },
        { id: "work",      label: "Work Experience", navLabel: "Work",     icon: "fa-briefcase",      x: 31,  z: 0,   heading: -Math.PI / 2,     color: "#34d399" },
        { id: "education", label: "Education",       navLabel: "Edu",      icon: "fa-graduation-cap", x: -29, z: 12,  heading: Math.PI / 2,      color: "#fbbf24" },
        { id: "skills",    label: "Skills Arena",    navLabel: "Skills",   icon: "fa-tools",          x: 24,  z: 25,  heading: -Math.PI * 0.75,  color: "#60a5fa" },
        { id: "contact",   label: "Contact Lounge",  navLabel: "Contact",  icon: "fa-envelope",       x: 0,   z: 28,  heading: Math.PI,          color: "#f472b6" }
    ]
};
