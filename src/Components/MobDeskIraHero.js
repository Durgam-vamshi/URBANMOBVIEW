import React from "react";
import "../Iracss/MobDesk.css"

export default function MobDeskIraHero() {
    return (
        <main className="Home_main__2uIek">
            <header className="jsx-4e3c2f13fd46b0a9 py-3 my-5 px-3 px-lg-5 Navbar ">
                {/* Mobile Navbar */}
                <div className="jsx-4e3c2f13fd46b0a9 d-lg-none position-relative">
                    <div className="jsx-4e3c2f13fd46b0a9 text-center">
                        <img
                            alt="logo"
                            width={104}
                            height={54}
                            decoding="async"
                            data-nimg="1"
                            className="img-fluid mx-auto mt-5"
                            src="https://urbanranch.irarealty.in/_next/static/media/urhmobile.b0919f50.webp"
                            style={{ color: "transparent" }}
                        />
                    </div>
                    <div className="jsx-4e3c2f13fd46b0a9 position-absolute hammenu">
                        <button className="jsx-4e3c2f13fd46b0a9 btn text-white fs-3">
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
                                ></path>
                            </svg>
                        </button>
                    </div>
                </div>

                {/* Desktop Navbar */}
                <div className="jsx-4e3c2f13fd46b0a9 d-none d-lg-flex justify-content-start align-items-center Navbar1">
                    <img
                        alt="logo"
                        width={104}
                        height={54}
                        decoding="async"
                        data-nimg="1"
                        className="img-fluid"
                        src="https://urbanranch.irarealty.in/_next/static/media/urlogodesktop.28cffa17.webp"
                        style={{ color: "transparent" }}
                    />
                    <nav className="jsx-4e3c2f13fd46b0a9 d-flex gap-5">
                        <a
                            href="#home"
                            className="jsx-4e3c2f13fd46b0a9 nav-link fw-medium position-relative text-warning translate-up"
                        >
                            Home
                            <span
                                className="jsx-4e3c2f13fd46b0a9"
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
                        <a
                            href="#floor-plans"
                            className="jsx-4e3c2f13fd46b0a9 nav-link fw-medium position-relative text-light"
                        >
                            Floor Plans
                        </a>
                        <a
                            href="#amenities"
                            className="jsx-4e3c2f13fd46b0a9 nav-link fw-medium position-relative text-light"
                        >
                            Amenities
                        </a>
                        <a
                            href="#contact-us"
                            className="jsx-4e3c2f13fd46b0a9 nav-link fw-medium position-relative text-light"
                        >
                            Contact Us
                        </a>
                    </nav>
                </div>
            </header>

            <div>
                <div>
                    <section
                        className="container my-3 my-lg-5 ps-lg-5 align-items-center"
                        id="home"
                    >
                        <div className="row align-items-center g-5 ps-lg-5">
                            {/* Left Section */}
                            <div className="col-lg-6 text-white text-center text-lg-start">

                                {/* Mobile Heading & Paragraph */}
                                <div className="d-lg-none">
                                    <h1 className="font-seasons intro_h">
                                        4BHK<br />
                                        GATED VILLA<br />
                                        COMMUNITY IN<br />
                                        ADIBATLA
                                    </h1>
                                    <p
                                        className="intro_desc"
                                        style={{ fontFamily: '"Nunito Sans", sans-serif' }}
                                    >
                                        Experience 19.5 Acres Of <br />
                                        Gated Community Living At <br />
                                        Urban Ranch
                                    </p>
                                </div>

                                {/* Desktop Heading & Paragraph */}
                                <div className="d-none d-lg-block">
                                    <h1 className="font-seasons intro_h">
                                        4BHK Gated
                                        <br />
                                        Villa Community in
                                        <br />
                                        Adibatla
                                    </h1>
                                    <p
                                        className="intro_desc"
                                        style={{ fontFamily: '"Nunito Sans", sans-serif' }}
                                    >
                                        Experience 19.5 acres of gated community living at <br />
                                        Urban Ranch
                                    </p>
                                </div>

                                <button
                                    className="btn fw-bold px-4 py-2 intro_btn"
                                    style={{
                                        color: "var(--active_nav_item)",
                                        backgroundColor: "white",
                                        borderWidth: "1px",
                                        borderColor: "var(--active_nav_item)",
                                    }}
                                >
                                    Download Brochure
                                </button>
                                {/* Desktop View */}
                                <div className="mt-3 mt-lg-5 d-none d-lg-block">
                                    <img
                                        alt="logo"
                                        width={90}
                                        height={43}
                                        decoding="async"
                                        data-nimg="1"
                                        className="img-fluid me-4"
                                        src="https://urbanranch.irarealty.in/_next/static/media/logodesktop.91d50d06.webp"
                                        style={{ color: "transparent" }}
                                    />
                                    <img
                                        alt="logo"
                                        width={252}
                                        height={100}
                                        decoding="async"
                                        data-nimg="1"
                                        className="img-fluid"
                                        src="https://urbanranch.irarealty.in/_next/static/media/irlogodesktop.fc9d9f16.webp"
                                        style={{ color: "transparent" }}
                                    />
                                </div>

                                {/* Mobile View */}
                                <div className="mt-3 mt-lg-5 d-block d-lg-none">
                                    <img
                                        alt="logo"
                                        width={54}
                                        height={26}
                                        decoding="async"
                                        className="img-fluid me-4"
                                        src="https://urbanranch.irarealty.in/_next/static/media/logohmobile.45a5015e.webp"
                                        style={{ color: "transparent" }}
                                    />
                                    <img
                                        alt="logo"
                                        width={151}
                                        height={60}
                                        decoding="async"
                                        className="img-fluid"
                                        src="https://urbanranch.irarealty.in/_next/static/media/ihlogomobile.111736a5.webp"
                                        style={{ color: "transparent" }}
                                    />
                                </div>









                            </div>


                            {/* Right Section - Form */}
                            <div className="col-lg-6 d-flex justify-content-center mt-0">
                                <div
                                    className="introForm bg-white shadow p-4 p-lg-5 d-flex flex-column justify-content-between w-100 h-100 mt-0"
                                    style={{ maxWidth: "474px", maxHeight: "438px" }}
                                >
                                    <h2 className="text-center text-dark form-heading">
                                        Unlock Early Access
                                    </h2>
                                    <form>
                                        <div className="row g-3 mb-3 mt-3 mt-lg-4">
                                            <div className="col-6">
                                                <input
                                                    className="form-control introinput"
                                                    placeholder="Name"
                                                    required
                                                    type="text"
                                                    defaultValue=""
                                                />
                                            </div>
                                            <div className="col-6">
                                                <input
                                                    className="form-control introinput"
                                                    placeholder="Mobile Number"
                                                    required
                                                    type="tel"
                                                    defaultValue=""
                                                />
                                            </div>
                                        </div>

                                        <div className="mb-3 position-relative">
                                            <div className="react-datepicker-wrapper">
                                                <div className="react-datepicker__input-container">
                                                    <input
                                                        placeholder="Select date"
                                                        className="form-control introinput"
                                                        required
                                                        type="text"
                                                        defaultValue=""
                                                    />
                                                </div>
                                            </div>
                                            <svg
                                                stroke="currentColor"
                                                fill="currentColor"
                                                strokeWidth="0"
                                                viewBox="0 0 448 512"
                                                className="calendar-icon"
                                                height="1em"
                                                width="1em"
                                                xmlns="http://www.w3.org/2000/svg"
                                            >
                                                <path d="M0 464c0 26.5 21.5 48 48 48h352c26.5 0 48-21.5 48-48V192H0v272zm320-196c0-6.6 5.4-12 12-12h40c6.6 0 12 5.4 12 12v40c0 6.6-5.4 12-12 12h-40c-6.6 0-12-5.4-12-12v-40zm0 128c0-6.6 5.4-12 12-12h40c6.6 0 12 5.4 12 12v40c0 6.6-5.4 12-12 12h-40c-6.6 0-12-5.4-12-12v-40zM192 268c0-6.6 5.4-12 12-12h40c6.6 0 12 5.4 12 12v40c0 6.6-5.4 12-12 12h-40c-6.6 0-12-5.4-12-12v-40zm0 128c0-6.6 5.4-12 12-12h40c6.6 0 12 5.4 12 12v40c0 6.6-5.4 12-12 12h-40c-6.6 0-12-5.4-12-12v-40zM64 268c0-6.6 5.4-12 12-12h40c6.6 0 12 5.4 12 12v40c0 6.6-5.4 12-12 12H76c-6.6 0-12-5.4-12-12v-40zm0 128c0-6.6 5.4-12 12-12h40c6.6 0 12 5.4 12 12v40c0 6.6-5.4 12-12 12H76c-6.6 0-12-5.4-12-12v-40zM400 64h-48V16c0-8.8-7.2-16-16-16h-32c-8.8 0-16 7.2-16 16v48H160V16c0-8.8-7.2-16-16-16h-32c-8.8 0-16 7.2-16 16v48H48C21.5 64 0 85.5 0 112v48h448v-48c0-26.5-21.5-48-48-48z"></path>
                                            </svg>
                                        </div>

                                        <div className="mb-4">
                                            <input
                                                className="form-control introinput"
                                                placeholder="Email ID"
                                                required
                                                type="email"
                                                defaultValue=""
                                            />
                                        </div>

                                        <button
                                            type="submit"
                                            className="btn w-100 introFbtn"
                                            style={{
                                                backgroundColor: "var(--active_nav_item)",
                                                color: "white",
                                            }}
                                        >
                                            Book a visit
                                        </button>
                                    </form>
                                </div>
                            </div>
                        </div>
                    </section>
                </div>
            </div>
        </main>
       
    );
}
