// A placeholder for visitor statistics. Nothing is counted, kept or sent anywhere.
// To turn it on: send `section` to the service in track(), say so on the Tracking page (pages/Legal.jsx), and ask for permission
// first where the law wants that.
import { useEffect } from "react";
import { useLocation } from "react-router-dom";

/** section: the first part of the address, such as "careers". The rest has names in it that people made up themselves. */
function track(section) {
}

/** Tells track() about every part of the app that is opened. */
export function useTracking() {
  const section = useLocation().pathname.split("/")[1] || "home";
  useEffect(() => track(section), [section]);
}
