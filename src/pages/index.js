import Image from "next/image";
import { Geist, Geist_Mono } from "next/font/google";
import styles from "@/styles/Home.module.css";
import Header from "@/Components/Header";
import HomePage from "@/Components/Home";
import VillaSpecs from "@/Components/VillaSpecs";
import UrbanRanch from "@/Components/UrbanRanch";
import Gallery from "@/Components/Gallery";
import SmartLiving from "@/Components/SmartLiving";
import MasterPlan from "@/Components/MasterPlan";
import LocationAdvantages from "@/Components/LocationAdvantages";
import CustomerTestimonials from "@/Components/CustomerTestimonials";
import MobIraHeroSection from "@/Components/MobIraHeroSection"
import dynamic from "next/dynamic";
import React, { useState, useEffect } from "react";
import StartupModal from "@/Components/formpopup";
import ContactIraMob from "@/Components/ContactIraMob";
import AboutMob from "@/Components/AboutMob";
import Amenities from "@/Components/Amenities";
import MDesk from "@/Components/MDesk";
import MasterPlanWrapper from "@/Components/MasterPlanWrapper";
import MobDeskIraHero from "@/Components/MobDeskIraHero";


const Footer = dynamic(() => import("@/Components/Footer"), { ssr: true });
const FloorPlans = dynamic(() => import("@/Components/FloorPlans"), { ssr: true });
const LoadingSpinner = dynamic(() => import("@/Components/LoadingPage"), { ssr: false });

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export default function Home() {
  return (
    <>
      <div className={` `}>
        <div className={styles.bodyComp}>
          <MobDeskIraHero />
          {/* <MobIraHeroSection /> */}
          <VillaSpecs />
          <UrbanRanch />
          <Amenities />
          <Gallery />
          <SmartLiving />
          <MasterPlanWrapper />
          <FloorPlans />
          <LocationAdvantages />
          <CustomerTestimonials />
          <ContactIraMob />
          <AboutMob />
          <Footer />
          <br />
          <br />
        </div>
      </div>
    </>
  );
}
