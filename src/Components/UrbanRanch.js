import Image from "next/image";
import image1 from "../assets/UrImages/desktop/c3.webp";
import image1mv from "../assets/UrImages/mobile/c3.webp";
import image2 from "../assets/mask1.webp";
import { useMediaQuery } from "react-responsive";
import urbanMobImg from "../../src/assets/MobUrbanRanch/urbanMobImg.webp"
import "../Iracss/MobUrbanRanch.css"



export default function UrbanRanch() {
  const isMobile = useMediaQuery({ query: "(max-width: 991px)" });
  const issmMobile = useMediaQuery({ query: "(max-width: 500px)" });
  return (
    <div
      className="py-5 d-flex flex-column align-items-center justify-content-center w-100"
      style={{
        backgroundImage: `url(${image2.src})`,
        backgroundRepeat: "no-repeat",
        backgroundPosition: "center bottom",
        backgroundSize: "contain",
        backgroundColor: "white",
      }}
    >
      <div className="container">
        <div className="px-3">
          <div className="title-container c3-tittle mb-2">
            <h2 className="mb-0 Title">Welcome to Urban Ranch</h2>
          </div>

          <div className="align-items-center gx-5">
            <div className="col-md-12">
              <h3 className="fw-bold mb-3 Heading">Ranch Life = Refined Living</h3>
              <p className="c3-p">
                {isMobile ? (
                  <>
                    Welcome to IRA Urban Ranch — Set in Kongarakalan, near
                    Adibatla, this 17-acre gated villa community is crafted for
                    families seeking luxury, privacy, and soul-deep connection.
                  </>
                ) : (
                  <>
                    Welcome to IRA Urban Ranch — Set in Kongarakalan, near
                    Adibatla, this 17-acre gated villa <br />
                    community is crafted for families seeking luxury, privacy,
                    and soul-deep connection.
                  </>
                )}
              </p>
            </div>

            <div className="col-md-12 d-flex justify-content-center align-items-center align-self-center">
              {/* Desktop-only image */}
              <img
                src="https://urbanranch.irarealty.in/_next/static/media/c3.f3268189.webp"
                alt="Desktop View"
                className="desktop-image"
              />

              {/* Mobile image */}
              <Image
                src={urbanMobImg}
                alt="Image"
                className="img-fluid rounded w-100 mobile-image"
                priority
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
