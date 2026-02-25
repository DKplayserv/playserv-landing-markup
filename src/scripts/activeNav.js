export function initActiveNav() {
    const navLinks = document.querySelectorAll('.nav__link[href^="#"]');

    if (!navLinks.length) return;

    const sections = [];

    navLinks.forEach(link => {
        const id = link.getAttribute('href').slice(1);
        const section = document.getElementById(id);
        if (section) {
            sections.push({ id, el: section });
        }
    });

    function setActive(id) {
        navLinks.forEach(link => {
            const linkId = link.getAttribute('href').slice(1);
            link.classList.toggle('nav__link--active', linkId === id);
        });
    }

    const observer = new IntersectionObserver(
        entries => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    setActive(entry.target.id);
                }
            });
        },
        { rootMargin: '-40% 0px -60% 0px' }
    );

    sections.forEach(({ el }) => observer.observe(el));
}
