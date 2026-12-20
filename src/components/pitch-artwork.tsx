export function PitchArtwork({ kind }: { kind: "booking" | "cafe" }) {
  const src = kind === "cafe" ? "/scenes/pitch-cafe.webp" : "/scenes/pitch-booking.webp";
  return (
    <img
      className="pitch-art object-cover"
      data-kind={kind}
      src={src}
      alt=""
      decoding="async"
      loading="lazy"
      aria-hidden="true"
    />
  );
}

