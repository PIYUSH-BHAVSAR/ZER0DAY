const paths = {
  home: "M3 10 12 3l9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z",
  report:
    "M19 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h7m6-3 4 4-11 11-5 1 1-5zM15 5l4 4",
  track: "M19 10.8a8 8 0 1 1-16 0 8 8 0 0 1 16 0ZM17 17l5 5",
  profile: "M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Zm-12 14v-2a8 6 0 0 1 16 0v2",
  globe:
    "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM2 12h20M12 2q-8 10 0 20 8-10 0-20Z",
  draft:
    "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8ZM14 2v6h6M8 12h8m-8 4h5",
  help: "M3 14v-2a9 9 0 1 1 18 0v5q0 4-7 4h-2M3 12h4v6H5q-2 0-2-2Zm18 0h-4v6h3",
  plus: "M12 4v16M4 12h16",
  arrow: "M5 12h14m-6-6 6 6-6 6",
  right: "m9 6 6 6-6 6",
  down: "m6 9 6 6 6-6",
  send: "M21 3 3 10l8 3 3 8zM11 13 21 3",
  mic: "M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0zM5 11a7 7 0 0 0 14 0m-7 7v4",
  camera: "M2 7h5l2-3h6l2 3h5v13H2zm14 6a4 4 0 1 1-8 0 4 4 0 1 1 8 0",
  clip: "M19 11 10 20A5 5 0 0 1 3 13L14 2a4 4 0 0 1 6 6L10 18a2 2 0 0 1-3-3l9-9",
  water: "M12 2Q5 11 5 15a7 7 0 0 0 14 0Q19 11 12 2ZM9 15q0 2 2 3",
  light: "M9 18h6m-5 4h4m-5-7c0-2-4-2-4-7a7 7 0 0 1 14 0c0 5-4 5-4 7z",
  download: "M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5",
  shield: "M12 2 3 6v5q0 7 9 11 9-4 9-11V6zM8 12l3 3 5-6",
};
export function Icon({ name }: { name: keyof typeof paths }) {
  return (
    <svg
      aria-hidden="true"
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}
