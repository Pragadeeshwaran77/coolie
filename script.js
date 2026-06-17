document.addEventListener("DOMContentLoaded", () => {
    
    // --- 1. Target Cursor Effect ---
    const initTargetCursor = () => {
        const hasTouchScreen = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
        const isSmallScreen = window.innerWidth <= 768;
        const userAgent = navigator.userAgent || navigator.vendor || window.opera;
        const mobileRegex = /android|webos|iphone|ipad|ipod|blackberry|iemobile|opera mini/i;
        const isMobileUserAgent = mobileRegex.test(userAgent.toLowerCase());
        if ((hasTouchScreen && isSmallScreen) || isMobileUserAgent) return;

        const wrapper = document.createElement('div');
        wrapper.className = 'target-cursor-wrapper';
        const dot = document.createElement('div');
        dot.className = 'target-cursor-dot';
        wrapper.appendChild(dot);
        const corners = ['tl', 'tr', 'br', 'bl'].map(dir => {
            const corner = document.createElement('div');
            corner.className = `target-cursor-corner corner-${dir}`;
            wrapper.appendChild(corner);
            return corner;
        });
        document.body.appendChild(wrapper);
        document.body.style.cursor = 'none';

        const spinDuration = 2;
        const hoverDuration = 0.2;
        const parallaxOn = true;
        const constants = { borderWidth: 3, cornerSize: 12 };
        const targetSelector = 'a, button, .team-card, .scroll-indicator, .close-modal';

        let spinTl = gsap.timeline({ repeat: -1 }).to(wrapper, { rotation: "+=360", duration: spinDuration, ease: "none" });
        let activeTarget = null;
        let targetCornerPositions = null;
        let activeStrength = { current: 0 };
        let isActive = false;
        let currentLeaveHandler = null;
        let resumeTimeout = null;

        gsap.set(wrapper, { xPercent: -50, yPercent: -50, x: window.innerWidth / 2, y: window.innerHeight / 2 });

        const { cornerSize } = constants;
        const basePositions = [
            { x: -cornerSize * 1.5, y: -cornerSize * 1.5 },
            { x: cornerSize * 0.5, y: -cornerSize * 1.5 },
            { x: cornerSize * 0.5, y: cornerSize * 0.5 },
            { x: -cornerSize * 1.5, y: cornerSize * 0.5 }
        ];
        corners.forEach((corner, i) => gsap.set(corner, { x: basePositions[i].x, y: basePositions[i].y }));

        window.addEventListener('mousemove', e => {
            gsap.to(wrapper, { x: e.clientX, y: e.clientY, duration: 0.1, ease: 'power3.out' });
        });

        const tickerFn = () => {
            if (!targetCornerPositions || !isActive) return;
            const strength = activeStrength.current;
            if (strength === 0) return;
            const cursorX = gsap.getProperty(wrapper, 'x');
            const cursorY = gsap.getProperty(wrapper, 'y');

            corners.forEach((corner, i) => {
                const currentX = gsap.getProperty(corner, 'x');
                const currentY = gsap.getProperty(corner, 'y');
                const targetX = targetCornerPositions[i].x - cursorX;
                const targetY = targetCornerPositions[i].y - cursorY;
                const finalX = currentX + (targetX - currentX) * strength;
                const finalY = currentY + (targetY - currentY) * strength;
                const duration = strength >= 0.99 ? (parallaxOn ? 0.2 : 0) : 0.05;

                gsap.to(corner, { x: finalX, y: finalY, duration: duration, ease: duration === 0 ? 'none' : 'power1.out', overwrite: 'auto' });
            });
        };

        window.addEventListener('mousedown', () => {
            gsap.to(dot, { scale: 0.7, duration: 0.3 });
            gsap.to(wrapper, { scale: 0.9, duration: 0.2 });
        });

        window.addEventListener('mouseup', () => {
            gsap.to(dot, { scale: 1, duration: 0.3 });
            gsap.to(wrapper, { scale: 1, duration: 0.2 });
        });

        const enterHandler = e => {
            const target = e.target.closest(targetSelector);
            if (!target || activeTarget === target) return;
            if (activeTarget && currentLeaveHandler) activeTarget.removeEventListener('mouseleave', currentLeaveHandler);
            if (resumeTimeout) clearTimeout(resumeTimeout);

            activeTarget = target;
            corners.forEach(corner => gsap.killTweensOf(corner));
            gsap.killTweensOf(wrapper, 'rotation');
            spinTl.pause();
            gsap.set(wrapper, { rotation: 0 });

            const rect = target.getBoundingClientRect();
            const { borderWidth, cornerSize } = constants;
            
            targetCornerPositions = [
                { x: rect.left - borderWidth, y: rect.top - borderWidth },
                { x: rect.right + borderWidth - cornerSize, y: rect.top - borderWidth },
                { x: rect.right + borderWidth - cornerSize, y: rect.bottom + borderWidth - cornerSize },
                { x: rect.left - borderWidth, y: rect.bottom + borderWidth - cornerSize }
            ];

            isActive = true;
            gsap.ticker.add(tickerFn);
            gsap.to(activeStrength, { current: 1, duration: hoverDuration, ease: 'power2.out' });

            const cursorX = gsap.getProperty(wrapper, 'x');
            const cursorY = gsap.getProperty(wrapper, 'y');

            corners.forEach((corner, i) => {
                gsap.to(corner, { x: targetCornerPositions[i].x - cursorX, y: targetCornerPositions[i].y - cursorY, duration: 0.2, ease: 'power2.out' });
            });

            const leaveHandler = () => {
                gsap.ticker.remove(tickerFn);
                isActive = false;
                targetCornerPositions = null;
                gsap.set(activeStrength, { current: 0, overwrite: true });
                activeTarget = null;
                gsap.killTweensOf(corners);
                
                corners.forEach((corner, i) => {
                    gsap.to(corner, { x: basePositions[i].x, y: basePositions[i].y, duration: 0.3, ease: 'power3.out' });
                });

                resumeTimeout = setTimeout(() => {
                    if (!activeTarget) {
                        const currentRotation = gsap.getProperty(wrapper, 'rotation');
                        const normalizedRotation = currentRotation % 360;
                        spinTl.kill();
                        spinTl = gsap.timeline({ repeat: -1 }).to(wrapper, { rotation: "+=360", duration: spinDuration, ease: "none" });
                        gsap.to(wrapper, {
                            rotation: normalizedRotation + 360,
                            duration: spinDuration * (1 - normalizedRotation / 360),
                            ease: "none",
                            onComplete: () => spinTl.restart()
                        });
                    }
                }, 50);
                target.removeEventListener('mouseleave', leaveHandler);
            };
            currentLeaveHandler = leaveHandler;
            target.addEventListener('mouseleave', leaveHandler);
        };

        window.addEventListener('mouseover', enterHandler);
        window.addEventListener('scroll', () => {
            if (!activeTarget) return;
            const mouseX = gsap.getProperty(wrapper, 'x');
            const mouseY = gsap.getProperty(wrapper, 'y');
            const elementUnderMouse = document.elementFromPoint(mouseX, mouseY);
            const isStillOverTarget = elementUnderMouse && elementUnderMouse.closest(targetSelector) === activeTarget;
            if (!isStillOverTarget && currentLeaveHandler) currentLeaveHandler();
        }, { passive: true });
    };
    initTargetCursor();

    // --- 1.1 Decrypted Text Effect ---
    class DecryptedText {
        constructor(element, options = {}) {
            this.element = element;
            this.originalText = element.textContent.trim();
            this.element.textContent = ''; // clear original
            
            this.options = Object.assign({
                speed: 50,
                maxIterations: 10,
                characters: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz!@#$%^&*()_+',
                animateOn: 'hover', // 'hover', 'view'
            }, options);

            this.availableChars = this.options.characters.split('');
            this.isAnimating = false;
            this.interval = null;
            this.currentIteration = 0;

            this.wrapper = document.createElement('span');
            this.wrapper.style.display = 'inline-block';
            this.wrapper.style.whiteSpace = 'pre-wrap';
            this.element.appendChild(this.wrapper);
            
            this.displayText(this.originalText);

            if (this.options.animateOn === 'hover') {
                this.element.addEventListener('mouseenter', () => this.startAnimation());
                this.element.addEventListener('mouseleave', () => this.resetText());
            } else if (this.options.animateOn === 'view') {
                this.initObserver();
            }
        }

        getRandomChar() {
            return this.availableChars[Math.floor(Math.random() * this.availableChars.length)];
        }

        shuffleText() {
            return this.originalText.split('').map(char => {
                if (char === ' ') return ' ';
                return this.getRandomChar();
            }).join('');
        }

        displayText(text) {
            this.wrapper.textContent = text;
        }

        startAnimation() {
            if (this.isAnimating) return;
            this.isAnimating = true;
            this.currentIteration = 0;

            this.interval = setInterval(() => {
                this.displayText(this.shuffleText());
                this.currentIteration++;
                
                if (this.currentIteration >= this.options.maxIterations) {
                    clearInterval(this.interval);
                    this.isAnimating = false;
                    this.displayText(this.originalText);
                }
            }, this.options.speed);
        }

        resetText() {
            clearInterval(this.interval);
            this.isAnimating = false;
            this.displayText(this.originalText);
        }

        initObserver() {
            const observer = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        this.startAnimation();
                        observer.unobserve(this.element);
                    }
                });
            }, { threshold: 0.1 });
            observer.observe(this.element);
        }
    }

    // Initialize DecryptedText on elements
    document.querySelectorAll('.tagline, .section-header h2').forEach(el => {
        new DecryptedText(el, { animateOn: 'view', maxIterations: 15 });
    });
    document.querySelectorAll('.member-alias').forEach(el => {
        new DecryptedText(el, { animateOn: 'hover', maxIterations: 10, characters: 'ABCD1234!?' });
    });

    // --- 2. Loading Screen & Initial Animations ---
    // Loading screen removed. Start hero animations immediately.
    setTimeout(() => {
        startHeroAnimations();
    }, 100);


    function startHeroAnimations() {
        const tl = gsap.timeline();
        tl.to('.massive-title', { opacity: 1, scale: 1, duration: 1.5, ease: "power4.out" })
          .to('.tagline', { opacity: 1, y: 0, duration: 1, ease: "power3.out" }, "-=1")
          .to('.typing-container', { opacity: 1, duration: 1 }, "-=0.5")
          .to('.scroll-indicator', { opacity: 1, duration: 1 }, "-=0.5");
    }

    // --- 3. Typing Effect ---
    const words = ["Coders", "Designers", "Thinkers", "Hackers", "Innovators", "Problem Solvers"];
    const typedTextSpan = document.getElementById("typed-text");
    const typingDelay = 150;
    const erasingDelay = 100;
    const newTextDelay = 2000; // Delay between current and next text
    let wordIndex = 0;
    let charIndex = 0;

    function type() {
        if (charIndex < words[wordIndex].length) {
            typedTextSpan.textContent += words[wordIndex].charAt(charIndex);
            charIndex++;
            setTimeout(type, typingDelay);
        } else {
            setTimeout(erase, newTextDelay);
        }
    }

    function erase() {
        if (charIndex > 0) {
            typedTextSpan.textContent = words[wordIndex].substring(0, charIndex - 1);
            charIndex--;
            setTimeout(erase, erasingDelay);
        } else {
            wordIndex++;
            if (wordIndex >= words.length) wordIndex = 0;
            setTimeout(type, typingDelay + 1100);
        }
    }

    // Start typing effect slightly after load
    setTimeout(() => {
        if (typedTextSpan) type();
    }, 2500);

    // --- 4. Letter Glitch Background ---
    const canvas = document.getElementById('glitch-canvas');
    if (canvas) {
        const ctx = canvas.getContext('2d');
        const glitchColors = ["#2b4539", "#61dca3", "#61b3dc"];
        const glitchSpeed = 50;
        const smooth = true;
        const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ!@#$&*()-_+=/[]{};:<>.,0123456789';
        const lettersAndSymbols = Array.from(characters);

        const fontSize = 16;
        const charWidth = 10;
        const charHeight = 20;

        let letters = [];
        let grid = { columns: 0, rows: 0 };
        let lastGlitchTime = Date.now();
        let animationId;

        const getRandomChar = () => lettersAndSymbols[Math.floor(Math.random() * lettersAndSymbols.length)];
        const getRandomColor = () => glitchColors[Math.floor(Math.random() * glitchColors.length)];

        const hexToRgb = hex => {
            const shorthandRegex = /^#?([a-f\d])([a-f\d])([a-f\d])$/i;
            hex = hex.replace(shorthandRegex, (m, r, g, b) => r + r + g + g + b + b);
            const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
            return result ? {
                r: parseInt(result[1], 16),
                g: parseInt(result[2], 16),
                b: parseInt(result[3], 16)
            } : null;
        };

        const interpolateColor = (start, end, factor) => {
            const r = Math.round(start.r + (end.r - start.r) * factor);
            const g = Math.round(start.g + (end.g - start.g) * factor);
            const b = Math.round(start.b + (end.b - start.b) * factor);
            return `rgb(${r}, ${g}, ${b})`;
        };

        const resizeCanvas = () => {
            const dpr = window.devicePixelRatio || 1;
            const width = window.innerWidth;
            const height = window.innerHeight;

            canvas.width = width * dpr;
            canvas.height = height * dpr;
            canvas.style.width = `${width}px`;
            canvas.style.height = `${height}px`;

            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

            grid.columns = Math.ceil(width / charWidth);
            grid.rows = Math.ceil(height / charHeight);
            
            const totalLetters = grid.columns * grid.rows;
            letters = Array.from({ length: totalLetters }, () => ({
                char: getRandomChar(),
                color: getRandomColor(),
                targetColor: getRandomColor(),
                colorProgress: 1
            }));
            drawLetters();
        };

        const drawLetters = () => {
            if (letters.length === 0) return;
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.font = `${fontSize}px monospace`;
            ctx.textBaseline = 'top';

            letters.forEach((letter, index) => {
                const x = (index % grid.columns) * charWidth;
                const y = Math.floor(index / grid.columns) * charHeight;
                ctx.fillStyle = letter.color;
                ctx.fillText(letter.char, x, y);
            });
        };

        const updateLetters = () => {
            if (letters.length === 0) return;
            const updateCount = Math.max(1, Math.floor(letters.length * 0.05));

            for (let i = 0; i < updateCount; i++) {
                const index = Math.floor(Math.random() * letters.length);
                if (!letters[index]) continue;

                letters[index].char = getRandomChar();
                letters[index].targetColor = getRandomColor();

                if (!smooth) {
                    letters[index].color = letters[index].targetColor;
                    letters[index].colorProgress = 1;
                } else {
                    letters[index].colorProgress = 0;
                }
            }
        };

        const handleSmoothTransitions = () => {
            let needsRedraw = false;
            letters.forEach(letter => {
                if (letter.colorProgress < 1) {
                    letter.colorProgress += 0.05;
                    if (letter.colorProgress > 1) letter.colorProgress = 1;

                    const startRgb = hexToRgb(letter.color);
                    const endRgb = hexToRgb(letter.targetColor);
                    if (startRgb && endRgb) {
                        letter.color = interpolateColor(startRgb, endRgb, letter.colorProgress);
                        needsRedraw = true;
                    }
                }
            });
            if (needsRedraw) drawLetters();
        };

        const animate = () => {
            const now = Date.now();
            if (now - lastGlitchTime >= glitchSpeed) {
                updateLetters();
                drawLetters();
                lastGlitchTime = now;
            }
            if (smooth) handleSmoothTransitions();
            animationId = requestAnimationFrame(animate);
        };

        let resizeTimeout;
        window.addEventListener('resize', () => {
            clearTimeout(resizeTimeout);
            resizeTimeout = setTimeout(() => {
                cancelAnimationFrame(animationId);
                resizeCanvas();
                animate();
            }, 100);
        });

        // Initialize
        resizeCanvas();
        animate();
    }

    // --- 5. Scroll Animations (GSAP ScrollTrigger) ---
    gsap.registerPlugin(ScrollTrigger);

    // ShuffleText Engine (Vanilla JS Alternative for React Bits Shuffle)
    class ShuffleText {
        constructor(selector, options = {}) {
            this.elements = document.querySelectorAll(selector);
            this.options = Object.assign({
                shuffleTimes: 3,
                duration: 0.8,
                stagger: 0.05,
                scrambleCharset: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%',
                colorTo: '#ffffff',
                triggerOnce: true
            }, options);

            this.init();
        }

        init() {
            this.elements.forEach(el => {
                const text = el.textContent.trim();
                el.innerHTML = '';
                const words = text.split(' ');
                
                let allStrips = [];

                words.forEach((word, wordIndex) => {
                    const wordSpan = document.createElement('span');
                    wordSpan.style.display = 'inline-block';
                    wordSpan.style.whiteSpace = 'nowrap';
                    wordSpan.style.marginRight = '0.3em'; // space between words
                    if(wordIndex === words.length - 1) wordSpan.style.marginRight = '0';

                    word.split('').forEach(char => {
                        // Create a temporary span to measure the char
                        const tempChar = document.createElement('span');
                        tempChar.style.display = 'inline-block';
                        tempChar.textContent = char;
                        wordSpan.appendChild(tempChar);
                    });
                    el.appendChild(wordSpan);
                });

                // Measure and build
                setTimeout(() => {
                    Array.from(el.querySelectorAll('span > span')).forEach(charSpan => {
                        const char = charSpan.textContent;
                        const w = charSpan.getBoundingClientRect().width;
                        const h = charSpan.getBoundingClientRect().height;
                        if(w === 0 || h === 0) return;

                        const parent = charSpan.parentElement;

                        const wrap = document.createElement('span');
                        wrap.style.display = 'inline-block';
                        wrap.style.overflow = 'hidden';
                        wrap.style.width = w + 'px';
                        wrap.style.height = h + 'px';
                        wrap.style.verticalAlign = 'bottom';

                        const inner = document.createElement('span');
                        inner.style.display = 'inline-block';
                        inner.style.whiteSpace = 'normal';
                        inner.style.willChange = 'transform';
                        
                        const rolls = this.options.shuffleTimes;
                        const steps = rolls + 1;
                        
                        const rand = () => this.options.scrambleCharset.charAt(Math.floor(Math.random() * this.options.scrambleCharset.length));

                        const makeChar = (t) => {
                            const c = document.createElement('span');
                            c.textContent = t;
                            c.style.display = 'block';
                            c.style.width = w + 'px';
                            c.style.height = h + 'px';
                            c.style.textAlign = 'center';
                            c.style.lineHeight = h + 'px';
                            return c;
                        };
                        
                        inner.appendChild(makeChar(char)); // Final char at y=0

                        for(let k=0; k<rolls; k++) {
                            inner.appendChild(makeChar(rand()));
                        }

                        const startY = -rolls * h;
                        const finalY = 0;

                        gsap.set(inner, { y: startY });

                        wrap.appendChild(inner);
                        parent.replaceChild(wrap, charSpan);
                        allStrips.push(inner);
                    });

                    // Play animation
                    const duration = this.options.duration;
                    const ease = 'power3.out';
                    
                    const tl = gsap.timeline({
                        scrollTrigger: {
                            trigger: el,
                            start: "top 90%",
                            once: this.options.triggerOnce
                        }
                    });

                    el.style.color = this.options.colorTo;

                    const odd = allStrips.filter((_, i) => i % 2 !== 0);
                    const even = allStrips.filter((_, i) => i % 2 === 0);

                    if(odd.length) {
                        tl.to(odd, {
                            y: 0,
                            duration: duration,
                            ease: ease,
                            stagger: this.options.stagger,
                            force3D: true
                        }, 0);
                    }
                    if(even.length) {
                        const evenStart = odd.length ? (duration + odd.length * this.options.stagger) * 0.7 : 0;
                        tl.to(even, {
                            y: 0,
                            duration: duration,
                            ease: ease,
                            stagger: this.options.stagger,
                            force3D: true
                        }, evenStart);
                    }
                }, 50); // wait for layout
            });
        }
    }

    // Apply ShuffleText Animation
    new ShuffleText('.split-text-target');
    new ShuffleText('.coolie-no', { duration: 1, stagger: 0.05, colorTo: 'var(--gold-primary)' });

    // Team Cards Stagger
    gsap.to(".team-card", {
        scrollTrigger: {
            trigger: "#team",
            start: "top 80%",
        },
        y: 0,
        opacity: 1,
        duration: 0.8,
        stagger: 0.15,
        ease: "back.out(1.7)"
    });

    // --- 5.1 BorderGlow Logic for Team Cards ---
    const glowCards = document.querySelectorAll('.team-card');
    glowCards.forEach(card => {
        const cardFront = card.querySelector('.card-front');
        card.addEventListener('mousemove', (e) => {
            const rect = cardFront.getBoundingClientRect();
            // Calculate mouse position relative to the card-front element
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            cardFront.style.setProperty('--mouse-x', `${x}px`);
            cardFront.style.setProperty('--mouse-y', `${y}px`);
        });
    });

    // Stats Counter Animation
    const statNumbers = document.querySelectorAll('.stat-number');
    statNumbers.forEach(stat => {
        gsap.to(stat, {
            scrollTrigger: {
                trigger: "#stats",
                start: "top 85%"
            },
            innerHTML: stat.getAttribute('data-target'),
            duration: 2,
            snap: { innerHTML: 1 },
            ease: "power2.out"
        });
    });

    // Scroll Indicator Click
    document.querySelector('.scroll-indicator').addEventListener('click', () => {
        window.scrollTo({
            top: document.getElementById('team').offsetTop,
            behavior: 'smooth'
        });
    });

    // --- 6. Modal & Chart Logic ---
    const teamData = {
        luffy: {
            name: "AJAYKUMAR",
            alias: "EREN YEAGER",
            image: "ajaykumar.jpg",
            icon: "fa-wand-magic-sparkles",
            roles: ["Animator", "Blender Artist", "Creative Designer"],
            skills: [90, 85, 95, 70, 60] // Creativity, Technical, Logic, Comm, Leadership
        },
        bala: {
            name: "BALA",
            alias: "",
            image: "bala.jpg",
            icon: "fa-infinity",
            roles: ["Genius Mathematician", "Strategic Thinker"],
            skills: [70, 95, 100, 75, 80]
        },
        hope: {
            name: "KAMAL",
            alias: "HOPE",
            image: "kamal.jpg",
            icon: "fa-code",
            roles: ["Topper", "God of Coding", "Algorithm Master"],
            skills: [80, 100, 95, 85, 90]
        },
        gate: {
            name: "RIJI",
            alias: "GATE",
            image: "riji.jpg",
            icon: "fa-brain",
            roles: ["Logical Thinker", "Analytical Problem Solver", "Weakness: Ladies"],
            skills: [75, 85, 95, 80, 85]
        },
        linux: {
            name: "VASANTHAKUMAR",
            alias: "God of Linux",
            image: "vasanthakumar.jpg",
            icon: "fa-linux",
            roles: ["Networking Engineer", "Terminal Specialist", "Linux Expert", "Full Tech Stack Master"],
            skills: [70, 100, 90, 80, 85]
        },
        stefan: {
            name: "STEFAN",
            alias: "",
            image: "stefan.jpg",
            icon: "fa-shield-halved",
            roles: ["CTF Player", "Java Specialist", "Security Enthusiast"],
            skills: [65, 90, 85, 70, 75]
        },
        pragadeesh: {
            name: "PRAGADEESH",
            alias: "",
            icon: "fa-gamepad",
            roles: ["Gamer", "Steganography Enthusiast", "CTF Player", "Digital Forensics Learner"],
            skills: [85, 80, 85, 70, 60]
        },
        thaya: {
            name: "THAYA",
            alias: "BGMI Specialist",
            image: "thaya.jpg",
            icon: "fa-gamepad",
            roles: ["Gamer", "Gym Guy", "Team Worker"],
            skills: [85, 75, 80, 95, 90]
        }
    };

    const modal = document.getElementById('profile-modal');
    const modalBackdrop = document.querySelector('.modal-backdrop');
    const closeModalBtn = document.querySelector('.close-modal');
    const teamCards = document.querySelectorAll('.team-card');
    
    // Modal Elements to update
    const modalSkills = document.getElementById('modal-skills');
    
    // Pixel Card Engine
    class Pixel {
        constructor(canvas, context, x, y, color, speed, delay) {
            this.width = canvas.width;
            this.height = canvas.height;
            this.ctx = context;
            this.x = x;
            this.y = y;
            this.color = color;
            this.speed = (Math.random() * (0.9 - 0.1) + 0.1) * speed;
            this.size = 0;
            this.sizeStep = Math.random() * 0.4;
            this.minSize = 0.5;
            this.maxSizeInteger = 2;
            this.maxSize = Math.random() * (this.maxSizeInteger - this.minSize) + this.minSize;
            this.delay = delay;
            this.counter = 0;
            this.counterStep = Math.random() * 4 + (this.width + this.height) * 0.01;
            this.isIdle = false;
            this.isReverse = false;
            this.isShimmer = false;
        }

        draw() {
            const centerOffset = this.maxSizeInteger * 0.5 - this.size * 0.5;
            this.ctx.fillStyle = this.color;
            this.ctx.fillRect(this.x + centerOffset, this.y + centerOffset, this.size, this.size);
        }

        appear() {
            this.isIdle = false;
            if (this.counter <= this.delay) {
                this.counter += this.counterStep;
                return;
            }
            if (this.size >= this.maxSize) {
                this.isShimmer = true;
            }
            if (this.isShimmer) {
                this.shimmer();
            } else {
                this.size += this.sizeStep;
            }
            this.draw();
        }

        disappear() {
            this.isShimmer = false;
            this.counter = 0;
            if (this.size <= 0) {
                this.isIdle = true;
                return;
            } else {
                this.size -= 0.1;
            }
            this.draw();
        }

        shimmer() {
            if (this.size >= this.maxSize) {
                this.isReverse = true;
            } else if (this.size <= this.minSize) {
                this.isReverse = false;
            }
            if (this.isReverse) {
                this.size -= this.speed;
            } else {
                this.size += this.speed;
            }
        }
    }

    class PixelCardEngine {
        constructor() {
            this.container = document.getElementById('profile-card');
            this.canvas = document.getElementById('pixel-canvas');
            if(!this.container || !this.canvas) return;

            this.pixels = [];
            this.animationId = null;
            this.timePrevious = performance.now();
            this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

            this.gap = 5;
            this.speed = 35;
            this.colors = '#2b4539,#61dca3,#61b3dc'; 

            this.initPixels();
            this.bindEvents();
            
            // Re-init on resize
            window.addEventListener('resize', () => {
                cancelAnimationFrame(this.animationId);
                this.initPixels();
            });
        }

        getEffectiveSpeed(value) {
            const parsed = parseInt(value, 10);
            if (parsed <= 0 || this.reducedMotion) return 0;
            if (parsed >= 100) return 100 * 0.001;
            return parsed * 0.001;
        }

        initPixels() {
            const rect = this.container.getBoundingClientRect();
            const width = Math.floor(rect.width);
            const height = Math.floor(rect.height);
            if(width === 0 || height === 0) return; // Not visible yet

            const ctx = this.canvas.getContext('2d');

            this.canvas.width = width;
            this.canvas.height = height;

            const colorsArray = this.colors.split(',');
            this.pixels = [];

            for (let x = 0; x < width; x += this.gap) {
                for (let y = 0; y < height; y += this.gap) {
                    const color = colorsArray[Math.floor(Math.random() * colorsArray.length)];
                    const dx = x - width / 2;
                    const dy = y - height / 2;
                    const distance = Math.sqrt(dx * dx + dy * dy);
                    const delay = this.reducedMotion ? 0 : distance;

                    this.pixels.push(new Pixel(this.canvas, ctx, x, y, color, this.getEffectiveSpeed(this.speed), delay));
                }
            }
        }

        doAnimate(fnName) {
            this.animationId = requestAnimationFrame(() => this.doAnimate(fnName));
            const timeNow = performance.now();
            const timePassed = timeNow - this.timePrevious;
            const timeInterval = 1000 / 60;

            if (timePassed < timeInterval) return;
            this.timePrevious = timeNow - (timePassed % timeInterval);

            const ctx = this.canvas.getContext('2d');
            ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

            let allIdle = true;
            for (let i = 0; i < this.pixels.length; i++) {
                const pixel = this.pixels[i];
                pixel[fnName]();
                if (!pixel.isIdle) {
                    allIdle = false;
                }
            }
            if (allIdle) {
                cancelAnimationFrame(this.animationId);
            }
        }

        handleAnimation(name) {
            cancelAnimationFrame(this.animationId);
            this.animationId = requestAnimationFrame(() => this.doAnimate(name));
        }

        bindEvents() {
            this.container.addEventListener('mouseenter', () => this.handleAnimation('appear'));
            this.container.addEventListener('mouseleave', () => this.handleAnimation('disappear'));
            this.container.addEventListener('focus', () => this.handleAnimation('appear'));
            this.container.addEventListener('blur', () => this.handleAnimation('disappear'));
        }
        
        triggerAppear() {
            if (this.canvas.width === 0) {
                this.initPixels();
            }
            this.handleAnimation('appear');
        }
    }

    let pixelCardEngine = null;
    let radarChart = null;

    function openModal(memberId) {
        const data = teamData[memberId];
        if(!data) return;

        // Populate Profile Card
        const pcAvatar = document.getElementById('pc-avatar');
        const pcHandle = document.getElementById('pc-handle');
        const pcName = document.getElementById('pc-name');
        const pcTitle = document.getElementById('pc-title');

        if(data.image) {
            pcAvatar.src = data.image;
            pcAvatar.style.display = 'block';
        } else {
            pcAvatar.src = '';
            pcAvatar.style.display = 'none';
        }
        
        pcHandle.textContent = `@${data.alias || data.name.toLowerCase()}`;
        pcName.textContent = data.name;
        pcTitle.textContent = data.roles[0] || 'Member';

        // Populate roles list
        modalSkills.innerHTML = "";
        data.roles.forEach(role => {
            const li = document.createElement('li');
            li.textContent = role;
            modalSkills.appendChild(li);
        });

        // Setup Chart
        setupChart(data.skills);

        // Show Modal
        modal.classList.add('active');
        document.body.style.overflow = 'hidden'; // Prevent background scrolling

        // Trigger animation
        setTimeout(() => {
            if(!pixelCardEngine) {
                pixelCardEngine = new PixelCardEngine();
            }
            if(pixelCardEngine) {
                pixelCardEngine.initPixels(); 
                pixelCardEngine.triggerAppear();
            }
        }, 50);
    }

    function closeModal() {
        modal.classList.remove('active');
        document.body.style.overflow = '';
        if(radarChart) {
            radarChart.destroy();
            radarChart = null;
        }
    }

    teamCards.forEach(card => {
        card.addEventListener('click', () => {
            const memberId = card.getAttribute('data-member');
            openModal(memberId);
        });
    });

    closeModalBtn.addEventListener('click', closeModal);
    modalBackdrop.addEventListener('click', closeModal);

    // Chart.js Setup
    function setupChart(skillData) {
        const ctx = document.getElementById('skillsRadar').getContext('2d');
        
        if(radarChart) {
            radarChart.destroy();
        }

        Chart.defaults.color = '#A0A0A0';
        Chart.defaults.font.family = "'Montserrat', sans-serif";

        radarChart = new Chart(ctx, {
            type: 'radar',
            data: {
                labels: ['Creativity', 'Technical', 'Logic', 'Communication', 'Leadership'],
                datasets: [{
                    label: 'Skill Level',
                    data: skillData,
                    backgroundColor: 'rgba(212, 175, 55, 0.2)',
                    borderColor: '#61dca3',
                    pointBackgroundColor: '#61b3dc',
                    pointBorderColor: '#000',
                    pointHoverBackgroundColor: '#fff',
                    pointHoverBorderColor: '#61b3dc',
                    borderWidth: 2,
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    r: {
                        angleLines: { color: 'rgba(255, 255, 255, 0.1)' },
                        grid: { color: 'rgba(255, 255, 255, 0.1)' },
                        pointLabels: {
                            color: '#E0E0E0',
                            font: { size: 10 }
                        },
                        ticks: {
                            display: false,
                            min: 0,
                            max: 100
                        }
                    }
                },
                plugins: {
                    legend: { display: false }
                }
            }
        });
    }

});
