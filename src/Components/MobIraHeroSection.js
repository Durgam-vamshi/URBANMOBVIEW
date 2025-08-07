import React from "react";
import { FaCalendarAlt } from "react-icons/fa";
import "../Iracss/MobIraHeroSection.css"
import { useState } from 'react'

const MobIraHeroSection = () => {

    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const toggleMenu = () => setIsMenuOpen(!isMenuOpen);
    return (
        <main className="Home_main__2uIek">
            <header className="py-3 my-5 px-3 px-lg-5 Navbar">
                {/* Mobile Navbar */}
                <div className="d-lg-none position-relative">
                    <div className="text-center logo-container">
                        <img
                            alt="logo"
                            width={104}
                            height={54}
                            className="img-fluid mx-auto mt-5 mobile-logo"
                            src="https://urbanranch.irarealty.in/_next/static/media/urhmobile.b0919f50.webp"
                        />
                    </div>


                    <div className="position-absolute hammenu">
                        <button className="btn text-white fs-3" onClick={toggleMenu}>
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

                        {/* Mobile Nav Menu */}
                        {isMenuOpen && (
                            <div
                                className="position-fixed top-0 start-0 w-100 h-100 bg-white p-4"
                                style={{ zIndex: 1050 }}
                            >
                                <div className="position-absolute top-0 end-0 mt-3 me-3">

                                    <button class="jsx-4e3c2f13fd46b0a9 btn fs-3 text-dark" onClick={toggleMenu}
                                    ><svg stroke="currentColor" fill="currentColor" stroke-width="0" viewBox="0 0 512 512" height="1em" width="1em" xmlns="http://www.w3.org/2000/svg"><path d="M405 136.798L375.202 107 256 226.202 136.798 107 107 136.798 226.202 256 107 375.202 136.798 405 256 285.798 375.202 405 405 375.202 285.798 256z" onCLick={toggleMenu}
                                    ></path></svg></button>

                                </div>
                                <div className="d-flex flex-column gap-4 mt-5 pt-5 text-start">
                                    <a href="#home" className="nav-link fs-5 text-dark">Home</a>
                                    <a href="#floor-plans" className="nav-link fs-5 text-warning">Floor Plans</a>
                                    <a href="#amenities" className="nav-link fs-5 text-dark">Amenities</a>
                                    <a href="#contact-us" className="nav-link fs-5 text-dark">Contact Us</a>
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Desktop Navbar */}
                <div className="d-none d-lg-flex justify-content-start align-items-center Navbar1">
                    <img
                        alt="logo"
                        width={104}
                        height={54}
                        className="img-fluid"
                        src={null}
                    />
                    <nav className="d-flex gap-5">
                        <a href="#home" className="nav-link fw-medium position-relative text-warning translate-up">
                            Home
                            <span
                                style={{
                                    position: "absolute",
                                    bottom: "-25px",
                                    left: "50%",
                                    transform: "translateX(-50%)",
                                    fontSize: "1.2rem",
                                    marginTop: "0.2rem",
                                }}
                            >
                                •
                            </span>
                        </a>
                        <a href="#floor-plans" className="nav-link fw-medium position-relative text-light">
                            Floor Plans
                        </a>
                        <a href="#amenities" className="nav-link fw-medium position-relative text-light">
                            Amenities
                        </a>
                        <a href="#contact-us" className="nav-link fw-medium position-relative text-light">
                            Contact Us
                        </a>
                    </nav>
                </div>
            </header>


            <section className="container my-3 my-lg-5 ps-lg-5 align-items-center" id="home">
                <div className="row align-items-center g-5 ps-lg-5 w-100 m-0 sub-container">

                    {/* Left Section */}
                    <div className="col-lg-6 text-white text-center HeroMainHead text-lg-start w-100 left-sideSubContainer">
                        <h1 className="font-seasons intro_h">
                            4BHK
                            <br />
                            GATED VILLA
                            <br />
                            COMMUNITY IN
                            <br />
                            ADIBATLA
                        </h1>
                        <p className="intro_desc" style={{ fontFamily: '"Nunito Sans", sans-serif' }}>
                            Experience 19.5 Acres Of <br /> Gated Community Living At <br /> Urban Ranch
                        </p>
                        <button
                            className="btn fw-bold px-4 py-2 intro_btn"
                            style={{

                                backgroundColor: "white",
                                borderWidth: "1px",
                            }}
                        >
                            Download Brochure
                        </button>
                        <div className="mt-3 mt-lg-5">
                            <img
                                alt="logo"
                                width={54}
                                height={26}
                                className="img-fluid me-4"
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
                    </div>

                    {/* Right Form */}
                    <div
                        className="introForm bg-white shadow p-4 p-lg-5 d-flex flex-column justify-content-between w-100 h-100 mt-0"
                        style={{
                            maxWidth: "474px", maxHeight: "438px",
                            height: "10px",
                            width: "100%",
                            backgroundColor: "#cd9c40"
                        }}
                    >
                        <h2 className="text-center text-dark form-heading">Unlock Early Access</h2>
                        <form>
                            <div className="row g-3 mb-3 mt-3 mt-lg-4">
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
                                <div className="react-datepicker-wrapper">
                                    <div className="react-datepicker__input-container">
                                        <input
                                            placeholder="Select date"
                                            className="form-controlHero introinput"
                                            required
                                            type="text"
                                        />
                                    </div>
                                </div>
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
                </div>
            </section>
        </main>
    );
};

export default MobIraHeroSection


