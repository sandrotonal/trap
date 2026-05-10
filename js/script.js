document.addEventListener('DOMContentLoaded', function() {
    // PRELOADER
    const headerNav = document.querySelector('.header-nav');
    window.addEventListener('load', () => {
        setTimeout(() => {
            document.getElementById('preloader').classList.add('done');
            if(headerNav) {
                headerNav.classList.add('show');
            }
        }, 800); // reduced from 1800 to make it faster
    });

    // Fallback if load event doesn't trigger
    setTimeout(() => {
        const preloader = document.getElementById('preloader');
        if (preloader && !preloader.classList.contains('done')) {
            preloader.classList.add('done');
            if(headerNav) headerNav.classList.add('show');
        }
    }, 2500);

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
    const progress = document.getElementById('slideProgress');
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
            if (progress) {
                progress.classList.remove('running');
                void progress.offsetWidth; // trigger reflow
                progress.classList.add('running');
            }
        }

        setTimeout(() => {
            if (progress) progress.classList.add('running');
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
});

