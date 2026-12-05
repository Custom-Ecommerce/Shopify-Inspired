// Theme Lab: any other address shows the chosen theme's own "page not found", as a store host does, instead of Next's bare one.
import { notFound } from "next/navigation";

export default function LabMissingPage() {
  notFound();
}
