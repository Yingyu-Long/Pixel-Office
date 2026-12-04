import { shadeColor } from "../physics.js";

// Procedural 16-bit outfit color palettes.
function getOutfitPalette(outfitStyle, shirt, shirtDark, shirtLight, skin) {
  let pants = "#384152";
  let pantsDark = "#262d3a";
  let shoe = "#241b17";
  let armCol = shirt;
  let armDark = shirtDark;
  let armLight = shirtLight;
  let handCol = skin;
  let cuffCol = null;
  let sleeveStripe = null;

  switch (outfitStyle) {
    case "overalls":
    case "denim":
      pants = "#36558f";
      pantsDark = "#263d69";
      if (outfitStyle === "denim") {
        armCol = "#3b5998";
        armDark = "#294073";
        armLight = "#5072b8";
      }
      break;
    case "astronaut":
      pants = "#d8e0ea";
      pantsDark = "#aeb9c9";
      shoe = "#475569";
      armCol = "#edf2f7";
      armDark = "#cbd5e1";
      armLight = "#ffffff";
      handCol = "#cbd5e1";
      break;
    case "cyber_jacket":
      pants = "#1d2433";
      pantsDark = "#121824";
      armCol = "#242c40";
      armDark = "#181e2d";
      armLight = "#334155";
      cuffCol = "#22d3ee";
      break;
    case "flannel":
      armCol = shirt;
      armDark = shirtDark;
      armLight = shirtLight;
      cuffCol = "#1e2430";
      break;
    case "vest":
      armCol = "#f8fafc";
      armDark = "#cbd5e1";
      armLight = "#ffffff";
      break;
    case "chef":
      pants = "#1e293b";
      pantsDark = "#0f172a";
      armCol = "#f8fafc";
      armDark = "#cbd5e1";
      armLight = "#ffffff";
      break;
    case "tracksuit":
      pants = shirtDark;
      pantsDark = shadeColor(shirt, 0.6);
      shoe = "#f8fafc";
      sleeveStripe = "#ffffff";
      break;
    case "labcoat":
      armCol = "#f8fafc";
      armDark = "#cbd5e1";
      armLight = "#ffffff";
      break;
    case "pajamas":
      pants = "#1e2952";
      pantsDark = "#141c3a";
      shoe = "#93c5fd";
      armCol = "#1e2952";
      armDark = "#141c3a";
      armLight = "#2c3d75";
      cuffCol = "#93c5fd";
      break;
    case "trench":
      pants = "#473c33";
      pantsDark = "#302720";
      armCol = "#c6a477";
      armDark = "#a68459";
      armLight = "#d8bc94";
      break;
    case "varsity":
      armCol = "#f5efe6";
      armDark = "#d8ccb8";
      armLight = "#ffffff";
      cuffCol = shirtDark;
      break;
    case "dino_onesie":
      pants = "#4ade80";
      pantsDark = "#22c55e";
      shoe = "#16a34a";
      armCol = "#4ade80";
      armDark = "#22c55e";
      armLight = "#86efac";
      break;
    case "panda_onesie":
      pants = "#1e222a";
      pantsDark = "#11141a";
      shoe = "#11141a";
      armCol = "#1e222a";
      armDark = "#11141a";
      armLight = "#333a47";
      break;
    case "kimono":
      pants = shirtDark;
      pantsDark = shadeColor(shirt, 0.62);
      shoe = "#7c5334";
      cuffCol = "#f5b942";
      break;
    case "tuxedo":
      pants = "#171a21";
      pantsDark = "#0d0f14";
      shoe = "#090a0e";
      armCol = "#171a21";
      armDark = "#0d0f14";
      armLight = "#2c3342";
      cuffCol = "#f8fafc";
      break;
    case "pirate":
      pants = "#26232a";
      pantsDark = "#161419";
      shoe = "#45281a";
      armCol = "#b91c1c";
      armDark = "#7f1d1d";
      armLight = "#dc2626";
      cuffCol = "#f5b942";
      break;
    case "wizard_robe":
      pants = "#1d1348";
      pantsDark = "#120b30";
      shoe = "#312e81";
      armCol = "#2e1f6b";
      armDark = "#1d1348";
      armLight = "#4338ca";
      cuffCol = "#facc15";
      break;
    case "knight":
      pants = "#94a3b8";
      pantsDark = "#64748b";
      shoe = "#475569";
      armCol = "#cbd5e1";
      armDark = "#94a3b8";
      armLight = "#f1f5f9";
      handCol = "#94a3b8";
      break;
    case "samurai":
      pants = "#1e222b";
      pantsDark = "#12151c";
      shoe = "#45281a";
      armCol = "#b91c1c";
      armDark = "#7f1d1d";
      armLight = "#dc2626";
      cuffCol = "#f5b942";
      break;
    case "mecha":
      pants = "#334155";
      pantsDark = "#1e293b";
      shoe = "#0f172a";
      armCol = "#eef2f7";
      armDark = "#94a3b8";
      armLight = "#ffffff";
      handCol = "#334155";
      cuffCol = "#22d3ee";
      break;
    case "velvet_suit":
      pants = "#3b0a18";
      pantsDark = "#26050f";
      shoe = "#1a1110";
      armCol = "#6b122b";
      armDark = "#4a0b1d";
      armLight = "#8f1d3d";
      cuffCol = "#f5b942";
      break;
    case "steampunk":
      pants = "#3b2416";
      pantsDark = "#26160d";
      shoe = "#1f120b";
      armCol = "#8c4a27";
      armDark = "#633219";
      armLight = "#ad6239";
      cuffCol = "#f5b942";
      break;
    case "hanfu":
      pants = "#e8f3ee";
      pantsDark = "#c6dfd5";
      shoe = "#34a889";
      armCol = "#34a889";
      armDark = "#247d65";
      armLight = "#6ee7c8";
      cuffCol = "#f8f4e8";
      break;
    case "pharaoh":
      pants = "#f1f5f9";
      pantsDark = "#cbd5e1";
      shoe = "#d97706";
      armCol = "#f8fafc";
      armDark = "#e2e8f0";
      armLight = "#ffffff";
      cuffCol = "#facc15";
      break;
    case "cyber_samurai":
      pants = "#11131b";
      pantsDark = "#090b10";
      shoe = "#0f172a";
      armCol = "#181a24";
      armDark = "#0f1118";
      armLight = "#272b3b";
      cuffCol = "#22d3ee";
      break;
    case "celestial_robe":
      pants = "#11132b";
      pantsDark = "#090a1a";
      shoe = "#312e81";
      armCol = "#191c40";
      armDark = "#11132b";
      armLight = "#2a2e63";
      cuffCol = "#a855f7";
      break;
    case "lava_plate":
      pants = "#1f1d24";
      pantsDark = "#121016";
      shoe = "#0e0c11";
      armCol = "#26232d";
      armDark = "#17151c";
      armLight = "#3a3545";
      handCol = "#26232d";
      cuffCol = "#ea580c";
      break;
    case "hologram_suit":
      pants = "#1e274a";
      pantsDark = "#131933";
      shoe = "#0e7490";
      armCol = "#22d3ee";
      armDark = "#6366f1";
      armLight = "#a5f3fc";
      cuffCol = "#e0f2fe";
      break;
    default:
      break;
  }

  return {
    pants,
    pantsDark,
    shoe,
    armCol,
    armDark,
    armLight,
    handCol,
    cuffCol,
    sleeveStripe,
  };
}

export { getOutfitPalette };
