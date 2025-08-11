

import React from "react";
import "../Iracss/FloorPlans.css"

export default function FloorPlans() {
  return (
    <div
      id="floor-plans"
      className="py-5 mb-5 text-white text-center"
      style={{
        background: "linear-gradient(rgb(205, 156, 64) 70%, rgb(21, 138, 68) 30%)",
        position: "relative",
      }}
    >
      <img
        alt="Decoration"
        loading="lazy"
        width="162"
        height="145"
        decoding="async"
        data-nimg="1"
        className="position-absolute start-0"
        src="https://urbanranch.irarealty.in/_next/static/media/Vector.faabbda7.webp"
        style={{ color: "transparent", top: 0, zIndex: 0 }}
      />

      <img
        alt="Decoration"
        loading="lazy"
        width="162"
        height="145"
        decoding="async"
        data-nimg="1"
        className="position-absolute end-0"
        src="https://urbanranch.irarealty.in/_next/static/media/Vector.faabbda7.webp"
        style={{ color: "transparent", top: 0 }}
      />

      <div className="container">
        <div className="px-3">
          <h1 className="fw-bold mb-3 Heading" style={{ zIndex: 10, position: "relative" }}>
            Spacious by Design.{"\u00A0"}Smart by Default.
          </h1>

          <p className="fs-4 mb-4 floorplanssheading">Choose from East &amp; West‑facing villas:</p>
          {/* 
          <button className="btn btn-light text-warning fw-semibold px-4 mb-5">
            Download Floor Plans
          </button> */}


          <button
            className="btn btn-light text-warning fw-semibold px-4 mb-5 btn-download"
          >
            Download Floor Plans
          </button>



          <div className="d-flex align-items-center justify-content-between" style={{ width: "100%" }}>
            <button
              className="btn border-0 d-flex align-items-center justify-content-center"
              style={{ width: 33, height: 33, borderRadius: "50%", backgroundColor: "rgba(255, 255, 255, 0.3)", color: "white", padding: 0 }}
              aria-label="previous"
            >
              <svg stroke="currentColor" fill="currentColor" strokeWidth="0" viewBox="0 0 512 512" height="18" width="18" xmlns="http://www.w3.org/2000/svg">
                <path fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="48" d="M328 112 184 256l144 144"></path>
              </svg>
            </button>


            <div className="d-flex flex-column flex-lg-row align-items-start justify-content-between text-dark p-4 rounded w-100">
              <div className="text-lg-end text-light pt-3">
                <h2 className="fw-bold villa_type_dv">Type‑1</h2>
                <h4 className="fw-bold villa_name_dv" style={{ whiteSpace: "nowrap" }}>
                  East Facing Villa
                </h4>
                <p className="floor_dv">Ground Floor</p>
                <p className="villa_bv_dv" style={{ fontWeight: "bold" }}>
                  Built-up Area:
                  <br />
                  <span style={{ fontWeight: 200 }}>1523.32 SQ.FT</span>
                </p>
              </div>

              <img
                alt="Ground Floor plan"
                loading="lazy"
                width="278"
                height="354"
                decoding="async"
                data-nimg="1"
                className="img-fluid rounded pe-2"
                src="https://urbanranch.irarealty.in/_next/static/media/gfdesktop.433ec956.webp"
                style={{ color: "transparent" }}
              />

              <img
                alt="First Floor plan"
                loading="lazy"
                width="274"
                height="348"
                decoding="async"
                data-nimg="1"
                className="img-fluid rounded"
                src="https://urbanranch.irarealty.in/_next/static/media/ffdesktop.1f8f1765.webp"
                style={{ color: "transparent" }}
              />

              <div className="text-lg-start text-light pt-3">
                <h2 className="fw-bold villa_type_dv">Type‑1</h2>
                <h4 className="fw-bold villa_name_dv" style={{ whiteSpace: "nowrap" }}>
                  East Facing Villa
                </h4>
                <p className="floor_dv">First Floor</p>
                <p className="villa_bv_dv" style={{ fontWeight: "bold" }}>
                  Built-up Area:
                  <br />
                  <span style={{ fontWeight: 200 }}>1551.31 SQ.FT</span>
                </p>
              </div>
            </div>

            <button
              className="btn border-0 d-flex align-items-center justify-content-center"
              style={{ width: 33, height: 33, borderRadius: "50%", backgroundColor: "rgba(255, 255, 255, 0.3)", color: "white", padding: 0 }}
              aria-label="next"
            >
              <svg stroke="currentColor" fill="currentColor" strokeWidth="0" viewBox="0 0 512 512" height="18" width="18" xmlns="http://www.w3.org/2000/svg">
                <path fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="48" d="m184 112 144 144-144 144"></path>
              </svg>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
