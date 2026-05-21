// Visual flourish on mineral SPAWN, depending on rarity.
// Renders a small overlay inside the grid cell. Kept lightweight.

export function SpawnFlourish({ rarity }) {
  switch (rarity) {
    case "mythic":
      return <span className="flourish flourish-mythic" />;
    case "heroic":
      return <span className="flourish flourish-heroic">H</span>;
    case "divine":
      return <span className="flourish flourish-divine">⚡</span>;
    case "ultimate":
      return <span className="flourish flourish-ultimate">✦</span>;
    default:
      return null;
  }
}
