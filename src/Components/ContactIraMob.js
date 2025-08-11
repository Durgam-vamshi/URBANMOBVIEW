

import React from 'react';
import "../Iracss/ContactIraMob.css"

const ContactIraMob = () => {
  return (
    <div
      className="ContactWrapper text-white py-4 py-lg-5"
      id="contact-us"
      style={{ backgroundColor: '#08232a' }}
    >
      <div className="ContactContainer container">
        <div className="ContactRow row px-3 align-items-start justify-content-center">

          {/* Right Column (Image - Only Desktop) */}
          <div className="col-lg-5 d-none d-lg-block">
            <img
              src="https://urbanranch.irarealty.in/_next/static/media/c6.a2cd09fc.webp"
              alt="Urban Ranch"
              className="img-fluid"
            />
          </div>

          {/* Left Column (Form) */}
          <div className="ContactCol col-lg-7">
            <h1 className="ContactTitle fw-bold mb-3 contactus_title">Ready to Make a Move?</h1>
            <p className="ContactSubtitle mb-4 contactus_sh">
              Choose the villa lifestyle that blends luxury with legacy.
            </p>
            <form>
              <div className="ContactInputGroup row g-3 mb-3">
                <div className="ContactInputCol col-6 pe-1">
                  <input
                    className="form-control contactus_input"
                    placeholder="Name"
                    required
                    type="text"
                    name="name"
                    value=""
                  />
                </div>
                <div className="ContactInputCol col-6 ps-1">
                  <input
                    className="form-control contactus_input"
                    placeholder="Email Address"
                    required
                    type="email"
                    name="email"
                    value=""
                  />
                </div>
              </div>

              <div className="ContactInputGroup row g-3 mb-3">
                <div className="ContactInputCol col-md-6">
                  <input
                    className="form-control contactus_input"
                    placeholder="Phone Number"
                    required
                    type="tel"
                    name="phone"
                    value=""
                  />
                </div>
                <div className="ContactInputCol col-md-6">
                  <div className="react-datepicker-wrapper">
                    <div className="react-datepicker__input-container">
                      <input
                        placeholder="Select Date"
                        className="form-control contactus_input"
                        required
                        type="text"
                        value=""
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="ContactCheckbox form-check text-start mb-4">
                <input
                  className="form-check-input checkboX"
                  id="authorization"
                  type="checkbox"
                  style = {{backgroundColor:'transparent'}}
                />
                <label className="form-check-label checkLabel" htmlFor="authorization">
                  I authorize representatives of Urban Ranch to Call, SMS, Email or WhatsApp me about its products
                  and offers. This consent overrides any registration for DNC/NDNC.
                </label>
              </div>



              <div className="ContactButtons d-flex flex-nowrap gap-3 justify-content-start">
                <button type="submit" className="custom-btn contactus_s_btn">
                  {/* Large device text */}
                  <span className="d-none d-lg-inline">Schedule Your Site Visit</span>
                  {/* Small device text */}
                  <span className="d-inline d-lg-none">Book a Visit</span>
                </button>
                <button type="button" className="custom-btn contactus_fp_btn">
                  Download Floor Plans
                </button>
              </div>


            </form>
          </div>

        </div>
      </div>
    </div>
  );
};

export default ContactIraMob;
