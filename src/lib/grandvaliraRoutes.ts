export interface GeoPoint {
  lat: number;
  lng: number;
  label?: string;
}

export interface SkiRoute {
  id: string;
  name: string;
  sector: string;
  difficulty: "verde" | "azul" | "roja" | "negra";
  description: string;
  points: GeoPoint[];
}

// Grandvalira (Andorra) default viewport
export const GRANDVALIRA_CENTER: GeoPoint = {
  lat: 42.5535,
  lng: 1.682,
  label: "Grandvalira, Andorra",
};

export const GRANDVALIRA_SECTORS: Array<{
  id: string;
  name: string;
  lat: number;
  lng: number;
  zoom: number;
}> = [
  { id: "all", name: "Todo Grandvalira", lat: 42.5535, lng: 1.682, zoom: 13 },
  { id: "soldeu", name: "Soldeu", lat: 42.5715, lng: 1.6665, zoom: 15 },
  { id: "tarter", name: "El Tarter", lat: 42.572, lng: 1.6515, zoom: 15 },
  { id: "grau-roig", name: "Grau Roig", lat: 42.536, lng: 1.6915, zoom: 15 },
  {
    id: "pas-de-la-casa",
    name: "Pas de la Casa",
    lat: 42.5395,
    lng: 1.7265,
    zoom: 15,
  },
];

export const GRANDVALIRA_ROUTES: SkiRoute[] = [
  {
    id: "soldeu-avet",
    name: "Bajada Espiolets → Soldeu",
    sector: "Soldeu",
    difficulty: "roja",
    description:
      "Descenso desde el Pla d'Espiolets hasta la base del telecabina de Soldeu.",
    points: [
      { lat: 42.5628, lng: 1.6626, label: "Pla d'Espiolets (2.250 m)" },
      { lat: 42.5656, lng: 1.6645, label: "Tramo superior Soldeu" },
      { lat: 42.5684, lng: 1.6661, label: "Cruce pista Avet" },
      { lat: 42.5712, lng: 1.6672, label: "Muro intermedio" },
      { lat: 42.5741, lng: 1.6678, label: "Llegada bosque" },
      { lat: 42.5768, lng: 1.6676, label: "Base Telecabina Soldeu" },
    ],
  },
  {
    id: "grau-roig-cubil",
    name: "Cubil → Base Grau Roig",
    sector: "Grau Roig",
    difficulty: "azul",
    description:
      "Recorrido clásico de pistas azules bajando hacia la cafetería y parking de Grau Roig.",
    points: [
      { lat: 42.5435, lng: 1.6785, label: "Zona alta Cubil" },
      { lat: 42.5408, lng: 1.6836, label: "Pala panorámica" },
      { lat: 42.5382, lng: 1.6888, label: "Enlace Pessons" },
      { lat: 42.5356, lng: 1.6934, label: "Tramo final azul" },
      { lat: 42.5334, lng: 1.6966, label: "Zona debutantes" },
      { lat: 42.5318, lng: 1.6989, label: "Base Grau Roig" },
    ],
  },
  {
    id: "tarter-aliga",
    name: "Riba Escorxada → El Tarter",
    sector: "El Tarter",
    difficulty: "roja",
    description:
      "Bajada rápida por el sector El Tarter hasta la base de aparcamiento.",
    points: [
      { lat: 42.5625, lng: 1.6485, label: "Riba Escorxada (2.100 m)" },
      { lat: 42.5658, lng: 1.6494, label: "Pista Àliga alta" },
      { lat: 42.5694, lng: 1.6508, label: "Curva del bosque" },
      { lat: 42.5731, lng: 1.652, label: "Tramo medio" },
      { lat: 42.5764, lng: 1.6528, label: "Recta final" },
      { lat: 42.5795, lng: 1.6532, label: "Base El Tarter" },
    ],
  },
  {
    id: "pas-coll-blanc",
    name: "Coll Blanc → Pas de la Casa",
    sector: "Pas de la Casa",
    difficulty: "azul",
    description:
      "Descenso desde Coll Blanc hasta el pie de pistas de Pas de la Casa.",
    points: [
      { lat: 42.5345, lng: 1.7165, label: "Coll Blanc (2.528 m)" },
      { lat: 42.5364, lng: 1.7204, label: "Pala de Envalira" },
      { lat: 42.5384, lng: 1.7244, label: "Pista Directa" },
      { lat: 42.5403, lng: 1.7282, label: "Cruce telesilla" },
      { lat: 42.5419, lng: 1.7312, label: "Entrada pueblo" },
      { lat: 42.5432, lng: 1.7336, label: "Base Pas de la Casa" },
    ],
  },
];

/**
 * Generates smoother intermediate points between route waypoints for fluid simulation.
 */
export function interpolateRoute(
  points: GeoPoint[],
  stepsPerSegment = 4
): GeoPoint[] {
  if (points.length <= 1) return points;
  const result: GeoPoint[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i];
    const b = points[i + 1];
    for (let s = 0; s < stepsPerSegment; s++) {
      const t = s / stepsPerSegment;
      result.push({
        lat: Number((a.lat + (b.lat - a.lat) * t).toFixed(6)),
        lng: Number((a.lng + (b.lng - a.lng) * t).toFixed(6)),
        label: s === 0 ? a.label : undefined,
      });
    }
  }
  result.push(points[points.length - 1]);
  return result;
}

