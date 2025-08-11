import React from "react";

const MDesk = () => {
  return (
    <div style={{ backgroundColor: "var(--mpbgclr)" }}>
      <div className="container py-4">
        <div className="px-3">
          <div className="row g-5 align-items-start">
            {/* Left Section */}
            <div className="col-lg-7 d-flex flex-column">
              <div>
                <h3 className="mb-3 fw-bold Heading">Master Plan</h3>
                <button className="mpbroucherbtn mb-5">Download Brochure</button>
                <div className="d-flex align-items-center justify-content-center">
                  <img
                    alt="Master plan image"
                    width={715}
                    height={519}
                    decoding="async"
                    className="img-fluid align-self-center w-100"
                    src="https://urbanranch.irarealty.in/_next/static/media/mpdesktop.26e5b3f0.webp"
                    style={{ color: "transparent" }}
                  />
                </div>
              </div>
            </div>

            {/* Right Section */}
            <div className="col-12 col-lg-5 rounded-4 py-3 mt-2">
              <div
                className="bg-light p-4"
                style={{ borderRadius: "10px" }}
              >
                <h3 className="mb-4 fw-bold Heading">Legend</h3>
                <div className="row">
                  {[
                    ["1.", "Entry/exit with security cabin", "13.", "Mini soccer"],
                    ["2.", "Primary street", "14.", "Outdoor gym"],
                    ["3.", "Pedestrian walkway", "15.", "Picnic Zone"],
                    [
                      "4.",
                      "Multipurpose lawn with stepped sitting",
                      "16.",
                      "Shade structure with yoga/meditation",
                    ],
                    ["5.", "Stage with feature wall", "17.", "Play lawn"],
                    [
                      "6.",
                      "Sunken seating with fire pit",
                      "18.",
                      "Half basketball court with seating gallery",
                    ],
                    ["7.", "Swimming pool", "19.", "Tennis court"],
                    [
                      "8.",
                      "Shade structure and lounge seating",
                      "20.",
                      "Feature wall with sculpture",
                    ],
                    ["9.", "Car parking", "21.", "Skating rink"],
                    ["10.", "Driveway", "22.", "Informal seating"],
                    ["11.", "Plaza", "23.", "Edible garden"],
                    ["12.", "Children's play area", "", ""],
                  ].map((item, index) => (
                    <div className="row mb-2" key={index}>
                      <div
                        className="col-6 d-flex align-items-start"
                        style={{ fontSize: "16px" }}
                      >
                        <span className="me-2">{item[0]}</span>
                        <span>{item[1]}</span>
                      </div>
                      <div
                        className="col-6 d-flex align-items-start"
                        style={{ fontSize: "16px" }}
                      >
                        <span className="me-2">{item[2]}</span>
                        <span>{item[3]}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
};

export default MDesk
