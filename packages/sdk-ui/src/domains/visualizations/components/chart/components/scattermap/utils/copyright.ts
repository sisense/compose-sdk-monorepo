import leaflet from 'leaflet';

/**
 * Adds the tile provider's attribution (Mapbox or OpenStreetMap, picked from the tile URL) to the
 * map.
 *
 * For any other tile URL the control is created but not added.
 *
 * @param map - The Leaflet map.
 * @param mapUrl - The tile URL template the map uses.
 * @returns The attribution control.
 */
export function addCopyright(map: leaflet.Map, mapUrl: string) {
  const mapBoxCopyright = `
      © <a href='https://www.mapbox.com/about/maps/'>Mapbox</a>
      © <a href='http://www.openstreetmap.org/copyright'>OpenStreetMap</a>
      <strong>
        <a href='https://www.mapbox.com/map-feedback/' target='_blank' aria-label='Improve this map (opens in a new tab)'>
          Improve this map
        </a>
      </strong>`;
  const openStreetMapCopyright = `© <a href='http://www.openstreetmap.org/copyright'>OpenStreetMap</a>`;

  const credits = leaflet.control.attribution();

  if (mapUrl.indexOf('mapbox') > -1) {
    credits.addAttribution(mapBoxCopyright).addTo(map);
  } else if (mapUrl.indexOf('openstreetmap') > -1) {
    credits.addAttribution(openStreetMapCopyright).addTo(map);
  }

  return credits;
}
