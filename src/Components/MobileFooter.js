import Image from "next/image";
import ftrimg1 from "../assets/urmobile/urflogomobile.webp";
import ftrimg2 from "../assets/urmobile/ihlogomobile.webp";
import ftrimg3 from "../assets/urmobile/logofmobile.webp";
import { openStartupModal } from "./formpopup";

export default function Footer() {
  return (
    <>
      {/* ===== MOBILE FOOTER ===== */}
      <footer
        className="text-white pt-4 pb-0 d-block d-lg-none flex-column align-items-center gap-3"
        style={{ backgroundColor: "var(--amenitiesbg)" }}
      >
        <div className="container">
          <div className="px-3">
            <div className="row">
              {/* Logos */}
              <div className="col-5 d-flex flex-column align-items-center justify-content-between">
                <div className="d-flex flex-column align-items-start gap-5 h-100">
                  <Image src={ftrimg1} alt="Urban Ranch logo" className="img-fluid" />
                  <div className="d-flex flex-column mt-4">
                    <Image src={ftrimg3} alt="IRA logo" className="img-fluid ps-1" />
                    <Image src={ftrimg2} alt="Iron Horse logo" className="img-fluid" />
                  </div>
                </div>
              </div>

              {/* Contact */}
              <div className="col-7 ps-3 d-flex flex-column gap-2 ftrcontact">
                <div>
                  <h6 className="ftrbold">Talk to our sales expert</h6>
                  <button
                    onClick={openStartupModal}
                    className="btn btn-sm text-white footer_clickhere"
                    style={{
                      backgroundColor: "var(--icondesc)",
                      borderRadius: "5px",
                      fontSize: "12px",
                      width: "138px",
                      height: "28px",
                    }}
                  >
                    Click Here
                  </button>
                </div>
                <div>
                  <p className="mb-0 ftrsemibold">Address:</p>
                  <p className="mb-0 ftrnormal">
                    4-49/2, Besides Anvaya Conventions <br />
                    Road, Financial District, Vattinagulapally,
                    Hyderabad - <br />500 032, Telangana
                  </p>
                </div>
                <p className="mb-0 ftrsemibold">Phone: +91 8001 345 345</p>
                <p className="mb-0 ftrsemibold">Email: info@irarealty.in</p>
              </div>
            </div>

            {/* Bottom Text */}
            <div className="w-100 text-center pt-4 pb-2" style={{ fontSize: "0.75rem" }}>
              <ul className="list-unstyled d-flex flex-wrap justify-content-center gap-3 mb-2 ftrsemibold">
                <li><a href="#home" className="text-white">Home</a></li>
                <li><a href="#floor-plans" className="text-white">Floor Plans</a></li>
                <li><a href="#contact-us" className="text-white">Contact Us</a></li>
                <li><a href="https://irarealty.in/privacy-policy" className="text-white" target="_blank" rel="noopener noreferrer">Privacy Policy</a></li>
              </ul>
              <p className="px-3 mb-1 ftrnormal" style={{ maxWidth: "700px", lineHeight: "1.4" }}>
                This is purely a conceptual presentation and not a legal offering. The promoters reserve the right to make changes as deemed fit.
              </p>
              <p className="mb-0 ftrnormal">©2025 IRAREALTY</p>
            </div>
          </div>
        </div>
      </footer>

      {/* ===== DESKTOP FOOTER ===== */}
      {/*  */}


      {/* ===== DESKTOP FOOTER ===== */}
      <footer
        className="text-white pt-5 pb-3 d-none d-lg-block"
        style={{
          backgroundColor: "red",
          width: "100%", // ensure full width
        }}
      >
        <div className="container">
          <div className="row">
            {/* Social Media */}
            <div className="col-lg-3">
              <h5 style={{ fontSize: "20px" }}>Social Media</h5>
              <ul
                className="list-unstyled mt-4 d-flex flex-column gap-3 fw-light"
                style={{ fontSize: "14px", color: "rgb(189, 189, 189)" }}
              >
                <li>
                  <a
                    href="https://www.facebook.com/IRARealtyIndia/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-decoration-none"
                    style={{ color: "rgb(189, 189, 189)" }}
                  >
                    Facebook
                  </a>
                </li>
                <li>
                  <a
                    href="https://www.instagram.com/irarealtyindia"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-decoration-none"
                    style={{ color: "rgb(189, 189, 189)" }}
                  >
                    Instagram
                  </a>
                </li>
                <li>
                  <a
                    href="#"
                    className="text-decoration-none"
                    style={{ color: "rgb(189, 189, 189)" }}
                  >
                    Whatsapp
                  </a>
                </li>
              </ul>
            </div>

            {/* Talk to Sales */}
            <div className="col-lg-6">
              <h5 className="ftrbold">Talk to our sales expert</h5>
              <button
                onClick={openStartupModal}
                className="btn btn-sm text-white mt-2 footer_clickhere"
                style={{
                  backgroundColor: "var(--icondesc)",
                  borderRadius: "5px",
                  fontSize: "14px",
                  width: "150px",
                  height: "35px",
                }}
              >
                Click Here
              </button>
              <div className="mt-4">
                <p className="mb-0 ftrsemibold">Phone: +91 8001 345 345</p>
                <p className="mb-0 ftrsemibold">Email: info@irarealty.in</p>
                <p className="mb-0 ftrsemibold mt-2">Address:</p>
                <p className="mb-0 ftrnormal">
                  4-49/2, Besides Anvaya Conventions Road,<br />
                  Financial District, Vattinagulapally,<br />
                  Hyderabad - 500 032, Telangana
                </p>
              </div>
            </div>
          </div>

          {/* Footer Bottom */}
          <div className="text-center mt-4" style={{ fontSize: "0.85rem" }}>
            <p className="mb-0 ftrnormal">©2025 IRAREALTY</p>
          </div>

          {/* Disclaimer */}
          <p
            className="mb-1 ftrnormal w-100 mt-3 text-center"
            style={{ fontSize: "0.75rem" }}
          >
            This is purely a conceptual presentation and not a legal offering. The
            promoters reserve the right to make changes as deemed fit.
          </p>
        </div>
      </footer>




    </>
  );
}
