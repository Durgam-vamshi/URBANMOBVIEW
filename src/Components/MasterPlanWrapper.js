"use client";

import { useMediaQuery } from "react-responsive";
import MDesk from "./MDesk";
import MasterPlan from "./MasterPlan";

export default function MasterPlanWrapper() {
    const isMobile = useMediaQuery({ query: "(max-width: 991px)" });

    return (
        <>
            {isMobile ? <MasterPlan /> : <MDesk />}
        </>
    );
}
