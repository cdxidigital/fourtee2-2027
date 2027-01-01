import { createFileRoute, redirect } from "@tanstack/react-router";
import { useEffect } from "react";

const DESTINATION = "https://travel.fourtee2.co";

export const Route = createFileRoute("/travel")({
  beforeLoad: () => {
    throw redirect({ href: DESTINATION });
  },
  component: TravelRedirect,
});

function TravelRedirect() {
  useEffect(() => {
    window.location.replace(DESTINATION);
  }, []);
  return null;
}
