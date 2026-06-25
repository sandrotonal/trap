document.addEventListener('DOMContentLoaded', function() {
    // COOKIE BANNER
    const cookieBanner = document.getElementById('cookieBanner');
    const acceptBtn = document.getElementById('acceptCookies');
    const rejectBtn = document.getElementById('rejectCookies');
    
    if (!localStorage.getItem('cookieConsent')) {
        setTimeout(() => {
            if(cookieBanner) cookieBanner.classList.add('show');
        }, 2000);
    }
    
    if(acceptBtn) {
        acceptBtn.addEventListener('click', () => {
            localStorage.setItem('cookieConsent', 'accepted');
            cookieBanner.classList.remove('show');
        });
    }
    
    if(rejectBtn) {
        rejectBtn.addEventListener('click', () => {
            localStorage.setItem('cookieConsent', 'rejected');
            cookieBanner.classList.remove('show');
        });
    }

    // CURSOR
    const cursor = document.getElementById('cursor');
    if (cursor && window.innerWidth > 768) {
        let cx = 0, cy = 0, tx = 0, ty = 0;
        document.addEventListener('mousemove', e => { tx = e.clientX; ty = e.clientY; });
        function animCursor() {
            cx += (tx - cx) * 0.12;
            cy += (ty - cy) * 0.12;
            cursor.style.transform = `translate(${cx - 4}px, ${cy - 4}px)`;
            requestAnimationFrame(animCursor);
        }
        animCursor();
    }

    // MENU
    const menuBtn = document.getElementById('menuBtn');
    const fsMenu = document.getElementById('fsMenu');
    let menuOpen = false;
    
    if (menuBtn && fsMenu) {
        menuBtn.addEventListener('click', () => {
            menuOpen = !menuOpen;
            menuBtn.classList.toggle('active');
            fsMenu.classList.toggle('open');
            document.body.style.overflow = menuOpen ? 'hidden' : '';
        });
        
        fsMenu.querySelectorAll('a').forEach(a => {
            a.addEventListener('click', () => {
                menuOpen = false;
                menuBtn.classList.remove('active');
                fsMenu.classList.remove('open');
                document.body.style.overflow = '';
            });
        });
    }

    // NAVBAR SCROLL EFFECT
    const headerNav = document.querySelector('.header-nav');
    const handleScroll = () => {
        if (!headerNav) return;
        if (window.scrollY > 50 || document.documentElement.scrollTop > 50) {
            headerNav.classList.add('scrolled');
        } else {
            headerNav.classList.remove('scrolled');
        }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();

    // HERO SLIDER
    const slides = document.querySelectorAll('.hero-slide');
    const slideProgress = document.getElementById('slideProgress');
    const counter = document.getElementById('slideCounter');
    if (slides.length > 0) {
        let current = 0;
        const total = slides.length;
        const interval = 5000;

        function updateCounter() {
            if (!counter) return;
            const num = String(current + 1).padStart(2, '0');
            const tot = String(total).padStart(2, '0');
            counter.textContent = `${num} / ${tot}`;
        }

        function nextSlide() {
            slides[current].classList.remove('active');
            current = (current + 1) % total;
            slides[current].classList.add('active');
            updateCounter();
            if (slideProgress) {
                slideProgress.classList.remove('running');
                void slideProgress.offsetWidth; // trigger reflow
                slideProgress.classList.add('running');
            }
        }

        setTimeout(() => {
            if (slideProgress) slideProgress.classList.add('running');
            updateCounter();
            setInterval(nextSlide, interval);
        }, 1500);
    }

    // SCROLL ANIMATIONS
    const observerOptions = {
        threshold: 0.05,
        rootMargin: '0px 0px -30px 0px'
    };

    const observer = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
                observer.unobserve(entry.target);
            }
        });
    }, observerOptions);

    document.querySelectorAll('.fade-up, .img-reveal').forEach(el => observer.observe(el));

    // PARALLAX SCROLL EFFECT (disabled on hero to prevent black screens)
    let ticking = false;
    const parallaxElements = document.querySelectorAll('.parallax-bg');
    
    function updateParallax() {
        const scrolled = window.pageYOffset;
        parallaxElements.forEach(el => {
            const speed = 0.5;
            el.style.transform = `translateY(${scrolled * speed}px)`;
        });
        ticking = false;
    }
    
    window.addEventListener('scroll', () => {
        if (!ticking && window.innerWidth > 768) {
            window.requestAnimationFrame(updateParallax);
            ticking = true;
        }
    }, { passive: true });

    // SMOOTH SCROLL FOR ANCHOR LINKS
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            const href = this.getAttribute('href');
            if (href === '#' || href === '') return;
            
            e.preventDefault();
            const target = document.querySelector(href);
            if (target) {
                target.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        });
    });
});

