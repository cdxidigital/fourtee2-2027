import { createFileRoute, redirect } from "@tanstack/react-router";
import { useEffect } from "react";

const DESTINATION = "https://digital.fourtee2.co";

export const Route = createFileRoute("/digital")({
  beforeLoad: () => {
    throw redirect({ href: DESTINATION });
  },
  component: DigitalRedirect,
});

function DigitalRedirect() {
  useEffect(() => {
    window.location.replace(DESTINATION);
  }, []);
  return null;
}
