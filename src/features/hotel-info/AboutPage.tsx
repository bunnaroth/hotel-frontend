import { useEffect, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent, WheelEvent as ReactWheelEvent } from "react";
import { ArrowRight, Heart, Leaf, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";

const attractionSlides = [
  {
    name: "Royal Palace",
    image: "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b5/2016_Phnom_Penh%2C_Pa%C5%82ac_Kr%C3%B3lewski%2C_Pawilon_Chanchhaya_%2802%29.jpg/1280px-2016_Phnom_Penh%2C_Pa%C5%82ac_Kr%C3%B3lewski%2C_Pawilon_Chanchhaya_%2802%29.jpg",
    alt: "The Chanchhaya Pavilion at Phnom Penh's Royal Palace",
    credit: "Marcin Konsek · CC BY-SA 4.0",
    source: "https://commons.wikimedia.org/wiki/File:2016_Phnom_Penh,_Pa%C5%82ac_Kr%C3%B3lewski,_Pawilon_Chanchhaya_(02).jpg",
  },
  {
    name: "Wat Phnom",
    image: "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/ba/2016_Phnom_Penh%2C_Wat_Phnom_%2804%29.jpg/1280px-2016_Phnom_Penh%2C_Wat_Phnom_%2804%29.jpg",
    alt: "Wat Phnom temple in Phnom Penh",
    credit: "Marcin Konsek · CC BY-SA 4.0",
    source: "https://commons.wikimedia.org/wiki/File:2016_Phnom_Penh,_Wat_Phnom_(04).jpg",
  },
  {
    name: "Phnom Penh Riverside",
    image: "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ab/Phnom_Penh_Boat_%287251109192%29.jpg/1280px-Phnom_Penh_Boat_%287251109192%29.jpg",
    alt: "A boat on the Mekong near Phnom Penh's riverside",
    credit: "Chris Combe · CC BY 2.0",
    source: "https://commons.wikimedia.org/wiki/File:Phnom_Penh_Boat_(7251109192).jpg",
  },
  {
    name: "Independence Monument",
    image: "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3c/02-Independence_Monument_Phnom_Penh-nX-3.jpg/1280px-02-Independence_Monument_Phnom_Penh-nX-3.jpg",
    alt: "The Independence Monument in Phnom Penh",
    credit: "PsamatheM · CC BY-SA 4.0",
    source: "https://commons.wikimedia.org/wiki/File:02-Independence_Monument_Phnom_Penh-nX-3.jpg",
  },
  {
    name: "Central Market",
    image: "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/aa/Phnom_Penh_Central_Market_-_January_2020_-_1.jpg/1280px-Phnom_Penh_Central_Market_-_January_2020_-_1.jpg",
    alt: "The distinctive yellow Central Market building in Phnom Penh",
    credit: "Mx. Granger · CC0",
    source: "https://commons.wikimedia.org/wiki/File:Phnom_Penh_Central_Market_-_January_2020_-_1.jpg",
  },
  {
    name: "National Museum",
    image: "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/44/2016_Phnom_Penh%2C_Muzeum_Narodowe_Kambod%C5%BCy_%2807%29.jpg/1280px-2016_Phnom_Penh%2C_Muzeum_Narodowe_Kambod%C5%BCy_%2807%29.jpg",
    alt: "The red-roofed National Museum of Cambodia",
    credit: "Marcin Konsek · CC BY-SA 4.0",
    source: "https://commons.wikimedia.org/wiki/File:2016_Phnom_Penh,_Muzeum_Narodowe_Kambod%C5%BCy_(07).jpg",
  },
  {
    name: "Wat Ounalom",
    image: "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/47/03-Wat_Ounalom-nX-14.jpg/1280px-03-Wat_Ounalom-nX-14.jpg",
    alt: "Full view of the pagoda at Wat Ounalom in Phnom Penh",
    credit: "PsamatheM · CC BY-SA 4.0",
    source: "https://commons.wikimedia.org/wiki/File:03-Wat_Ounalom-nX-14.jpg",
  },
  {
    name: "Apsara Dance",
    image: "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/98/Apsara_Dance%2C_Siem_Reap%2C_Cambodia%2C_Oct._2008.jpg/1280px-Apsara_Dance%2C_Siem_Reap%2C_Cambodia%2C_Oct._2008.jpg",
    alt: "Cambodian dancers performing a traditional Apsara dance",
    credit: "shankar s. · CC BY 2.0",
    source: "https://commons.wikimedia.org/wiki/File:Apsara_Dance,_Siem_Reap,_Cambodia,_Oct._2008.jpg",
  },
  {
    name: "Fish Amok",
    image: "https://upload.wikimedia.org/wikipedia/commons/0/01/Cambodian_Fish_Amok.jpg",
    alt: "A serving of Cambodian fish amok",
    credit: "Stefan Fussan · CC BY-SA 3.0",
    source: "https://commons.wikimedia.org/wiki/File:Cambodian_Fish_Amok.jpg",
  },
  {
    name: "Tuk-tuk Ride",
    image: "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4a/2016_Phnom_Penh%2C_Kambod%C5%BCa%C5%84ski_tuk-tuk_%2801%29.jpg/1280px-2016_Phnom_Penh%2C_Kambod%C5%BCa%C5%84ski_tuk-tuk_%2801%29.jpg",
    alt: "A Cambodian tuk-tuk on a Phnom Penh street",
    credit: "Marcin Konsek · CC BY-SA 4.0",
    source: "https://commons.wikimedia.org/wiki/File:2016_Phnom_Penh,_Kambod%C5%BCa%C5%84ski_tuk-tuk_(01).jpg",
  },
];

export default function AboutPage() {
  const [activeAttraction, setActiveAttraction] = useState(0);
  const [isInteracting, setIsInteracting] = useState(false);
  const [isDraggingAttraction, setIsDraggingAttraction] = useState(false);
  const [dragOffset, setDragOffset] = useState(0);
  const dragState = useRef<{
    pointerId: number;
    startX: number;
    slideIndex: number;
    moved: boolean;
  } | null>(null);
  const suppressClick = useRef(false);
  const lastWheelAt = useRef(0);

  useEffect(() => {
    const prefersReducedMotion = typeof window.matchMedia === "function"
      && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReducedMotion || isInteracting) return;

    const intervalId = window.setInterval(() => {
      setActiveAttraction((current) => (current + 1) % attractionSlides.length);
    }, 3000);
    return () => window.clearInterval(intervalId);
  }, [activeAttraction, isInteracting]);

  function showPreviousAttraction() {
    setActiveAttraction((current) => (current - 1 + attractionSlides.length) % attractionSlides.length);
  }

  function showNextAttraction() {
    setActiveAttraction((current) => (current + 1) % attractionSlides.length);
  }

  function startAttractionDrag(event: ReactPointerEvent<HTMLElement>, index: number) {
    if (event.isPrimary === false || (event.pointerType === "mouse" && event.button !== 0)) return;
    suppressClick.current = false;
    dragState.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      slideIndex: index,
      moved: false,
    };
    setActiveAttraction(index);
    setIsInteracting(true);
    if (typeof event.currentTarget.setPointerCapture === "function") {
      event.currentTarget.setPointerCapture(event.pointerId);
    }
  }

  function moveAttractionDrag(event: ReactPointerEvent<HTMLElement>) {
    const drag = dragState.current;
    if (!drag || drag.pointerId !== event.pointerId) return;

    const deltaX = event.clientX - drag.startX;
    if (Math.abs(deltaX) > 6) drag.moved = true;
    if (drag.moved) {
      setIsDraggingAttraction(true);
      setDragOffset(deltaX);
      event.preventDefault();
    }
  }

  function finishAttractionDrag(event: ReactPointerEvent<HTMLElement>) {
    const drag = dragState.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    dragState.current = null;
    setIsInteracting(false);
    setIsDraggingAttraction(false);
    setDragOffset(0);

    if (drag.moved) {
      suppressClick.current = true;
      const deltaX = event.clientX - drag.startX;
      if (deltaX < -60) setActiveAttraction((drag.slideIndex + 1) % attractionSlides.length);
      else if (deltaX > 60) setActiveAttraction((drag.slideIndex - 1 + attractionSlides.length) % attractionSlides.length);
      window.setTimeout(() => {
        suppressClick.current = false;
      }, 0);
    }
  }

  function cancelAttractionDrag(event: ReactPointerEvent<HTMLElement>) {
    if (dragState.current?.pointerId !== event.pointerId) return;
    dragState.current = null;
    setIsInteracting(false);
    setIsDraggingAttraction(false);
    setDragOffset(0);
  }

  function selectAttraction(index: number) {
    if (suppressClick.current) {
      suppressClick.current = false;
      return;
    }
    setActiveAttraction(index);
  }

  function handleAttractionWheel(event: ReactWheelEvent<HTMLDivElement>) {
    if (Math.abs(event.deltaX) < 24 || Math.abs(event.deltaX) < Math.abs(event.deltaY)) return;
    if (Date.now() - lastWheelAt.current < 650) return;

    lastWheelAt.current = Date.now();
    event.preventDefault();
    if (event.deltaX > 0) showNextAttraction();
    else showPreviousAttraction();
  }

  return (
    <div className="about-page">
      <section className="about-hero">
        <div className="container">
          <p className="eyebrow eyebrow-light">The hotel</p>
          <h1>A place to feel<br /><em>right here.</em></h1>
          <p>
            Thoughtful details, welcoming rooms, and the space to make a stay
            your own.
          </p>
        </div>
      </section>
      <section className="container about-intro">
        <div>
          <p className="eyebrow">A stay with room to breathe</p>
          <h2>Make time for what brought you here.</h2>
        </div>
        <div
          aria-label="Phnom Penh attractions"
          aria-roledescription="carousel"
          className="attraction-carousel"
          onWheel={handleAttractionWheel}
          role="region"
        >
          {attractionSlides.map(({ name, image, alt, credit, source }, index) => {
            const isActive = index === activeAttraction;
            const fanOffset = index - (attractionSlides.length - 1) / 2;
            return (
              <article
                aria-hidden={!isActive}
                aria-label={`${index + 1} of ${attractionSlides.length}: ${name}`}
                aria-roledescription="slide"
                className={`attraction-slide${isActive ? " is-active" : ""}${isDraggingAttraction && isActive ? " is-dragging" : ""}`}
                key={name}
                onClick={() => selectAttraction(index)}
                onLostPointerCapture={finishAttractionDrag}
                onPointerCancel={cancelAttractionDrag}
                onPointerDown={(event) => startAttractionDrag(event, index)}
                onPointerMove={moveAttractionDrag}
                onPointerUp={finishAttractionDrag}
                role="group"
                style={{
                  zIndex: isActive ? attractionSlides.length + 1 : index + 1,
                  transform: isActive
                    ? `translateX(${isDraggingAttraction ? dragOffset : 0}px) scale(.94)`
                    : `translate(${fanOffset * 6}px, ${Math.abs(fanOffset) * 2}px) rotate(${fanOffset * 1.5}deg) scale(${1 - Math.abs(fanOffset) * .012})`,
                }}
              >
                <img alt={alt} loading={index === 0 ? "eager" : "lazy"} src={image} />
                <div className="attraction-caption">
                  <h3>{name}</h3>
                  <a
                    aria-label={`Photo credit: ${credit}; view image source`}
                    className="attraction-credit sr-only"
                    href={source}
                    rel="noreferrer"
                    tabIndex={isActive ? 0 : -1}
                    target="_blank"
                  >
                    Photo: {credit}
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      </section>
      <section className="about-values">
        <div className="container value-grid">
          <article>
            <Heart aria-hidden="true" size={22} />
            <h3>Considered comfort</h3>
            <p>A calm, welcoming space to settle in and make yourself at home.</p>
          </article>
          <article>
            <Leaf aria-hidden="true" size={22} />
            <h3>Space to unwind</h3>
            <p>Unhurried design and room to enjoy the moments between plans.</p>
          </article>
          <article>
            <ShieldCheck aria-hidden="true" size={22} />
            <h3>Clear from the start</h3>
            <p>Check available rooms, choose your dates, and book securely online.</p>
          </article>
        </div>
      </section>
      <section className="about-cta container">
        <p className="eyebrow">Your next stay</p>
        <h2>Come find your room.</h2>
        <Link className="hero-discover hero-discover-light" to="/rooms">
          Explore availability <ArrowRight aria-hidden="true" size={16} />
        </Link>
      </section>
    </div>
  );
}
