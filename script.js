/* =========================================
   1. MINDIG AZ OLDAL TETEJÉN KEZDÜNK
   (Javítja a mobilos beragadást F5 után)
   ========================================= */
if ('scrollRestoration' in history) {
    history.scrollRestoration = 'manual';
}

function resetScroll() {
    window.scrollTo(0, 0);
    document.body.scrollTop = 0;
    document.documentElement.scrollTop = 0;
}

if (window.location.hash) {
    history.replaceState(null, null, window.location.pathname);
    resetScroll();
}

window.addEventListener('load', () => {
    resetScroll();
    setTimeout(resetScroll, 20);
    setTimeout(resetScroll, 100);
    updateScrollState();
});

window.addEventListener('beforeunload', resetScroll);


/* =========================================
   2. DASHBOARD SCROLL-SPY, PROGRESS BAR & SCROLL TOP
   ========================================= */
const sections = document.querySelectorAll('main section[id]');
const navLinks = document.querySelectorAll('.nav-links a');
const scrollTopBtn = document.getElementById('scrollTop');
const scrollProgress = document.getElementById('scrollProgress');

function setActiveNav(sectionId) {
    navLinks.forEach(link => {
        const isMatch = link.getAttribute('href') === `#${sectionId}`;
        link.classList.toggle('active', isMatch);
    });
}

let scrollTicking = false;

function updateScrollState() {
    const scrollY = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;

    // A) Scroll progress bar
    if (scrollProgress && docHeight > 0) {
        const pct = Math.min(100, Math.max(0, (scrollY / docHeight) * 100));
        scrollProgress.style.setProperty('--scroll-progress', `${pct}%`);
    }

    // B) Active dashboard section
    let current = 'home';
    const triggerLine = scrollY + window.innerHeight * 0.35;
    let lastVisibleSection = null;

    sections.forEach(section => {
        if (section.offsetHeight > 0) {
            lastVisibleSection = section;
            if (triggerLine >= section.offsetTop) {
                current = section.getAttribute('id');
            }
        }
    });

    if (docHeight > 0 && scrollY >= docHeight - 40 && lastVisibleSection) {
        current = lastVisibleSection.getAttribute('id');
    }

    setActiveNav(current);

    // C) Scroll Top button visibility
    if (scrollTopBtn) {
        scrollTopBtn.classList.toggle('visible', scrollY > 320);
    }

    scrollTicking = false;
}

window.addEventListener('scroll', () => {
    if (!scrollTicking) {
        window.requestAnimationFrame(updateScrollState);
        scrollTicking = true;
    }
}, { passive: true });

navLinks.forEach(link => {
    link.addEventListener('click', () => {
        const targetId = link.getAttribute('href').replace('#', '');
        setActiveNav(targetId);
    });
});

if (scrollTopBtn) {
    scrollTopBtn.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    });
}


/* =========================================
   3. SCROLL REVEAL ANIMÁCIÓ (BEÚSZÁS)
   ========================================= */
const revealElements = document.querySelectorAll(
    '.section-header, .project-bubble, .bento-card, .exp-item, .edu-card, .skill-card, .footer-card'
);

updateScrollState();

const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add('active');
            observer.unobserve(entry.target);
        }
    });
}, {
    threshold: 0.12
});

revealElements.forEach(el => {
    el.classList.add('reveal');
    revealObserver.observe(el);
});


/* =========================================
   4. FINOM KURZOR-FÉNY DESKTOPON
   ========================================= */
const cursorGlow = document.getElementById('cursorGlow');
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const hasFinePointer = window.matchMedia('(pointer: fine)').matches;

if (cursorGlow && hasFinePointer && !prefersReducedMotion) {
    let targetX = -500;
    let targetY = -500;
    let currentX = -500;
    let currentY = -500;
    let rafId = null;

    function animateGlow() {
        currentX += (targetX - currentX) * 0.12;
        currentY += (targetY - currentY) * 0.12;
        cursorGlow.style.left = `${currentX}px`;
        cursorGlow.style.top = `${currentY}px`;

        if (Math.abs(targetX - currentX) > 0.5 || Math.abs(targetY - currentY) > 0.5) {
            rafId = window.requestAnimationFrame(animateGlow);
        } else {
            rafId = null;
        }
    }

    window.addEventListener('mousemove', e => {
        targetX = e.clientX;
        targetY = e.clientY;
        cursorGlow.style.opacity = '1';
        if (!rafId) {
            rafId = window.requestAnimationFrame(animateGlow);
        }
    }, { passive: true });

    document.addEventListener('mouseleave', () => {
        cursorGlow.style.opacity = '0';
    });
}
