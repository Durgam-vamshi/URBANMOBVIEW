import React, { useState } from "react";
import { FaCalendarAlt } from "react-icons/fa";
import "../Iracss/MobIraHeroSection.css"

const MobIraHeroSection = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const toggleMenu = () => setIsMenuOpen(!isMenuOpen);

  return (
    <>
      <main className="Home_main__2uIek">
        <header className="py-3 px-3 Navbar">
          {/* Mobile Navbar */}
          <div className="position-relative">
            <div className="text-center logo-container">
              <img
                alt="logo"
                width={104}
                height={54}
                className="img-fluid mx-auto mt-4 mobile-logo"
                src="https://urbanranch.irarealty.in/_next/static/media/urhmobile.b0919f50.webp"
              />
            </div>

            <div className="position-absolute hammenu">
              <button className="btn text-white fs-3" onClick={toggleMenu}>
                {/* Hamburger Icon */}
                <svg
                  stroke="currentColor"
                  fill="none"
                  strokeWidth="0"
                  viewBox="0 0 15 15"
                  height="1em"
                  width="1em"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    fillRule="evenodd"
                    clipRule="evenodd"
                    d="M1.5 3C1.22386 3 1 3.22386 1 3.5C1 3.77614 1.22386 4 1.5 4H13.5C13.7761 4 14 3.77614 14 3.5C14 3.22386 13.7761 3 13.5 3H1.5ZM1 7.5C1 7.22386 1.22386 7 1.5 7H13.5C13.7761 7 14 7.22386 14 7.5C14 7.77614 13.7761 8 13.5 8H1.5C1.22386 8 1 7.77614 1 7.5ZM1 11.5C1 11.2239 1.22386 11 1.5 11H13.5C13.7761 11 14 11.2239 14 11.5C14 11.7761 13.7761 12 13.5 12H1.5C1.22386 12 1 11.7761 1 11.5Z"
                    fill="currentColor"
                  />
                </svg>
              </button>

              {isMenuOpen && (
                <div
                  className="position-fixed top-0 start-0 w-100 h-100 bg-white p-4"
                  style={{ zIndex: 1050 }}
                >
                  <div className="position-absolute top-0 end-0 mt-3 me-3">
                    <button className="btn fs-3 text-dark" onClick={toggleMenu}>
                      {/* Close Icon */}
                      <svg
                        stroke="currentColor"
                        fill="currentColor"
                        strokeWidth="0"
                        viewBox="0 0 512 512"
                        height="1em"
                        width="1em"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <path d="M405 136.798L375.202 107 256 226.202 136.798 107 107 136.798 226.202 256 107 375.202 136.798 405 256 285.798 375.202 405 405 375.202 285.798 256z"></path>
                      </svg>
                    </button>
                  </div>
                  <div className="d-flex flex-column gap-4 mt-5 pt-5 text-start">
                    <a href="#home" className="nav-link fs-5 text-dark">
                      Home
                    </a>
                    <a href="#floor-plans" className="nav-link fs-5 text-warning">
                      Floor Plans
                    </a>
                    <a href="#amenities" className="nav-link fs-5 text-dark">
                      Amenities
                    </a>
                    <a href="#contact-us" className="nav-link fs-5 text-dark">
                      Contact Us
                    </a>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Mobile Hero Section */}
        <section className="mob-container my-4 px-3" id="home">
          {/* Heading */}
          <h1 className="font-seasons intro_h text-white text-center">
            4BHK
            <br />
            GATED VILLA
            <br />
            COMMUNITY IN
            <br />
            ADIBATLA
          </h1>

          <p
            className="intro_desc text-center text-white"
            style={{ fontFamily: '"Nunito Sans", sans-serif' }}
          >
            Experience 19.5 Acres Of gated community living at <br />
            Urban Ranch
          </p>

          {/* CTA Button */}
          <div className="text-center mb-4">
            <button
              className="btn fw-bold px-4 py-2 intro_btn"
              style={{
                backgroundColor: "white",
                borderWidth: "1px",
              }}
            >
              Download Brochure
            </button>
          </div>

          {/* Logos */}
          <div className="text-center mb-4">
            <img
              alt="logo"
              width={54}
              height={26}
              className="img-fluid me-3"
              src="https://urbanranch.irarealty.in/_next/static/media/logohmobile.45a5015e.webp"
            />
            <img
              alt="logo"
              width={151}
              height={60}
              className="img-fluid"
              src="https://urbanranch.irarealty.in/_next/static/media/ihlogomobile.111736a5.webp"
            />
          </div>

          {/* Form */}
          <div
            className="introForm bg-white shadow p-4 rounded"
            style={{
              backgroundColor: "#cd9c40",
            }}
          >
            <h2 className="text-center text-dark form-heading">
              Unlock Early Access
            </h2>
            <form>
              <div className="row g-3 mb-3 mt-3">
                <div className="col-6">
                  <input
                    className="form-controlHero introinput"
                    placeholder="Name"
                    required
                    type="text"
                  />
                </div>
                <div className="col-6">
                  <input
                    className="form-controlHero introinput"
                    placeholder="Mobile Number"
                    required
                    type="tel"
                  />
                </div>
              </div>

              <div className="mb-3 position-relative">
                <input
                  placeholder="Select date"
                  className="form-controlHero introinput"
                  required
                  type="text"
                />
                <FaCalendarAlt className="calendar-icon" />
              </div>

              <div className="mb-4">
                <input
                  className="form-controlHero introinput"
                  placeholder="Email ID"
                  required
                  type="email"
                />
              </div>

              <button
                type="submit"
                className="btn w-100 introFbtn"
                style={{ backgroundColor: "#cd9c40", color: "white" }}
              >
                Book a visit
              </button>
            </form>
          </div>
        </section>
      </main>
    </>
  );
};

export default MobIraHeroSection;
