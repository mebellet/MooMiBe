export function Logo({ size = 44 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="330 92 162 154" aria-hidden style={{ flex: "none" }}>
      <circle cx="416" cy="170" r="70" fill="#EBB94B" />
      <circle cx="371" cy="134" r="35" fill="#035E52" />
      <circle cx="383" cy="145" r="25" fill="#DDF0EE" stroke="#035E52" strokeWidth="1.5" />
    </svg>
  );
}
