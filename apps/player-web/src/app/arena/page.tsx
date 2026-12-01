import { redirect } from "next/navigation";

/** Legacy Three.js arena route — Canvas play shell is canonical. */
export default function ArenaPage() {
  redirect("/play");
}
