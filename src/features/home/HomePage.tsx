import { useEffect, useRef, useState } from "react";
import type { PointerEvent } from "react";
import { ArrowDown, ArrowRight } from "lucide-react";
import {
  ArrowUpDown,
  BellRing,
  Bike,
  BedDouble,
  Bus,
  Coffee,
  Laptop,
  MapPin,
  PartyPopper,
  Plane,
  Shirt,
  UtensilsCrossed,
  UsersRound,
  Waves,
  Wifi,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import StaySearchForm from "../../components/common/StaySearchForm";
import type { StaySearchValues } from "../../components/common/StaySearchForm";
import drm4mImage from "../../assets/drm-4m.jpg";
import drm6fImage from "../../assets/drm-6f.jpg";
import drm6mImage from "../../assets/drm-6m.jpg";
import drm8mImage from "../../assets/drm-8m.jpg";
import pvtDlxImage from "../../assets/pvt-dlx.jpg";
import pvtFamImage from "../../assets/pvt-fam.jpg";
import pvtSdImage from "../../assets/pvt-sd.jpg";
import pvtStImage from "../../assets/pvt-st.jpg";

type RoomCategory = "PRIVATE" | "DORMITORY";
type RoomFilter = "ALL" | RoomCategory;

interface RoomShowcaseCard {
  category: RoomCategory;
  name: string;
  capacityLabel: string;
  featureLabel: string;
  rate: number;
  rateUnit: string;
  description: string;
  image: string;
}

const roomShowcaseCards: RoomShowcaseCard[] = [
  {
    category: "PRIVATE",
    name: "Standard Double",
    capacityLabel: "Up to 2 guests",
    featureLabel: "One double bed",
    rate: 25,
    rateUnit: "room / night",
    description: "Private room with one double bed, suitable for couples or two guests.",
    image: pvtSdImage,
  },
  {
    category: "PRIVATE",
    name: "Standard Twin",
    capacityLabel: "Up to 2 guests",
    featureLabel: "Two single beds",
    rate: 30,
    rateUnit: "room / night",
    description: "Private room with two single beds, suitable for friends or two guests.",
    image: pvtStImage,
  },
  {
    category: "PRIVATE",
    name: "Deluxe",
    capacityLabel: "Up to 2 guests",
    featureLabel: "Upgraded furnishings",
    rate: 45,
    rateUnit: "room / night",
    description: "Spacious private room with upgraded furnishings and additional comfort.",
    image: pvtDlxImage,
  },
  {
    category: "PRIVATE",
    name: "Family",
    capacityLabel: "Up to 4 guests",
    featureLabel: "Made for families",
    rate: 60,
    rateUnit: "room / night",
    description: "Spacious private room designed for families or small groups.",
    image: pvtFamImage,
  },
  {
    category: "DORMITORY",
    name: "4-Bed Mixed Dorm",
    capacityLabel: "4 beds",
    featureLabel: "Mixed dorm",
    rate: 8,
    rateUnit: "bed / night",
    description: "Shared dormitory with four beds for male and female guests.",
    image: drm4mImage,
  },
  {
    category: "DORMITORY",
    name: "6-Bed Mixed Dorm",
    capacityLabel: "6 beds",
    featureLabel: "Mixed dorm",
    rate: 6,
    rateUnit: "bed / night",
    description: "Shared dormitory with six beds for male and female guests.",
    image: drm6mImage,
  },
  {
    category: "DORMITORY",
    name: "6-Bed Female Dorm",
    capacityLabel: "6 beds",
    featureLabel: "Women only",
    rate: 7,
    rateUnit: "bed / night",
    description: "Shared dormitory with six beds exclusively for female guests.",
    image: drm6fImage,
  },
  {
    category: "DORMITORY",
    name: "8-Bed Mixed Dorm",
    capacityLabel: "8 beds",
    featureLabel: "Mixed dorm",
    rate: 5,
    rateUnit: "bed / night",
    description: "Shared dormitory with eight beds for male and female guests.",
    image: drm8mImage,
  },
];

const roomFilters: { value: RoomFilter; label: string }[] = [
  { value: "ALL", label: "All" },
  { value: "PRIVATE", label: "Private" },
  { value: "DORMITORY", label: "Dormitory" },
];

const neighborhoodHighlights = [
  {
    number: "01",
    category: "EXPLORE",
    title: "Nearby Attractions",
    details: "Royal Palace · Wat Phnom · Riverside",
    Icon: MapPin,
  },
  {
    number: "02",
    category: "CONNECT",
    title: "Prime City Location",
    details: "Tuk-tuks · PassApp · Grab · Airport",
    Icon: Bus,
  },
  {
    number: "03",
    category: "EXPERIENCE",
    title: "Dining & Entertainment",
    details: "Khmer cuisine · Cafés · Nightlife",
    Icon: UtensilsCrossed,
  },
];

const hotelServices = [
  { label: "Free Wi-Fi", Icon: Wifi },
  { label: "Elevator Access", Icon: ArrowUpDown },
  { label: "City Tours", Icon: MapPin },
  { label: "Social Events", Icon: PartyPopper },
  { label: "Breakfast Service", Icon: Coffee },
  { label: "Airport Transfer", Icon: Plane },
  { label: "Bicycle Rental", Icon: Bike },
  { label: "Swimming Pool", Icon: Waves },
  { label: "Restaurant & Bar", Icon: UtensilsCrossed },
  { label: "Co-working Space", Icon: Laptop },
  { label: "Laundry", Icon: Shirt },
  { label: "24h Reception", Icon: BellRing },
];

function searchPath(values: StaySearchValues): string {
  const query = new URLSearchParams({
    checkInDate: values.checkInDate,
    checkOutDate: values.checkOutDate,
    guestCount: String(values.guestCount),
  });
  return `/rooms?${query.toString()}`;
}

function getAmenitiesLoopWidth(list: HTMLUListElement): number {
  const firstItem = list.children.item(0);
  const secondCopyFirstItem = list.children.item(hotelServices.length);
  if (!(firstItem instanceof HTMLElement) || !(secondCopyFirstItem instanceof HTMLElement)) return 0;
  return secondCopyFirstItem.offsetLeft - firstItem.offsetLeft;
}

export default function HomePage() {
  const navigate = useNavigate();
  const amenitiesList = useRef<HTMLUListElement>(null);
  const amenitiesDrag = useRef<{
    pointerId: number;
    startX: number;
    startScrollLeft: number;
    moved: boolean;
  } | null>(null);
  const amenitiesAutoScrollPaused = useRef(false);
  const amenitiesAutoScrollResume = useRef<number | null>(null);
  const [isDraggingAmenities, setIsDraggingAmenities] = useState(false);
  const [roomFilter, setRoomFilter] = useState<RoomFilter>("ALL");
  const visibleRoomCards = roomShowcaseCards.filter(
    (room) => roomFilter === "ALL" || room.category === roomFilter,
  );

  function normalizeAmenitiesScroll() {
    const list = amenitiesList.current;
    if (!list) return;
    const loopWidth = getAmenitiesLoopWidth(list);
    if (loopWidth <= list.clientWidth) return;
    if (list.scrollLeft < loopWidth) {
      list.scrollLeft += loopWidth;
    } else if (list.scrollLeft >= loopWidth * 2) {
      list.scrollLeft -= loopWidth;
    }
  }

  useEffect(() => {
    function positionAtLoopStart() {
      const list = amenitiesList.current;
      if (!list) return;
      const loopWidth = getAmenitiesLoopWidth(list);
      list.scrollLeft = loopWidth > list.clientWidth ? loopWidth : 0;
    }

    let animationFrame = 0;
    let previousTime = 0;
    const prefersReducedMotion = typeof window.matchMedia === "function"
      && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    function animateAmenities(time: number) {
      const list = amenitiesList.current;
      if (!list) return;
      const elapsed = previousTime ? Math.min(time - previousTime, 50) : 0;
      previousTime = time;
      const loopWidth = getAmenitiesLoopWidth(list);
      if (!prefersReducedMotion && !amenitiesAutoScrollPaused.current && loopWidth > list.clientWidth) {
        list.scrollLeft += elapsed * 0.04;
        if (list.scrollLeft >= loopWidth * 2) list.scrollLeft -= loopWidth;
        else if (list.scrollLeft < loopWidth) list.scrollLeft += loopWidth;
      }
      animationFrame = window.requestAnimationFrame(animateAmenities);
    }

    positionAtLoopStart();
    window.addEventListener("resize", positionAtLoopStart);
    if (!prefersReducedMotion) animationFrame = window.requestAnimationFrame(animateAmenities);
    return () => {
      window.cancelAnimationFrame(animationFrame);
      window.removeEventListener("resize", positionAtLoopStart);
      if (amenitiesAutoScrollResume.current !== null) {
        window.clearTimeout(amenitiesAutoScrollResume.current);
      }
    };
  }, []);

  function pauseAmenitiesAutoScroll() {
    amenitiesAutoScrollPaused.current = true;
    if (amenitiesAutoScrollResume.current !== null) {
      window.clearTimeout(amenitiesAutoScrollResume.current);
      amenitiesAutoScrollResume.current = null;
    }
  }

  function resumeAmenitiesAutoScroll() {
    if (amenitiesAutoScrollResume.current !== null) {
      window.clearTimeout(amenitiesAutoScrollResume.current);
    }
    amenitiesAutoScrollResume.current = window.setTimeout(() => {
      amenitiesAutoScrollPaused.current = false;
      amenitiesAutoScrollResume.current = null;
    }, 1200);
  }

  function startAmenitiesDrag(event: PointerEvent<HTMLUListElement>) {
    pauseAmenitiesAutoScroll();
    if (event.pointerType !== "mouse" || event.button !== 0) return;
    amenitiesDrag.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startScrollLeft: event.currentTarget.scrollLeft,
      moved: false,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function moveAmenitiesDrag(event: PointerEvent<HTMLUListElement>) {
    const drag = amenitiesDrag.current;
    if (!drag || drag.pointerId !== event.pointerId) return;

    const deltaX = event.clientX - drag.startX;
    if (Math.abs(deltaX) > 3 && !drag.moved) {
      drag.moved = true;
      setIsDraggingAmenities(true);
    }
    if (drag.moved) {
      event.currentTarget.scrollLeft = drag.startScrollLeft - deltaX;
      event.preventDefault();
    }
  }

  function endAmenitiesDrag() {
    amenitiesDrag.current = null;
    setIsDraggingAmenities(false);
    resumeAmenitiesAutoScroll();
  }

  return (
    <>
      <section aria-labelledby="home-title" className="home-hero">
        <div className="container hero-content">
          <p className="eyebrow eyebrow-light">A more considered stay</p>
          <h1 id="home-title">
            Room to slow
            <br />
            <em>down.</em>
          </h1>
          <p className="hero-description">
            A welcoming place to arrive, unwind, and make the most of being away.
          </p>
          <a className="hero-discover" href="#stay-search">
            Discover your stay <ArrowDown aria-hidden="true" size={16} />
          </a>
        </div>
      </section>

      <section aria-label="Search dates and guests" className="search-section">
        <div className="container search-section-inner" id="stay-search">
          <div className="search-intro">
            <p className="eyebrow">Make it yours</p>
            <h2>Find your room.</h2>
          </div>
          <StaySearchForm onSearch={(values) => navigate(searchPath(values))} />
        </div>
      </section>

      <section aria-labelledby="facilities-title" className="amenities-section">
        <div className="container">
          <h2 className="amenities-heading" id="facilities-title">Facilities</h2>
          <div className="amenities-list-wrap">
            <ul
              aria-label="Facilities"
              className={`amenities-list${isDraggingAmenities ? " is-dragging" : ""}`}
              onLostPointerCapture={endAmenitiesDrag}
              onPointerCancel={endAmenitiesDrag}
              onPointerDown={startAmenitiesDrag}
              onPointerMove={moveAmenitiesDrag}
              onPointerUp={endAmenitiesDrag}
              onScroll={normalizeAmenitiesScroll}
              ref={amenitiesList}
              tabIndex={0}
            >
              {[0, 1, 2].flatMap((copy) =>
                hotelServices.map(({ label, Icon }, index) => (
                  <li
                    aria-hidden={copy > 0}
                    className="amenity-item"
                    key={`${copy}-${label}`}
                    style={{ animationDelay: copy === 0 ? `${index * 45}ms` : "0ms" }}
                  >
                    <span className="amenity-icon">
                      <Icon aria-hidden="true" size={20} strokeWidth={1.8} />
                    </span>
                    <span>{label}</span>
                  </li>
                )),
              )}
            </ul>
          </div>
        </div>
      </section>

      <section className="editorial-section container">
        <div className="editorial-copy">
          <p className="eyebrow">A little more breathing room</p>
          <h2>Good days begin with a good place to land.</h2>
        </div>
        <div aria-label="Sunlit hotel room with a calm, natural palette" className="editorial-image" role="img">
          <span className="image-note">A QUIETER KIND OF GETAWAY</span>
        </div>
      </section>

      <section aria-labelledby="room-showcase-title" className="room-showcase">
        <div className="container">
          <div className="room-showcase-header">
            <div className="room-showcase-intro">
              <p className="eyebrow">A room for every kind of trip</p>
              <h2 id="room-showcase-title">Find your way to stay.</h2>
            </div>
            <div aria-label="Filter room types" className="room-showcase-filters" role="group">
              {roomFilters.map(({ value, label }) => {
                return (
                  <button
                    aria-pressed={roomFilter === value}
                    className="room-showcase-filter"
                    key={value}
                    onClick={() => setRoomFilter(value)}
                    type="button"
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          
          <div className="room-showcase-grid">
            {visibleRoomCards.map((room) => (
              <article className="room-showcase-card" key={room.name}>
                <div className="room-showcase-image">
                  <img
                    alt={`${room.name} room`}
                    decoding="async"
                    loading="lazy"
                    src={room.image}
                  />
                </div>
                <div className="room-showcase-card-content">
                  <h3>{room.name}</h3>
                  <p className="room-showcase-description">{room.description}</p>
                  <div className="room-showcase-details">
                    <span><UsersRound aria-hidden="true" size={16} />{room.capacityLabel}</span>
                    <span><BedDouble aria-hidden="true" size={16} />{room.featureLabel}</span>
                  </div>
                  <div className="room-showcase-rate">
                    <span>From</span>
                    <p><strong>${room.rate}</strong><span> / {room.rateUnit}</span></p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="home-discovery">
        <div className="container discovery-inner">
          <div>
            <p className="eyebrow eyebrow-light">Stay awhile</p>
            <h2>Space for the moments in between.</h2>
          </div>
          
          <button className="button button-outline discovery-explore-button" onClick={() => navigate("/rooms")} type="button">
            Explore rooms <ArrowRight aria-hidden="true" size={16} />
          </button>
        </div>
      </section>

      <section aria-label="Explore the neighborhood" className="neighborhood-section">
        <ul aria-label="Neighborhood highlights" className="container neighborhood-grid">
          {neighborhoodHighlights.map(({ number, category, title, details, Icon }) => (
            <li className="neighborhood-card" key={number}>
              <div className="neighborhood-card-top">
                <p className="neighborhood-card-label">{number} / {category}</p>
                <span className="neighborhood-card-icon">
                  <Icon aria-hidden="true" size={22} strokeWidth={1.8} />
                </span>
              </div>
              <div>
                <h3>{title}</h3>
                <p className="neighborhood-card-details">{details}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
