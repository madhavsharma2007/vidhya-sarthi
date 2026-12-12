const MAX_SCROLL = 3000;
const IMAGES = [
  "https://images.unsplash.com/photo-1519608487953-e999c86e7455?auto=format&fit=crop&w=600&q=85",
  "https://images.unsplash.com/photo-1535223289827-42f1e9919769?auto=format&fit=crop&w=600&q=85",
  "https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=600&q=85",
  "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=600&q=85",
  "https://images.unsplash.com/photo-1531297484001-80022131f5a1?auto=format&fit=crop&w=600&q=85",
  "https://images.unsplash.com/photo-1488590528505-98d2b5aba04b?auto=format&fit=crop&w=600&q=85",
  "https://images.unsplash.com/photo-1497366811353-6870744d04b2?auto=format&fit=crop&w=600&q=85",
  "https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=600&q=85",
  "https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&w=600&q=85",
  "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=600&q=85",
  "https://images.unsplash.com/photo-1550745165-9bc0b252726f?auto=format&fit=crop&w=600&q=85",
  "https://images.unsplash.com/photo-1535223289827-42f1e9919769?auto=format&fit=crop&w=600&q=85",
  "https://images.unsplash.com/photo-1518432031352-d6fc5c10da5a?auto=format&fit=crop&w=600&q=85",
  "https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=600&q=85",
  "https://images.unsplash.com/photo-1517976487492-5750f3195933?auto=format&fit=crop&w=600&q=85",
  "https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&w=600&q=85",
  "https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=600&q=85",
  "https://images.unsplash.com/photo-1527430253228-e93688616381?auto=format&fit=crop&w=600&q=85",
  "https://images.unsplash.com/photo-1485827404703-89b55fcc595e?auto=format&fit=crop&w=600&q=85",
  "https://images.unsplash.com/photo-1558346490-a72e53ae2d4f?auto=format&fit=crop&w=600&q=85"
];

const hero = document.getElementById('hero');
const stage = document.getElementById('card-stage');
const introCopy = document.getElementById('intro-copy');
const exploreCopy = document.getElementById('explore-copy');
const progressBar = document.getElementById('progress-bar');

let virtualScroll = 0;
let morphValue = 0;
let introPhase = 'scatter';
let parallaxValue = 0;
let targetParallax = 0;
let size = { width: hero.offsetWidth, height: hero.offsetHeight };

const cards = IMAGES.map((src, index) => {
  const card = document.createElement('article');
  card.className = 'flip-card';
  card.innerHTML = `
    <div class="flip-inner">
      <div class="card-face">
        <img src="${src}" alt="Innovation ${index + 1}" draggable="false">
      </div>
      <div class="card-face card-back"><span>Details</span></div>
    </div>`;
  stage.appendChild(card);
  return {
    element: card,
    scatter: {
      x: (Math.random() - .5) * Math.min(window.innerWidth * 1.2, 1500),
      y: (Math.random() - .5) * Math.min(window.innerHeight * .9, 1000),
      rotation: (Math.random() - .5) * 180,
      scale: .6,
      opacity: 0
    }
  };
});

function lerp(start, end, amount) {
  return start + (end - start) * amount;
}

function clamp(value, minimum, maximum) {
  return Math.min(Math.max(value, minimum), maximum);
}

function updateSize() {
  size = { width: hero.offsetWidth, height: hero.offsetHeight };
}

function setScroll(nextScroll) {
  virtualScroll = clamp(nextScroll, 0, MAX_SCROLL);
  morphValue = clamp(virtualScroll / 600, 0, 1);
  progressBar.style.height = `${(virtualScroll / MAX_SCROLL) * 100}%`;
  introCopy.style.opacity = `${clamp(1 - morphValue * 1.8, 0, 1)}`;
  introCopy.style.filter = `blur(${morphValue * 10}px)`;
  introCopy.style.transform = `translate(-50%, calc(-50% - ${morphValue * 20}px))`;
  exploreCopy.classList.toggle('visible', morphValue > .72);
  render();
}

function render() {
  parallaxValue = lerp(parallaxValue, targetParallax, .08);
  const isMobile = size.width < 768;
  const minDimension = Math.min(size.width, size.height);
  const circleRadius = Math.min(minDimension * .35, 350);
  const baseRadius = Math.min(size.width, size.height * 1.5);
  const arcRadius = baseRadius * (isMobile ? 1.4 : 1.1);
  const arcApexY = size.height * (isMobile ? .38 : .25);
  const arcCenterY = arcApexY + arcRadius;
  const spreadAngle = isMobile ? 100 : 130;
  const startAngle = -90 - (spreadAngle / 2);
  const step = spreadAngle / (cards.length - 1);
  const scrollProgress = clamp((virtualScroll - 600) / (MAX_SCROLL - 600), 0, 1);
  const boundedRotation = -scrollProgress * spreadAngle * .8;

  cards.forEach((card, index) => {
    let target;

    if (introPhase === 'scatter') {
      target = card.scatter;
    } else if (introPhase === 'line') {
      const lineSpacing = isMobile ? 58 : 70;
      const lineTotalWidth = cards.length * lineSpacing;
      target = {
        x: index * lineSpacing - lineTotalWidth / 2,
        y: 0,
        rotation: 0,
        scale: 1,
        opacity: 1
      };
    } else {
      const circleAngle = (index / cards.length) * 360;
      const circleRad = circleAngle * Math.PI / 180;
      const circlePosition = {
        x: Math.cos(circleRad) * circleRadius,
        y: Math.sin(circleRad) * circleRadius,
        rotation: circleAngle + 90
      };

      const arcAngle = startAngle + index * step + boundedRotation;
      const arcRad = arcAngle * Math.PI / 180;
      const arcPosition = {
        x: Math.cos(arcRad) * arcRadius + parallaxValue,
        y: Math.sin(arcRad) * arcRadius + arcCenterY,
        rotation: arcAngle + 90,
        scale: isMobile ? 1.35 : 1.8
      };

      target = {
        x: lerp(circlePosition.x, arcPosition.x, morphValue),
        y: lerp(circlePosition.y, arcPosition.y, morphValue),
        rotation: lerp(circlePosition.rotation, arcPosition.rotation, morphValue),
        scale: lerp(1, arcPosition.scale, morphValue),
        opacity: 1
      };
    }

    card.element.style.transform =
      `translate(-50%, -50%) translate(${target.x}px, ${target.y}px) rotate(${target.rotation}deg) scale(${target.scale})`;
    card.element.style.opacity = target.opacity;
  });

  if (introPhase === 'circle') requestAnimationFrame(render);
}

hero.addEventListener('wheel', event => {
  event.preventDefault();
  setScroll(virtualScroll + event.deltaY);
}, { passive: false });

let touchStartY = 0;
hero.addEventListener('touchstart', event => {
  touchStartY = event.touches[0].clientY;
}, { passive: true });

hero.addEventListener('touchmove', event => {
  event.preventDefault();
  const touchY = event.touches[0].clientY;
  setScroll(virtualScroll + (touchStartY - touchY));
  touchStartY = touchY;
}, { passive: false });

hero.addEventListener('mousemove', event => {
  const rect = hero.getBoundingClientRect();
  const normalizedX = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  targetParallax = normalizedX * 100;
});

window.addEventListener('resize', updateSize);

setTimeout(() => {
  introPhase = 'line';
  setScroll(virtualScroll);
}, 500);

setTimeout(() => {
  introPhase = 'circle';
  setScroll(virtualScroll);
  requestAnimationFrame(render);
}, 2500);

setScroll(0);
