import React from 'react';
import "../Iracss/AboutMob.css"


const AboutMob = () => {
  return (
    <div className="AboutWrapper py-4 py-lg-5 d-flex justify-content-center align-items-center">
      <div className="AboutContainer container">
        <div>
          <div className="AboutRow row px-3 align-items-start flex-column-reverse flex-lg-row">

            {/* Left Column with Images */}
            <div className="AboutImageCol col-lg-5 d-flex flex-column gap-2 gap-md-3 justify-content-end align-items-center px-1">
              <div className="AboutImageGroup d-flex gap-2 gap-md-3 align-items-md-center">
                <img
                  alt="About Image 1"
                  loading="lazy"
                  width="301"
                  height="343"
                  decoding="async"
                  data-nimg="1"
                  className="AboutImg1 img-fluid rounded abtimg"
                  src="https://urbanranch.irarealty.in/_next/static/media/aboutimg1.9c6811d2.webp"
                  style={{ color: 'transparent', width: '55%' }}
                />
                <img
                  alt="About Image 2"
                  loading="lazy"
                  width="225"
                  height="343"
                  decoding="async"
                  data-nimg="1"
                  className="AboutImg2 img-fluid rounded"
                  src="https://urbanranch.irarealty.in/_next/static/media/aboutimg2.5ddb16f7.webp"
                  style={{ color: 'transparent', width: '41%' }}
                />
              </div>
              <div className="AboutBottomImageWrapper">
                <img
                  alt="About Image 3"
                  loading="lazy"
                  width="537"
                  height="273"
                  decoding="async"
                  data-nimg="1"
                  className="AboutImg3 img-fluid rounded"
                  src="https://urbanranch.irarealty.in/_next/static/media/aboutimg3.38199b5f.webp"
                  style={{ color: 'transparent', width: '100%' }}
                />
              </div>
            </div>

            {/* Right Column with Text */}
            <div className="AboutContent col-lg-7 d-flex flex-column gap-1 gap-xl-2 mt-xl-5 mb-0 px-2">
              <div className="AboutTitleWrapper title-container AbTbg">
                <p className="AboutTitle fw-semibold mb-0 Title">About IRA Realty</p>
              </div>
              <h1 className="AboutHeading fw-bold Heading">Building Homes. Nurturing Communities.</h1>
              <p className="AboutDesc text-secondary aboutdata">
                At IRA Realty, we're redefining real estate with transparency, trust, and transformative design.
              </p>
              <h2 className="AboutProjectsTitle h4 mt-lg-4 mb-4 mb-lg-0 aboutdataheading"
              >
                Our Landmark Projects:
              </h2>
              <ul className="AboutProjects list-unstyled mt-lg-3 pb-4 d-flex flex-column aboutdata" style={{ gap: '10px' }}>
                {[
                  { name: 'IRA The Square Villas', location: 'Kongarakalan' },
                  { name: 'Moonglade Apartments', location: 'Narsingi' },
                  { name: 'IRA Elevate Villas', location: 'Shamshabad' },
                ].map((project, index) => (
                  <li key={index} className="AboutProjectItem d-flex align-items-center mb-0 mb-xxl-3 text-secondary">
                    <div className="AboutIconWrapper">
                      <div className="AboutIcon d-flex justify-content-center align-items-center bg-success text-white rounded-circle me-3" style={{ width: '20px', height: '20px' }}>
                        <svg
                          stroke="currentColor"
                          fill="currentColor"
                          strokeWidth="0"
                          viewBox="0 0 24 24"
                          height="14"
                          width="14"
                          xmlns="http://www.w3.org/2000/svg"
                        >
                          <g id="Location_On">
                            <g>
                              <path d="M12,21.933a1.715,1.715,0,0,1-1.384-.691L5.555,14.5a7.894,7.894,0,1,1,12.885-.009L13.385,21.24A1.717,1.717,0,0,1,12,21.933ZM11.992,3.066A6.81,6.81,0,0,0,7.414,4.815a6.891,6.891,0,0,0-1.05,9.1l5.051,6.727a.725.725,0,0,0,.584.292h0a.732.732,0,0,0,.586-.292l5.044-6.734A6.874,6.874,0,0,0,12.81,3.113,7.277,7.277,0,0,0,11.992,3.066Z"></path>
                              <path d="M12,12.5A2.5,2.5,0,1,1,14.5,10,2.5,2.5,0,0,1,12,12.5Zm0-4A1.5,1.5,0,1,0,13.5,10,1.5,1.5,0,0,0,12,8.5Z"></path>
                            </g>
                          </g>
                        </svg>
                      </div>
                    </div>
                    <span className="AboutProjectText fw-bold"
                    >
                      {project.name} — <span className="fw-normal text-muted">{project.location}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AboutMob;
