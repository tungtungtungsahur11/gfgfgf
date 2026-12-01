// Erzeugt src/data/germany.json: SVG-Pfad der Deutschland-Umrisse (Natural Earth
// 1:10m via world-atlas) + projizierte Positionen ausgewaehlter Industriestandorte.
import { readFileSync, writeFileSync } from "node:fs";
import { feature } from "topojson-client";
import { geoConicConformal, geoPath } from "d3-geo";

const topo = JSON.parse(readFileSync(new URL("../node_modules/world-atlas/countries-10m.json", import.meta.url)));
const countries = feature(topo, topo.objects.countries);
const de = countries.features.find((f) => f.id === "276");
// Nachbarlaender fuer Kontext (dezent im Hintergrund)
const neighbourIds = ["040", "056", "203", "208", "250", "442", "528", "616", "756", "380", "348", "703", "826", "752", "578", "705", "191", "724"];
const neighbours = countries.features.filter((f) => neighbourIds.includes(f.id));

const W = 900, H = 1100;
const projection = geoConicConformal().parallels([48.67, 53.67]).rotate([-10.5, 0]).fitExtent([[40, 40], [W - 40, H - 40]], de);
const path = geoPath(projection);
path.digits?.(1);

// Industriestandorte (oeffentlich bekannte Industriezentren, symbolische Darstellung)
const cities = [
  { name: "Hamburg", lon: 9.99, lat: 53.55, type: "port" },
  { name: "Bremen", lon: 8.80, lat: 53.08, type: "auto" },
  { name: "Wolfsburg", lon: 10.79, lat: 52.42, type: "auto" },
  { name: "Berlin", lon: 13.40, lat: 52.52, type: "city" },
  { name: "Duisburg", lon: 6.76, lat: 51.43, type: "steel" },
  { name: "Köln", lon: 6.96, lat: 50.94, type: "chem" },
  { name: "Leipzig", lon: 12.37, lat: 51.34, type: "auto" },
  { name: "Dresden", lon: 13.74, lat: 51.05, type: "chip" },
  { name: "Frankfurt", lon: 8.68, lat: 50.11, type: "chem" },
  { name: "Ludwigshafen", lon: 8.44, lat: 49.48, type: "chem" },
  { name: "Stuttgart", lon: 9.18, lat: 48.78, type: "auto" },
  { name: "Ingolstadt", lon: 11.43, lat: 48.77, type: "auto" },
  { name: "München", lon: 11.58, lat: 48.14, type: "auto" },
  { name: "Nürnberg", lon: 11.08, lat: 49.45, type: "machine" },
  { name: "Saarbrücken", lon: 6.99, lat: 49.24, type: "steel" },
  { name: "Hannover", lon: 9.73, lat: 52.37, type: "machine" },
  { name: "Chemnitz", lon: 12.92, lat: 50.83, type: "machine" },
  { name: "Rostock", lon: 12.10, lat: 54.09, type: "port" },
].map((c) => {
  const [x, y] = projection([c.lon, c.lat]);
  return { ...c, x: +x.toFixed(1), y: +y.toFixed(1) };
});

const out = {
  _source: "Natural Earth 1:10m (Public Domain) via npm-Paket world-atlas; Projektion: Lambert konform konisch",
  width: W,
  height: H,
  germany: path(de),
  neighbours: neighbours.map((f) => path(f)).filter(Boolean),
  cities,
};
writeFileSync(new URL("../src/data/germany.json", import.meta.url), JSON.stringify(out));
console.log("germany.json:", out.germany.length, "Zeichen,", out.cities.length, "Staedte");
