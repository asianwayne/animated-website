(function () {
  const hero = document.getElementById("hero-sequence");
  const canvas = document.getElementById("hero-canvas");
  const loadingOverlay = document.getElementById("loading-overlay");
  const loadingFill = document.getElementById("loading-bar-fill");
  const loadingProgress = document.getElementById("loading-progress");
  const brandTag = document.getElementById("brand-tag");
  const footerYear = document.getElementById("footer-year");
  const panels = [
    document.getElementById("panel-1"),
    document.getElementById("panel-2"),
    document.getElementById("panel-3"),
  ];

  if (footerYear) {
    footerYear.textContent = new Date().getFullYear();
  }

  if (!hero || !canvas) {
    return;
  }

  const context = canvas.getContext("2d");
  if (!context) {
    return;
  }

  const frameDir = hero.dataset.frameDir || "public/frames";
  const maxFrames = Number.parseInt(hero.dataset.maxFrames || "400", 10);
  const images = [];
  let totalFrames = 0;
  let activeFrame = -1;
  let ticking = false;

  function padFrame(frameNumber) {
    return String(frameNumber).padStart(3, "0");
  }

  function framePath(frameNumber) {
    return frameDir + "/ezgif-frame-" + padFrame(frameNumber) + ".jpg";
  }

  function loadImage(src) {
    return new Promise(function (resolve, reject) {
      const image = new Image();
      image.onload = function () {
        resolve(image);
      };
      image.onerror = function () {
        reject(new Error("Unable to load " + src));
      };
      image.src = src;
    });
  }

  async function detectFrameCount(limit) {
    let count = 0;

    for (let frameNumber = 1; frameNumber <= limit; frameNumber += 1) {
      try {
        await loadImage(framePath(frameNumber));
        count = frameNumber;
      } catch (error) {
        break;
      }
    }

    return count;
  }

  function updateLoading(loadedCount, count) {
    const progress = count === 0 ? 100 : Math.round((loadedCount / count) * 100);
    if (loadingFill) {
      loadingFill.style.width = progress + "%";
    }
    if (loadingProgress) {
      loadingProgress.textContent = progress + "%";
    }
  }

  async function preloadFrames(count) {
    let loadedCount = 0;
    const loadTasks = [];

    for (let frameNumber = 1; frameNumber <= count; frameNumber += 1) {
      const loadTask = loadImage(framePath(frameNumber))
        .then(function (image) {
          images[frameNumber - 1] = image;
        })
        .catch(function () {
          images[frameNumber - 1] = null;
        })
        .finally(function () {
          loadedCount += 1;
          updateLoading(loadedCount, count);
        });

      loadTasks.push(loadTask);
    }

    await Promise.all(loadTasks);
  }

  function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    if (activeFrame >= 0) {
      drawFrame(activeFrame);
    }
  }

  function drawFrame(index) {
    const image = images[index];
    if (!image || !image.complete) {
      return;
    }

    activeFrame = index;

    const ratio = Math.max(canvas.width / image.width, canvas.height / image.height);
    const drawWidth = image.width * ratio;
    const drawHeight = image.height * ratio;
    const offsetX = (canvas.width - drawWidth) / 2;
    const offsetY = (canvas.height - drawHeight) / 2;

    context.clearRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, offsetX, offsetY, drawWidth, drawHeight);
  }

  function setActivePanel(progress) {
    const shouldShowBrand = progress > 0.02 && progress < 0.98;
    brandTag.classList.toggle("visible", shouldShowBrand);

    const panelStates = [
      progress >= 0.125 && progress <= 0.35,
      progress >= 0.41 && progress <= 0.64,
      progress >= 0.7 && progress <= 0.95,
    ];

    panels.forEach(function (panel, index) {
      if (!panel) {
        return;
      }
      panel.classList.toggle("active", panelStates[index]);
    });
  }

  function updateHero() {
    ticking = false;

    if (!totalFrames) {
      return;
    }

    const rect = hero.getBoundingClientRect();
    const scrollDistance = Math.max(hero.offsetHeight - window.innerHeight, 1);
    const traveled = Math.min(Math.max(-rect.top, 0), scrollDistance);
    const progress = traveled / scrollDistance;
    const nextFrame = Math.min(totalFrames - 1, Math.round(progress * (totalFrames - 1)));

    if (nextFrame !== activeFrame) {
      drawFrame(nextFrame);
    }

    setActivePanel(progress);
  }

  function requestHeroUpdate() {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(updateHero);
    }
  }

  function setupRevealObserver() {
    const revealItems = document.querySelectorAll(".reveal-card");
    const observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.2,
        rootMargin: "0px 0px -10% 0px",
      }
    );

    revealItems.forEach(function (item) {
      observer.observe(item);
    });
  }

  async function initialize() {
    totalFrames = await detectFrameCount(maxFrames);
    if (!totalFrames) {
      totalFrames = 240;
    }

    await preloadFrames(totalFrames);
    resizeCanvas();
    drawFrame(0);
    setActivePanel(0);
    updateLoading(totalFrames, totalFrames);

    if (loadingOverlay) {
      loadingOverlay.classList.add("hidden");
    }

    setupRevealObserver();
    window.addEventListener("resize", resizeCanvas);
    window.addEventListener("resize", requestHeroUpdate);
    window.addEventListener("scroll", requestHeroUpdate, { passive: true });
    requestHeroUpdate();
  }

  initialize();
})();
