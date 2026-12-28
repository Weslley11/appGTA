import { For } from "solid-js";
import { useApp, type Page } from "../state";

const ITEMS: { page: Page; label: string; icon: string }[] = [
  {
    page: "central",
    label: "Central",
    icon: "M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z",
  },
  {
    page: "map",
    label: "Mapa",
    icon: "M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2zm0 0v14m6-12v14",
  },
  {
    page: "guide",
    label: "Guia",
    icon: "M12 6.5C10 5 7 4.5 3 4.5v14c4 0 7 .5 9 2 2-1.5 5-2 9-2v-14c-4 0-7 .5-9 2zm0 0v14",
  },
  {
    page: "vehicles",
    label: "Veículos",
    icon: "M5 16v3m14-3v3M3 16v-4l2-1 2-5h10l2 5 2 1v4zm2-5h14M7 13.5h1m8 0h1",
  },
  {
    page: "platinum",
    label: "Platina",
    icon: "M8 21h8m-4-4v4M7 4h10v4a5 5 0 0 1-10 0zM7 6H4v1a3 3 0 0 0 3 3m10-4h3v1a3 3 0 0 1-3 3",
  },
];

/** Moves between the hub, the map, the guide, the vehicles and the trophies: a bar at the bottom on phones, a pill at the top on wide screens. */
export function NavBar() {
  const app = useApp();
  return (
    <nav class="nav-bar" aria-label="Seções do guia">
      <For each={ITEMS}>
        {(item) => (
          <a
            href={app.pageHash(item.page)}
            class={app.page() === item.page ? "active" : ""}
            aria-current={app.page() === item.page ? "page" : undefined}
            onClick={(e) => {
              e.preventDefault();
              app.setPage(item.page);
            }}
          >
            <svg
              viewBox="0 0 24 24"
              width="22"
              height="22"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path d={item.icon} />
            </svg>
            <span>{item.label}</span>
          </a>
        )}
      </For>
    </nav>
  );
}
