const $ = (id) => document.getElementById(id);
const codes = {
  0: "Clear sky",
  1: "Mostly clear",
  2: "Partly cloudy",
  3: "Overcast",
  45: "Fog",
  48: "Freezing fog",
  51: "Light drizzle",
  53: "Drizzle",
  55: "Heavy drizzle",
  61: "Light rain",
  63: "Rain",
  65: "Heavy rain",
  71: "Light snow",
  73: "Snow",
  75: "Heavy snow",
  80: "Rain showers",
  81: "Rain showers",
  82: "Heavy showers",
  95: "Thunderstorm",
  96: "Thunderstorm with hail",
  99: "Thunderstorm with hail",
};
const desc = (c) => codes[c] || "Mixed conditions";
async function json(url) {
  const r = await fetch(url);
  if (!r.ok) throw Error("Weather service unavailable");
  return r.json();
}
let request = 0;
async function load(p) {
  const token = ++request;
  $("status").textContent = "Loading forecast…";
  try {
    const q = new URLSearchParams({
      latitude: p.latitude,
      longitude: p.longitude,
      current:
        "temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m",
      hourly: "temperature_2m",
      daily:
        "weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset",
      timezone: "auto",
    });
    const d = await json("https://api.open-meteo.com/v1/forecast?" + q);
    if (token !== request) return;
    const c = d.current,
      a = d.daily;
    $("place").textContent = [p.name, p.country].filter(Boolean).join(", ");
    $("temp").textContent = Math.round(c.temperature_2m) + "°C";
    $("condition").textContent = desc(c.weather_code);
    $("range").textContent =
      `High ${a.temperature_2m_max[0]}° / Low ${a.temperature_2m_min[0]}°`;
    $("metrics").replaceChildren();
    for (const [label, value] of [
      ["Feels like", c.apparent_temperature + "°C"],
      ["Humidity", c.relative_humidity_2m + "%"],
      ["Wind", c.wind_speed_10m + " km/h"],
      ["Sunrise", a.sunrise[0].slice(11)],
      ["Sunset", a.sunset[0].slice(11)],
    ]) {
      const el = document.createElement("div");
      el.className = "metric";
      el.append(document.createTextNode(label));
      const s = document.createElement("strong");
      s.textContent = value;
      el.append(s);
      $("metrics").append(el);
    }
    $("forecast").replaceChildren();
    a.time.forEach((day, i) => {
      const row = document.createElement("div");
      for (const v of [
        new Date(day + "T12:00:00").toLocaleDateString("en", {
          weekday: "short",
          day: "numeric",
        }),
        desc(a.weather_code[i]),
        a.temperature_2m_min[i] + "°",
        a.temperature_2m_max[i] + "°",
      ]) {
        const s = document.createElement("span");
        s.textContent = v;
        row.append(s);
      }
      $("forecast").append(row);
    });
    const start = Math.max(
      0,
      d.hourly.time.findIndex((t) => t >= c.time),
    );
    const vals = d.hourly.temperature_2m.slice(start, start + 24);
    const lo = Math.min(...vals) - 1,
      hi = Math.max(...vals) + 1;
    const x = (i) => 40 + (i * 650) / Math.max(1, vals.length - 1),
      y = (v) => 180 - ((v - lo) * 150) / (hi - lo);
    $("chart").innerHTML =
      `<path d="M40 20V180H690" fill="none" stroke="#b8c5cc"/><polyline points="${vals.map((v, i) => `${x(i)},${y(v)}`).join(" ")}" fill="none" stroke="#17665e" stroke-width="3"/>` +
      vals
        .map((v, i) =>
          i % 4 === 0
            ? `<text x="${x(i)}" y="${y(v) - 10}" font-size="12" fill="currentColor">${v}°</text><text x="${x(i)}" y="205" font-size="12" fill="currentColor">${d.hourly.time[start + i].slice(11)}</text>`
            : "",
        )
        .join("");
    $("dashboard").hidden = false;
    $("status").textContent =
      "Updated " + c.time.replace("T", " ") + " local time";
  } catch (e) {
    if (token === request)
      $("status").textContent = e.message + " — please retry.";
  }
}
$("search").addEventListener("submit", async (e) => {
  e.preventDefault();
  const token = ++request;
  $("matches").replaceChildren();
  $("status").textContent = "Searching…";
  try {
    const d = await json(
      "https://geocoding-api.open-meteo.com/v1/search?" +
        new URLSearchParams({
          name: $("city").value,
          count: 5,
          language: "en",
        }),
    );
    if (token !== request) return;
    if (!d.results?.length) {
      $("status").textContent = "No matching cities.";
      return;
    }
    $("status").textContent = "Select a location";
    for (const p of d.results) {
      const b = document.createElement("button");
      b.textContent = [p.name, p.admin1, p.country].filter(Boolean).join(", ");
      b.onclick = () => {
        $("matches").replaceChildren();
        load(p);
      };
      $("matches").append(b);
    }
  } catch (e) {
    $("status").textContent = e.message;
  }
});
load({
  name: "Nairobi",
  country: "Kenya",
  latitude: -1.2864,
  longitude: 36.8172,
});
