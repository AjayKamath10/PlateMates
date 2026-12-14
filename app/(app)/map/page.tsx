import { MapLoader } from "@/components/map/MapLoader";

export const metadata = { title: "Map" };

export default function MapPage() {
  return (
    <main className="relative h-dvh w-full">
      <MapLoader />
      <form action="/auth/signout" method="post" className="absolute left-3 top-3 z-10">
        <button className="rounded-lg bg-white/90 px-3 py-1.5 text-sm font-medium text-black shadow">Sign out</button>
      </form>
    </main>
  );
}
