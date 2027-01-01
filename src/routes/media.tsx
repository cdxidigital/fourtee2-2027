import { createFileRoute, redirect } from "@tanstack/react-router";
import { useEffect } from "react";

const DESTINATION = "https://media.fourtee2.co";

export const Route = createFileRoute("/media")({
  beforeLoad: () => {
    throw redirect({ href: DESTINATION });
  },
  component: MediaRedirect,
});

function MediaRedirect() {
  useEffect(() => {
    window.location.replace(DESTINATION);
  }, []);
  return null;
}
